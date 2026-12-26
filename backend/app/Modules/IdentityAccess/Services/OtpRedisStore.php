<?php

declare(strict_types=1);

namespace App\Modules\IdentityAccess\Services;

use App\Modules\IdentityAccess\Enums\OtpPurpose;
use Illuminate\Support\Facades\Cache;
use RuntimeException;

/**
 * Manages OTP challenges, single-use action proofs, and retry markers in Redis.
 */
final class OtpRedisStore
{
    /**
     * Injects OtpHasher for computing Redis keys and browser binding hashes.
     */
    public function __construct(private readonly OtpHasher $hasher) {}

    /**
     * Atomically stores a new OTP challenge payload in Redis using add() (fails if key exists) with the given TTL.
     *
     * @return void Throws RuntimeException if Redis fails to store the challenge.
     */
    public function storeChallenge(string $challengeId, array $context, int $ttl): void
    {
        // Build the SHA-256 Redis key for this challenge ID.
        $key = $this->hasher->buildRedisKey('challenge', $challengeId);

        // Store the challenge only if it does not already exist, with automatic expiration after $ttl seconds.
        if (! Cache::store('redis')->add($key, $context, $ttl)) {
            // Throw RuntimeException so issuance compensation can invalidate the DB row.
            throw new RuntimeException('Failed to store OTP challenge');
        }
    }

    /**
     * Retrieves an OTP challenge from Redis and validates its structure, browser_context hash,
     * and (when provided) matching purpose, user_id, and auth_version.
     *
     * @return array<string, mixed> Challenge payload: {user_id, email, purpose, auth_version, browser_context, target, otp_record_id?, login_deadline?}.
     */
    public function getChallenge(
        string $challengeId,
        string $browserContext,
        ?OtpPurpose $purpose = null,
        ?string $userId = null,
        ?int $authVersion = null,
    ): array {
        // Fetch the challenge array from Redis using the hashed challenge ID key.
        $challenge = Cache::store('redis')->get($this->hasher->buildRedisKey('challenge', $challengeId));
        // Compute the expected HMAC browser hash for the current caller's session.
        $expectedBrowserHash = $this->hasher->hashBrowserContext($browserContext);

        // Verify the challenge exists, belongs to this browser, and contains all required metadata keys.
        if (! is_array($challenge)
            || ($challenge['browser_context'] ?? null) !== $expectedBrowserHash
            || ! isset($challenge['email'], $challenge['target'], $challenge['purpose'])
            || ! array_key_exists('user_id', $challenge)
            || ! array_key_exists('auth_version', $challenge)) {
            // Reject missing, expired, malformed, or cross-browser challenges.
            throw new OtpException;
        }

        // When caller context is supplied, also verify the challenge matches purpose, user_id, and auth_version.
        if ($purpose !== null && (
            $challenge['purpose'] !== $purpose->value
            || $challenge['user_id'] !== $userId
            || $challenge['auth_version'] !== $authVersion
        )) {
            // Reject mismatched actor or purpose.
            throw new OtpException;
        }

        // Return the validated challenge payload.
        return $challenge;
    }

    /**
     * Deletes an OTP challenge entry from Redis so it cannot be replayed.
     *
     * @return bool True if the key was removed from Redis, false otherwise.
     */
    public function deleteChallenge(string $challengeId): bool
    {
        // Delete the challenge key from Redis and cast the result to a strict boolean.
        return (bool) Cache::store('redis')->forget($this->hasher->buildRedisKey('challenge', $challengeId));
    }

    /**
     * Stores a single-use Action Proof payload in Redis using add() with the configured proof TTL.
     *
     * @return void Throws RuntimeException if Redis fails to store the action proof.
     */
    public function storeActionProof(string $token, array $context, int $ttl): void
    {
        // Build the SHA-256 Redis key for this action proof token.
        $key = $this->hasher->buildRedisKey('proof', $token);

        // Store the proof only if the key is fresh, with automatic expiration after $ttl seconds.
        if (! Cache::store('redis')->add($key, $context, $ttl)) {
            // Fail loudly if Redis cannot persist the action proof.
            throw new RuntimeException('Action proof unavailable');
        }
    }

    /**
     * Reads the raw Action Proof payload from Redis for verification prior to consumption.
     *
     * @return mixed Associative array {user_id, email, purpose, auth_version, browser_context, target, otp_record_id, expires_at}, or null if missing/expired.
     */
    public function getActionProof(string $token): mixed
    {
        // Fetch the action proof entry directly from the Redis cache store.
        return Cache::store('redis')->get($this->hasher->buildRedisKey('proof', $token));
    }

    /**
     * Deletes the Action Proof key from Redis; must return true to authorize single-use consumption.
     *
     * @return bool True if the proof key existed and was deleted, false if already consumed or expired.
     */
    public function deleteActionProof(string $token): bool
    {
        // Atomically remove the proof key from Redis and return whether a key was actually deleted.
        return (bool) Cache::store('redis')->forget($this->hasher->buildRedisKey('proof', $token));
    }

    /**
     * Saves a retry marker in Redis linking the old-email challengeId to the failed stage-2 recordId
     * so the student can retry sending the new-email OTP after cooldown.
     */
    public function storeEmailChangeRetry(string $previousChallengeId, string $recordId, int $ttl): void
    {
        // Store the stage-2 record ID under the previous challenge's retry key for $ttl seconds.
        Cache::store('redis')->put(
            $this->hasher->buildRedisKey('retry', $previousChallengeId),
            $recordId,
            $ttl,
        );
    }

    /**
     * Fetches the stage-2 otp_verifications record ID saved when a new-email dispatch previously failed.
     *
     * @return string|null Decimal record ID string if a retry marker exists, or null otherwise.
     */
    public function getEmailChangeRetry(string $previousChallengeId): ?string
    {
        // Look up any saved retry record ID for this old-email challenge.
        $retryId = Cache::store('redis')->get($this->hasher->buildRedisKey('retry', $previousChallengeId));

        // Return the ID as a string if present, or null if no retry marker exists.
        return is_string($retryId) || is_int($retryId) ? (string) $retryId : null;
    }

    /**
     * Stores a guest password-recovery decoy challenge and records its SHA-256 hash as the latest decoy
     * for that email so non-existent/banned accounts behave identically to real ones.
     *
     * @return void Throws RuntimeException if Redis fails to persist either key.
     */
    public function storeDecoyChallenge(string $challengeId, array $context, string $decoyHash, int $ttl): void
    {
        // Store the decoy challenge payload in Redis under its challenge key.
        $challengeStored = Cache::store('redis')->add(
            $this->hasher->buildRedisKey('challenge', $challengeId),
            $context,
            $ttl,
        );
        // Record the SHA-256 of this challengeId as the latest decoy challenge for this email.
        $latestStored = Cache::store('redis')->put(
            $this->hasher->buildRedisKey('latest', $decoyHash),
            hash('sha256', $challengeId),
            $ttl,
        );

        // Fail if either Redis write failed so callers do not receive a broken decoy challenge.
        if (! $challengeStored || ! $latestStored) {
            // Throw RuntimeException to trigger a safe 503 response.
            throw new RuntimeException('Challenge unavailable');
        }
    }

    /**
     * Checks whether the given challengeId is still the most recent decoy challenge issued for the email.
     *
     * @return bool True if the stored latest decoy hash equals sha256($challengeId).
     */
    public function isLatestDecoyChallenge(string $decoyHash, string $challengeId): bool
    {
        // Read the SHA-256 hash of the latest decoy challenge stored for this email.
        $latestChallengeHash = Cache::store('redis')->get($this->hasher->buildRedisKey('latest', $decoyHash));

        // Return true only if this challengeId matches the latest issued decoy challenge.
        return $latestChallengeHash === hash('sha256', $challengeId);
    }
}
