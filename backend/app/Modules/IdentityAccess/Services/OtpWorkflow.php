<?php

declare(strict_types=1);

namespace App\Modules\IdentityAccess\Services;

use App\Modules\IdentityAccess\Enums\AccountStatus;
use App\Modules\IdentityAccess\Enums\OtpPurpose;
use App\Modules\IdentityAccess\Enums\UserRole;
use App\Modules\IdentityAccess\Models\User;
use App\Shared\Api\DecimalId;

final class OtpWorkflow
{
    /**
     * Injects OtpService, OtpRateLimiter, and an optional SemesterOtpTarget implementation (provided by SemesterManagement).
     */
    public function __construct(
        private OtpService $otpService,
        private OtpRateLimiter $rateLimiter,
        private ?SemesterOtpTarget $semesters = null,
    ) {}

    /**
     * Orchestrates an OTP send/resend request: enforces the per-IP send budget, handles guest recovery,
     * resolves and validates the business target (uniqueness/D07), and issues or resends the OTP.
     *
     * @return array{challenge_id: string, expires_in: int, resend_after: int} Challenge metadata returned to the client (HTTP 202).
     */
    public function send(?User $actor, OtpPurpose $purpose, array $input, string $browser, string $ip): array
    {
        // Charge the client's per-IP hourly send budget before any user or target lookup.
        $this->rateLimiter->sendIp($ip);

        // Check if this request comes from an unauthenticated guest.
        $isGuestRecovery = $actor === null;
        // Route guest requests through the anti-enumeration password-recovery handler.
        if ($isGuestRecovery) {
            // Issue a real or decoy recovery challenge without revealing account existence.
            return $this->handleGuestPasswordRecovery($purpose, $input, $browser);
        }

        // Resolve and validate the business target (e.g., phone/email uniqueness or sensitive operation target).
        $target = $this->resolveTarget($actor, $purpose, $input);
        // Serialize the user's primary key as a canonical decimal string.
        $userId = DecimalId::serialize($actor->getRawOriginal('id'));

        // If an email_change request includes a challenge_id, resume/resend that existing challenge.
        if ($purpose === OtpPurpose::EmailChange && isset($input['challenge_id'])) {
            // Load the existing challenge bound to this browser session.
            $challenge = $this->otpService->challengeContext($input['challenge_id'], $browser);
            // Ensure the requested new_email matches the new_email originally bound to the challenge.
            if (($challenge['target']['new_email'] ?? null) !== $target['new_email']) {
                // Reject mismatched email_change resume attempts.
                throw new OtpException(422);
            }

            // Resend the OTP (or retry stage 2) for this email_change challenge.
            return $this->otpService->resendOtp($input['challenge_id'], $purpose, $userId, $actor->auth_version, $browser);
        }

        // Issue a brand-new OTP challenge for the authenticated actor and validated target.
        return $this->otpService->issueOtp(
            $userId,
            strtolower($actor->email),
            $purpose,
            $actor->auth_version,
            $browser,
            $target,
        );
    }

    /**
     * Orchestrates an OTP verify request: enforces the per-IP verify budget, loads the browser-bound challenge,
     * resolves guest recovery actors, re-validates the target against live DB state, and delegates verification.
     *
     * @return array<string, mixed> Either {type: 'action_proof', data: {verification_token: string, expires_in: int}}
     *                              or {type: 'email_change_next', data: {challenge_id: string, expires_in: int, resend_after: int}}.
     */
    public function verify(?User $actor, OtpPurpose $purpose, array $input, string $browser, string $ip): array
    {
        // Charge the client's per-IP verify budget before reading Redis or MySQL.
        $this->rateLimiter->verifyIp($ip);

        // Load the browser-bound challenge from Redis.
        $challenge = $this->otpService->challengeContext($input['challenge_id'], $browser);
        // Ensure the request's purpose matches the purpose stored inside the challenge.
        if ($purpose->value !== $challenge['purpose']) {
            // Reject purpose mismatch.
            throw new OtpException(422);
        }

        // For unauthenticated guest password recovery, resolve the actor from the challenge's user_id.
        if ($actor === null && $purpose === OtpPurpose::PasswordRecovery) {
            // If user_id is null, this is a decoy challenge; pass it to verifyOtp() to enforce decoy attempt limits.
            if ($challenge['user_id'] === null) {
                // Verify decoy challenge (always throws 422 on attempts 1-4 or 429 on attempt 5+).
                return $this->otpService->verifyOtp(
                    $input['challenge_id'], $input['otp'], $purpose, null, null, $browser, $ip,
                );
            }

            // Load the real user record associated with this recovery challenge.
            $actor = User::find($challenge['user_id']);
        }

        // Reject if the user does not exist or is no longer active.
        if ($actor === null || $actor->account_status !== AccountStatus::Active) {
            // Deny verification for missing or banned accounts.
            throw new OtpException(422);
        }

        // Recheck the target, including new email/phone availability and D07 semester state.
        $savedTarget = $challenge['target'];
        // Recompute the target from current DB/module state using the saved target inputs.
        $freshTarget = $this->resolveTarget($actor, $purpose, $savedTarget);
        // For email_change, verify old_email still matches; for all others, verify the full target still matches.
        $targetStillValid = $purpose === OtpPurpose::EmailChange
            ? ($savedTarget['old_email'] ?? null) === strtolower($actor->email)
            : $savedTarget === $freshTarget;

        // Abort if the target became invalid (e.g., phone taken or semester changed) since send().
        if (! $targetStillValid) {
            // Reject stale or conflicting targets.
            throw new OtpException(422);
        }

        // Delegate OTP verification, attempt recording, and proof/next-stage generation to OtpService.
        return $this->otpService->verifyOtp(
            $input['challenge_id'],
            $input['otp'],
            $purpose,
            DecimalId::serialize($actor->getRawOriginal('id')),
            $actor->auth_version,
            $browser,
            $ip,
        );
    }

    /**
     * Handles unauthenticated PasswordRecovery requests without disclosing whether the email exists or is banned:
     * missing or non-active accounts receive a Redis-only decoy challenge identical in shape to a real one.
     *
     * @return array{challenge_id: string, expires_in: int, resend_after: int} Real or decoy challenge metadata.
     */
    private function handleGuestPasswordRecovery(OtpPurpose $purpose, array $input, string $browser): array
    {
        // Reject guest requests that are not PasswordRecovery or omit the email field.
        if ($purpose !== OtpPurpose::PasswordRecovery || ! isset($input['email'])) {
            // Return 422 validation failure.
            throw new OtpException(422);
        }

        // Normalize the submitted recovery email to lowercase.
        $email = strtolower($input['email']);
        // Look up the user record by email.
        $actor = User::where('email', $email)->first();

        // If the account is missing, banned, or email doesn't match, issue a decoy challenge to prevent enumeration.
        if ($actor === null || $actor->account_status !== AccountStatus::Active || strtolower($actor->email) !== $email) {
            // Return a Redis-only decoy challenge with the exact same JSON shape as a real one.
            return $this->otpService->decoyRecovery($email, $browser);
        }

        // Issue a real password-recovery OTP (with guestRecovery=true so queue failures also fall back to a decoy).
        return $this->otpService->issueOtp(
            DecimalId::serialize($actor->getRawOriginal('id')),
            $email,
            $purpose,
            $actor->auth_version,
            $browser,
            ['email' => $email],
            guestRecovery: true,
        );
    }

    /**
     * Resolves and validates the business target for the requested purpose:
     * checks email/phone uniqueness in users, verifies recovery email ownership, or delegates sensitive actions.
     *
     * @return array<string, mixed> Server-derived target array (e.g., ['new_phone_number' => '01012345678']).
     */
    private function resolveTarget(User $actor, OtpPurpose $purpose, array $input): array
    {
        // Delegate Owner-only sensitive operations (promote, demote, semester_start, semester_end).
        if ($purpose === OtpPurpose::SensitiveOperation) {
            // Resolve and validate the sensitive target.
            return $this->resolveSensitiveOperationTarget(
                $input['action'],
                DecimalId::parse($input['target_id'] ?? null),
            );
        }

        // For PasswordRecovery, ensure any provided email matches the authenticated actor's email.
        if ($purpose === OtpPurpose::PasswordRecovery) {
            // Normalize the actor's current email.
            $email = strtolower($actor->email);
            // Reject if a signed-in user tries to request recovery for a different email address.
            if (isset($input['email']) && strtolower($input['email']) !== $email) {
                // Deny cross-account recovery attempts with 403.
                throw new OtpException(403);
            }

            // Return the canonical recovery target.
            return ['email' => $email];
        }

        // Map EmailChange and PhoneNumberChange to their database column and submitted new value.
        [$column, $value] = match ($purpose) {
            // Normalize new_email to lowercase for uniqueness lookup.
            OtpPurpose::EmailChange => ['email', strtolower($input['new_email'])],
            // Use the validated Egyptian mobile number string.
            OtpPurpose::PhoneNumberChange => ['phone_number', $input['new_phone_number']],
            // Reject any other purpose that should not enter this path.
            default => throw new OtpException(403),
        };

        // Ensure the new email or phone number is not already registered to any user.
        if (User::where($column, $value)->exists()) {
            // Reject duplicate email/phone numbers with 422.
            throw new OtpException(422);
        }

        // Return the target array keyed as 'new_email' or 'new_phone_number'.
        return ['new_'.$column => $value];
    }

    /**
     * Resolves Owner-only SensitiveOperation targets: delegates semester_start/semester_end to SemesterOtpTarget (503 if unbound)
     * and verifies that promote/demote targets an active Student/Admin respectively.
     *
     * @return array<string, mixed> Normalized sensitive operation target (e.g., ['action' => 'promote', 'target_id' => '42']).
     */
    private function resolveSensitiveOperationTarget(string $action, ?string $targetId): array
    {
        // Semester start/end depend on the SemesterOtpTarget contract from SemesterManagement.
        if (in_array($action, ['semester_start', 'semester_end'], true)) {
            // Fail closed with 503 if SemesterManagement has not bound a SemesterOtpTarget implementation yet.
            if ($this->semesters === null) {
                // Missing semester source is treated as unavailable, never as empty history.
                throw new OtpException(503);
            }

            // Resolve the D07 semester_start or semester_end target from the latest semester state.
            return $this->semesters->resolve($action, $targetId);
        }

        // Determine which current role the target user must have for promote/demote.
        $expectedRole = match ($action) {
            // Promote is only valid for an active Student.
            'promote' => UserRole::Student,
            // Demote is only valid for an active Admin.
            'demote' => UserRole::Admin,
            // Reject any unknown action.
            default => throw new OtpException(403),
        };

        // Look up the target user by ID.
        $targetUser = User::find($targetId);
        // Verify the target user exists, holds the expected role, and is currently active.
        if ($targetUser === null || $targetUser->role !== $expectedRole || $targetUser->account_status !== AccountStatus::Active) {
            // Deny invalid or ineligible promotion/demotion targets with 403.
            throw new OtpException(403);
        }

        // Return the validated promote/demote target payload.
        return ['action' => $action, 'target_id' => $targetId];
    }
}
