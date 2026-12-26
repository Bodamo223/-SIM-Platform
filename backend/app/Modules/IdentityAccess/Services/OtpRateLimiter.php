<?php

namespace App\Modules\IdentityAccess\Services;

use Illuminate\Contracts\Redis\Factory;
use Illuminate\Redis\Connections\PhpRedisConnection;
use LogicException;
use RuntimeException;

final class OtpRateLimiter
{
    /**
     * Injects the Laravel Redis Factory used to execute atomic Lua rate-limit scripts.
     */
    public function __construct(private readonly Factory $redis) {}

    /**
     * Enforces the per-IP verification rate limit (config('otp.verify_ip_limit') requests per 300s rolling window).
     *
     * @return void Throws OtpException(429) if exceeded or LogicException if client IP is invalid.
     */
    public function verifyIp(string $ip): void
    {
        // Reserve 1 slot in the 5-minute (300s) rolling window for this client IP.
        $this->reserve(['verify-ip:'.$this->address($ip) => [300, config('otp.verify_ip_limit')]]);
    }

    /**
     * Enforces the per-identity (and per-user_id when authenticated) verification attempt limit
     * (config('otp.verify_identity_limit') attempts per 900s rolling window).
     *
     * @return void Throws OtpException(429) if any bucket exceeds its limit.
     */
    public function verifyIdentity(string $identity, ?string $userId): void
    {
        // Always include the 15-minute (900s) verify limit for the resolved identity (email or user).
        $limits = ['verify:'.$identity => [900, config('otp.verify_identity_limit')]];
        // When userId is known, also charge a user-scoped bucket so email changes cannot bypass it.
        if ($userId !== null) {
            // Add the user-scoped 15-minute verification limit bucket.
            $limits['verify:user:'.$userId] = [900, config('otp.verify_identity_limit')];
        }
        // Atomically check and reserve all verification identity buckets together.
        $this->reserve($limits);
    }

    /**
     * Tracks failed attempts on a guest password-recovery decoy challenge so it locks out with 429
     * at the exact same attempt threshold (max_attempts) as a real account.
     *
     * @return void Throws OtpException(429) once max_attempts - 1 decoy failures have been recorded.
     */
    public function decoyAttempt(string $challengeId): void
    {
        // Reserve 1 decoy failure slot (max_attempts - 1 allowed before throwing 429 on the 5th attempt).
        $this->reserve(['decoy:'.$challengeId => [config('otp.ttl'), config('otp.max_attempts') - 1]]);
    }

    /**
     * Enforces the per-IP OTP send rate limit (config('otp.send_ip_hourly_limit') requests per 3600s rolling window).
     *
     * @return void Throws OtpException(429) if exceeded.
     */
    public function sendIp(string $ip): void
    {
        // Reserve 1 slot in the 1-hour (3600s) rolling window for this client IP.
        $this->reserve(['send-ip:'.$this->address($ip) => [3600, config('otp.send_ip_hourly_limit')]]);
    }

    /**
     * Atomically reserves all five send-side rolling-window quotas together:
     * resend cooldown, per-(identity, purpose) hourly limit, per-identity hourly limit, per-user hourly limit, and global provider hourly limit.
     *
     * @return void Throws OtpException(429) if any bucket is exhausted; failed later steps do not refund reservations.
     */
    public function send(string $identity, string $purpose, string $stage, ?string $userId): void
    {
        // Build all rolling-window buckets that must have capacity before sending an OTP.
        $limits = [
            // Enforce resend cooldown (e.g., 1 send per 60s) scoped to identity + purpose + email-change stage.
            "cooldown:$identity:$purpose:$stage" => [config('otp.resend_cooldown'), 1],
            // Enforce hourly limit per identity and purpose (e.g., 5/hour).
            "send:$identity:$purpose" => [3600, config('otp.hourly_limit')],
            // Enforce hourly limit across all purposes for this identity.
            "send:$identity" => [3600, config('otp.identity_hourly_limit')],
            // Enforce global hourly mail-provider quota across the entire platform.
            'provider' => [3600, config('otp.provider_hourly_limit')],
        ];
        // When authenticated, also enforce the user-scoped hourly limit across all purposes.
        if ($userId !== null) {
            // Add the user-scoped hourly bucket.
            $limits['send:user:'.$userId] = [3600, config('otp.identity_hourly_limit')];
        }
        // Atomically reserve all send buckets in one Redis Lua call.
        $this->reserve($limits);
    }

    /**
     * Validates an IPv4/IPv6 address and converts it to a canonical packed hex string for Redis key hashing.
     *
     * @return string Hex-encoded binary representation of the IP address.
     */
    private function address(string $ip): string
    {
        // Fail loudly if the client IP is missing or malformed.
        if (! filter_var($ip, FILTER_VALIDATE_IP)) {
            // Throw LogicException because a valid IP is required for rate limiting.
            throw new LogicException('Missing client address');
        }

        // Convert IPv4/IPv6 to packed binary and then hex so representations like ::1 are canonicalized.
        return bin2hex(inet_pton($ip));
    }

    /**
     * Executes an atomic Redis Lua script using Sorted Sets (ZSET) to prune expired timestamps,
     * check all rolling-window limits, and record the current request only if every bucket has capacity.
     *
     * @return void Throws OtpException(429) on limit exceeded or RuntimeException if phpredis/Redis is unavailable.
     */
    // Reserve all rolling windows together. A later failure does not refund a reservation.
    private function reserve(array $limits): void
    {
        // Load the 64-hex HMAC secret key used to hash Redis rate-limit bucket names.
        $secret = config('otp.hmac_key');
        // Ensure the HMAC key is valid before computing bucket keys.
        if (! is_string($secret) || strlen($secret) !== 64 || ! ctype_xdigit($secret)) {
            // Throw LogicException on misconfigured key.
            throw new LogicException('Invalid OTP key');
        }

        // Prepare the Redis KEYS array for the Lua script.
        $keys = [];
        // Start ARGV with the current Unix timestamp and a random 16-byte member ID for uniqueness in ZSET.
        $args = [now()->getTimestamp(), bin2hex(random_bytes(16))];
        // Validate each bucket and append its hashed key and [window, limit] pair to KEYS/ARGV.
        foreach ($limits as $name => [$window, $limit]) {
            // Ensure every configured window and limit is a positive integer.
            if (! is_int($limit) || $limit <= 0 || ! is_int($window) || $window <= 0) {
                // Fail loudly on missing or invalid rate-limit config values.
                throw new LogicException('Missing OTP limit');
            }
            // Hash the bucket name with HMAC and place it in a single Redis hash slot '{otp}'.
            $keys[] = config('cache.prefix').':{otp}:'.hash_hmac('sha256', $name, $secret);
            // Append the rolling window duration (seconds) to ARGV.
            $args[] = $window;
            // Append the max allowed count for this window to ARGV.
            $args[] = $limit;
        }

        // Atomic Redis Lua script:
        // 1) For each bucket, remove expired scores older than (now - window) and return 0 if ZCARD >= limit.
        // 2) Only if all buckets have capacity, ZADD the current timestamp+member and set EXPIRE on every key, then return 1.
        $script = <<<'LUA'
            for i, key in ipairs(KEYS) do
                redis.call('ZREMRANGEBYSCORE', key, '-inf', tonumber(ARGV[1]) - tonumber(ARGV[2*i+1]))
                if redis.call('ZCARD', key) >= tonumber(ARGV[2*i+2]) then return 0 end
            end
            for i, key in ipairs(KEYS) do
                redis.call('ZADD', key, ARGV[1], ARGV[2])
                redis.call('EXPIRE', key, ARGV[2*i+1])
            end
            return 1
            LUA;

        // Resolve the configured Redis connection used by the cache store.
        $connection = $this->redis->connection(config('cache.stores.redis.connection'));
        // Require the native phpredis driver for atomic Lua eval() support.
        if (! $connection instanceof PhpRedisConnection) {
            // Throw RuntimeException if another Redis driver is active.
            throw new RuntimeException('OTP requires the configured phpredis driver');
        }
        // Execute the Lua script atomically on Redis.
        $result = $connection->eval($script, count($keys), ...$keys, ...$args);
        // If Lua returned 0, at least one rate-limit bucket is full.
        if ($result === 0) {
            // Reject the request with HTTP 429 Rate Limited.
            throw new OtpException(429);
        }
        // Any return value other than 1 indicates an unexpected Redis failure.
        if ($result !== 1) {
            // Fail closed with RuntimeException (mapped to 503).
            throw new RuntimeException('OTP reservation unavailable');
        }
    }
}
