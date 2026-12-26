<?php

namespace App\Modules\IdentityAccess\jobs;

use App\Modules\IdentityAccess\Enums\OtpPurpose;
use App\Modules\IdentityAccess\Mail\OtpMail;
use App\Modules\IdentityAccess\Models\OtpVerification;
use App\Modules\IdentityAccess\Services\OtpService;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;
use RuntimeException;
use Throwable;

class SendOtpEmailJob implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable;

    /**
     * Creates an encrypted queued job on the 'high' queue to deliver an OTP email asynchronously after DB commit.
     */
    public function __construct(
        private int|string $otpRecordId,
        private string $email,
        private string $otp,
        private OtpPurpose $otpPurpose,
    ) {
        // Route OTP emails to the 'high' priority queue for fast delivery.
        $this->onQueue('high');
    }

    /**
     * Re-checks mail transport safety and verifies the otp_verifications row is still active, unverified,
     * and below max_attempts before sending OtpMail; wraps any failure in a sanitized RuntimeException.
     *
     * @return void Returns silently if the OTP record was superseded, expired, or already verified.
     */
    public function handle(): void
    {
        try {
            // Re-verify the configured mail transport is safe before sending the OTP code.
            OtpService::assertMailTransport();
            // Load the otp_verifications record from MySQL.
            $otpRecord = OtpVerification::find($this->otpRecordId);
            // Read the configured maximum verification attempts.
            $maxAttempts = config('otp.max_attempts');

            // Ensure max_attempts is a valid positive integer.
            if (! is_int($maxAttempts) || $maxAttempts <= 0) {
                // Fail loudly on invalid configuration.
                throw new RuntimeException('Invalid max attempts configuration');
            }

            // Skip sending silently if the record is missing, mismatched, expired, already verified, or locked out.
            if (! $otpRecord || $otpRecord->email !== $this->email
                || $otpRecord->purpose !== $this->otpPurpose
                || $otpRecord->expires_at->lessThanOrEqualTo(now())
                || $otpRecord->verified_at !== null || $otpRecord->failed_attempts >= $maxAttempts) {
                // Do not send stale or superseded OTP emails.
                return;
            }

            // Render and send the Arabic OtpMail template to the verified recipient email address.
            Mail::to($otpRecord->email)->send(new OtpMail($this->otp, $this->otpPurpose, $otpRecord->expires_at));
        } catch (Throwable) {
            // Mail and database errors can include the recipient or the code, so throw a generic message.
            throw new RuntimeException('OTP delivery unavailable');
        }
    }
}
