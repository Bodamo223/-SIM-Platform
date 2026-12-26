<?php

namespace App\Modules\IdentityAccess\Services;

use RuntimeException;

final class OtpException extends RuntimeException
{
    /**
     * Creates an OtpException carrying the HTTP status code (403 Forbidden, 422 Invalid/Expired, 429 Rate Limited, or 503 Unavailable)
     * that OtpController maps into a sanitized ApiResponse JSON error.
     */
    public function __construct(public readonly int $status = 422)
    {
        // Initialize RuntimeException with a generic internal message matching the HTTP status code.
        parent::__construct(match ($status) {
            // Rate-limit or lock-contention failure.
            429 => 'OTP rate limit exceeded',
            // Authorization or policy violation.
            403 => 'OTP operation not permitted',
            // Default invalid, expired, or mismatched OTP/challenge/proof.
            default => 'Invalid or expired OTP or proof',
        }, $status);
    }
}
