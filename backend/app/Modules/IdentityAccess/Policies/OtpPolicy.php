<?php

declare(strict_types=1);

namespace App\Modules\IdentityAccess\Policies;

use App\Modules\IdentityAccess\Enums\AccountStatus;
use App\Modules\IdentityAccess\Enums\OtpPurpose;
use App\Modules\IdentityAccess\Enums\UserRole;
use App\Modules\IdentityAccess\Models\User;
use App\Modules\IdentityAccess\Services\OtpException;
use App\Shared\Api\DecimalId;
use Illuminate\Support\Facades\Validator;

final class OtpPolicy
{
    /**
     * Checks whether the current HTTP actor (or guest) is permitted to use the public OTP endpoints
     * for the given purpose, verifying active account status, matching session auth_version, and role rules.
     *
     * @return bool True if allowed to proceed; false triggers HTTP 403 Forbidden.
     */
    public function allows(?User $actor, mixed $sessionAuthVersion, OtpPurpose $purpose): bool
    {
        // Unauthenticated guests are only allowed to use the public endpoints for PasswordRecovery.
        if ($actor === null) {
            // Return true only when the purpose is PasswordRecovery.
            return $purpose === OtpPurpose::PasswordRecovery;
        }

        // Reject banned users or sessions whose auth_version no longer matches the user's current auth_version.
        if ($actor->account_status !== AccountStatus::Active || $sessionAuthVersion !== $actor->auth_version) {
            // Deny access so revoked sessions cannot request or verify OTPs.
            return false;
        }

        // Pending registration and login are only valid inside their owning flows, not on public OTP routes.
        if (in_array($purpose, [OtpPurpose::EmailVerification, OtpPurpose::LoginVerification], true)) {
            // Deny access on public endpoints.
            return false;
        }

        // Finally, check that the user's role is permitted for this OTP purpose.
        return self::isRoleAllowed($actor->role, $purpose);
    }

    /**
     * Validates the shape of the operation target and normalizes it into the canonical structure
     * stored inside the challenge and action proof (e.g., adding stage='old' for email_change).
     *
     * @return array<string, mixed> Normalized target array bound to the OTP challenge/proof.
     */
    public static function normalizeTarget(OtpPurpose $purpose, string $email, array $target): array
    {
        // Reject invalid actor emails or empty target arrays immediately.
        if (! self::isValidEmail($email) || $target === []) {
            // Deny malformed targets with 403.
            throw new OtpException(403);
        }

        // EmailChange requires normalizing the new email and initializing the two-stage flow at stage 'old'.
        if ($purpose === OtpPurpose::EmailChange) {
            // Normalize the requested new email to lowercase and trimmed whitespace.
            $newEmail = strtolower(trim($target['new_email'] ?? ''));
            // Ensure only new_email was supplied, it is valid, and it differs from the current email.
            if (count($target) !== 1 || ! self::isValidEmail($newEmail) || $newEmail === $email) {
                // Reject invalid or identical new email addresses.
                throw new OtpException(403);
            }

            // Return the canonical stage-'old' target structure for email_change.
            return ['old_email' => $email, 'new_email' => $newEmail, 'stage' => 'old'];
        }

        // Validate the target structure for all other OTP purposes.
        $isValid = match ($purpose) {
            // Password recovery target must exactly match ['email' => $email].
            OtpPurpose::PasswordRecovery => $target === ['email' => $email],
            // Phone number change must have exactly 'new_phone_number' matching the Egyptian mobile regex.
            OtpPurpose::PhoneNumberChange => count($target) === 1
                && is_string($target['new_phone_number'] ?? null)
                && preg_match('/\A01[0125][0-9]{8}\z/', $target['new_phone_number']) === 1,
            // Sensitive operations must pass D07/role-target structural validation.
            OtpPurpose::SensitiveOperation => self::isValidSensitiveAction($target),
            // The registration and password-login flows own their pending state.
            OtpPurpose::EmailVerification, OtpPurpose::LoginVerification => true,
        };

        // Throw 403 if the target did not pass purpose-specific validation.
        if (! $isValid) {
            // Deny invalid target payloads.
            throw new OtpException(403);
        }

        // Return the validated target array as-is.
        return $target;
    }

    /**
     * Re-fetches the actor from the write database (optionally locking the row with SELECT ... FOR UPDATE)
     * to verify the user is still active, matches auth_version, email, and role before issuing, verifying, or consuming.
     *
     * @return void Throws OtpException(403) if the actor state no longer matches the OTP context.
     */
    public static function assertActorIsStillValid(array $context, bool $lockForUpdate = false): void
    {
        // Convert the stored purpose string back into the OtpPurpose enum.
        $purpose = OtpPurpose::from($context['purpose']);

        // EmailVerification happens before a user record exists, so user_id and auth_version must both be null.
        if ($purpose === OtpPurpose::EmailVerification) {
            // Reject if any user_id or auth_version was unexpectedly attached to a registration context.
            if ($context['user_id'] !== null || $context['auth_version'] !== null) {
                // Deny inconsistent registration context.
                throw new OtpException(403);
            }

            // Nothing to query in users for pre-registration email verification.
            return;
        }

        // All other purposes require a valid decimal user_id and a positive auth_version epoch.
        if (! self::isValidDecimalId($context['user_id']) || $context['auth_version'] < 1) {
            // Deny malformed actor identifiers.
            throw new OtpException(403);
        }

        // Query the users table on the primary write connection to avoid replica lag.
        $query = User::query()->useWritePdo();
        // Acquire a row-level FOR UPDATE lock when called inside an issuance or verification transaction.
        if ($lockForUpdate) {
            // Lock the user row until the transaction commits.
            $query->lockForUpdate();
        }

        // Load the user record by ID.
        $user = $query->find($context['user_id']);
        // For email_change, the user's DB email must still match old_email (even during stage 'new').
        $expectedEmail = $purpose === OtpPurpose::EmailChange
            ? $context['target']['old_email']
            : $context['email'];

        // Verify the user still exists, is active, has the same auth_version, same email, and allowed role.
        if (! $user
            || $user->account_status !== AccountStatus::Active
            || (string) $user->auth_version !== (string) $context['auth_version']
            || strtolower(trim($user->email)) !== $expectedEmail
            || ! self::isRoleAllowed($user->role, $purpose)) {
            // Deny the operation if any actor invariant changed since the challenge was issued.
            throw new OtpException(403);
        }
    }

    /**
     * Checks the role-to-purpose matrix (e.g., Owner-only SensitiveOperation, Student-only EmailChange/PhoneNumberChange).
     *
     * @return bool True if the given UserRole is permitted for the OtpPurpose.
     */
    private static function isRoleAllowed(UserRole $role, OtpPurpose $purpose): bool
    {
        // Match each OTP purpose to the role(s) authorized to perform it.
        return match ($purpose) {
            // Only the Owner can perform sensitive operations (promote, demote, semester start/end).
            OtpPurpose::SensitiveOperation => $role === UserRole::Owner,
            // Only Students can self-service change their email or phone number.
            OtpPurpose::EmailChange, OtpPurpose::PhoneNumberChange => $role === UserRole::Student,
            // Privileged login OTP applies to Admin and Owner accounts.
            OtpPurpose::LoginVerification => in_array($role, [UserRole::Admin, UserRole::Owner], true),
            // Any active user role can recover their password.
            OtpPurpose::PasswordRecovery => true,
            // Authenticated users cannot use EmailVerification (registration only).
            OtpPurpose::EmailVerification => false,
        };
    }

    /**
     * Validates that an email string satisfies Laravel's required/max:255/email rules.
     *
     * @return bool True if the email format and length are valid.
     */
    private static function isValidEmail(string $email): bool
    {
        // Run Laravel's validator on the single email value.
        return Validator::make(['email' => $email], ['email' => ['required', 'max:255', 'email']])->passes();
    }

    /**
     * Validates the structure and fields of a D07 SensitiveOperation target
     * (either semester_start with number & last_semester_id, or semester_end/promote/demote with target_id).
     *
     * @return bool True if the target structure is valid for a sensitive operation.
     */
    private static function isValidSensitiveAction(array $target): bool
    {
        // Read the sensitive action name from the target array.
        $action = $target['action'] ?? null;

        // Validate D07 semester_start structure: exact 3 keys, number in [1, 2], and consistent last_semester_id.
        if ($action === 'semester_start') {
            // Ensure first semester has null last_semester_id with number=1, or subsequent starts have a valid decimal ID.
            return count($target) === 3
                && array_key_exists('last_semester_id', $target)
                && in_array($target['number'] ?? null, [1, 2], true)
                && ($target['last_semester_id'] === null
                    ? $target['number'] === 1
                    : self::isValidDecimalId($target['last_semester_id']));
        }

        // All other sensitive actions require exactly 2 keys: action + a valid decimal target_id.
        return in_array($action, ['semester_end', 'promote', 'demote'], true)
            && count($target) === 2
            && self::isValidDecimalId($target['target_id'] ?? null);
    }

    /**
     * Checks that a value is a canonical unsigned BIGINT decimal string via DecimalId::parse().
     *
     * @return bool True if the value is a valid decimal database ID string.
     */
    private static function isValidDecimalId(mixed $value): bool
    {
        // Return true only when the value is a string and passes DecimalId::parse().
        return is_string($value) && DecimalId::parse($value) !== null;
    }
}
