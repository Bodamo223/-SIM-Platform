<?php

declare(strict_types=1);

namespace App\Modules\IdentityAccess\Services;

use LogicException;

/**
 * Generates OTP codes/tokens and computes HMAC-SHA256 digests and Redis keys.
 */
final class OtpHasher
{
    /**
     * Generates a cryptographically secure 6-digit numeric OTP padded with leading zeroes (e.g., "004821").
     *
     * @return string 6-character numeric OTP string.
     */
    public function generateNumericOtp(): string
    {
        // Read the configured OTP digit length (must be 6).
        $length = config('otp.length');
        // Fail loudly if configuration was accidentally changed from 6 digits.
        if ($length !== 6) {
            // Throw LogicException because this is a server configuration error.
            throw new LogicException('Invalid OTP length configuration');
        }

        // Generate a cryptographically random integer from 0 to 999999 and left-pad with zeroes to 6 chars.
        return str_pad((string) random_int(0, 10 ** $length - 1), $length, '0', STR_PAD_LEFT);
    }

    /**
     * Generates a cryptographically secure 64-character lowercase hexadecimal token (32 random bytes)
     * used for challenge IDs and action proof verification tokens.
     *
     * @return string 64-character hex string.
     */
    public function generateRandomToken(): string
    {
        // Generate 32 cryptographically secure random bytes and encode them as 64 lowercase hex characters.
        return bin2hex(random_bytes(32));
    }

    /**
     * Computes the HMAC-SHA256 digest of the OTP code bound to its challengeId and full context
     * (excluding otp_record_id) so a code hash cannot be reused across targets, browsers, or challenges.
     *
     * @return string 64-character hex HMAC-SHA256 digest stored in otp_verifications.code_hash.
     */
    public function hashOtpCode(string $challengeId, array $contextWithoutRecordId, string $otp): string
    {
        // Hash the OTP together with its challenge ID and full context under the 'code' domain.
        return $this->computeHmac('code', [$challengeId, $contextWithoutRecordId, $otp]);
    }

    /**
     * Computes a domain-separated HMAC-SHA256 hash of the caller's browser context (hashed session ID).
     *
     * @return string 64-character hex browser binding hash stored in Redis challenges and proofs.
     */
    public function hashBrowserContext(string $browserContext): string
    {
        // Reject empty or whitespace-only browser contexts to prevent unbound challenges/proofs.
        if (trim($browserContext) === '') {
            // Throw generic OtpException (422).
            throw new OtpException;
        }

        // Hash the browser context under the 'browser' domain.
        return $this->computeHmac('browser', [$browserContext]);
    }

    /**
     * Computes the lock scope identifier for OtpLock by hashing (userId ?? email, purpose)
     * so concurrent requests for the same actor and purpose serialize cleanly.
     *
     * @return string 64-character hex scope key passed to OtpLock::run().
     */
    public function hashLockScope(?string $userId, string $email, string $purpose): string
    {
        // Hash the actor identifier (userId if present, otherwise email) and purpose under the 'scope' domain.
        return $this->computeHmac('scope', [$userId ?? $email, $purpose]);
    }

    /**
     * Computes a domain-separated HMAC-SHA256 digest of a guest recovery email
     * used to track the latest decoy challenge in Redis without exposing raw emails in keys.
     *
     * @return string 64-character hex decoy key identifier.
     */
    public function hashDecoyEmail(string $email): string
    {
        // Hash the normalized email under the 'decoy' domain.
        return $this->computeHmac('decoy', [$email]);
    }

    /**
     * Validates that a raw token is 64 hex characters and builds the namespaced Redis cache key
     * by hashing the raw token with SHA-256 so raw tokens are never stored as Redis key names.
     *
     * @return string Redis cache key in the format "otp:{type}:{sha256_hex}".
     */
    public function buildRedisKey(string $type, string $hexToken): string
    {
        // Reject any token that is not an exact 64-character hexadecimal string.
        if (strlen($hexToken) !== 64 || ! ctype_xdigit($hexToken)) {
            // Throw generic OtpException (422) on malformed token input.
            throw new OtpException;
        }

        // Hash the raw token with SHA-256 so even Redis key inspection never reveals the raw token.
        return "otp:{$type}:".hash('sha256', $hexToken);
    }

    /**
     * Computes a domain-separated HMAC-SHA256 digest using config('otp.hmac_key') and JSON-encoded [domain, data].
     *
     * @return string 64-character hex HMAC-SHA256 digest; throws LogicException if otp.hmac_key is misconfigured.
     */
    private function computeHmac(string $domain, array $data): string
    {
        // Load the server-side 64-hex HMAC secret key from config/otp.php.
        $secretKey = config('otp.hmac_key');
        // Ensure the HMAC key is present and is a valid 64-character hex string.
        if (! is_string($secretKey) || strlen($secretKey) !== 64 || ! ctype_xdigit($secretKey)) {
            // Throw LogicException because OTP hashing cannot operate safely without a valid key.
            throw new LogicException('Invalid OTP key');
        }

        // Compute and return the HMAC-SHA256 digest of the JSON-serialized domain + data pair.
        return hash_hmac('sha256', json_encode([$domain, $data], JSON_THROW_ON_ERROR), $secretKey);
    }
}
