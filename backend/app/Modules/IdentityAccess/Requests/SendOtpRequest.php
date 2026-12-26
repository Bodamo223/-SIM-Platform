<?php

declare(strict_types=1);

namespace App\Modules\IdentityAccess\Requests;

use App\Modules\IdentityAccess\Enums\OtpPurpose;
use App\Shared\Api\ApiResponse;
use App\Shared\Api\DecimalIdRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

final class SendOtpRequest extends FormRequest
{
    /**
     * Defines validation rules for POST /api/v1/auth/otp/send based on the requested OTP purpose.
     * Enforces strict formats for Egyptian phone numbers, emails, 64-hex challenge IDs, and D07 sensitive actions.
     *
     * @return array<string, array<int, mixed>> Map of request field names to Laravel validation rules.
     */
    public function rules(): array
    {
        // Define the rule requiring 'purpose' to be one of the valid OtpPurpose enum string values.
        $purposeRules = ['required', 'string', Rule::enum(OtpPurpose::class)];
        // Define the rule requiring 'challenge_id' to be an exact 64-character lowercase hex string.
        $challengeRules = ['required', 'string', 'regex:/\A[a-f0-9]{64}\z/'];
        // Read the raw 'purpose' value sent in the JSON request body.
        $purposeName = $this->input('purpose');
        // Safely convert the string to an OtpPurpose enum case (or null if invalid/non-string).
        $purpose = is_string($purposeName) ? OtpPurpose::tryFrom($purposeName) : null;

        // Pick the extra required/optional fields allowed for the chosen OTP purpose.
        $purposeSpecificRules = match ($purpose) {
            // Registration and privileged login resends require the existing challenge_id.
            OtpPurpose::LoginVerification, OtpPurpose::EmailVerification => [
                // Require the 64-hex challenge_id of the pending flow.
                'challenge_id' => $challengeRules,
            ],
            // Password recovery optionally accepts an email (required for guests, checked later in workflow).
            OtpPurpose::PasswordRecovery => [
                // Validate email format and max length when 'email' is present.
                'email' => ['sometimes', 'required', 'string', 'max:255', 'email'],
            ],
            // Phone number change requires a valid Egyptian mobile number (010, 011, 012, or 015 + 8 digits).
            OtpPurpose::PhoneNumberChange => [
                // Enforce the Egyptian mobile phone regex pattern.
                'new_phone_number' => ['required', 'string', 'regex:/\A01[0125][0-9]{8}\z/'],
            ],
            // Email change requires the new email and optionally accepts challenge_id to resume stage 2.
            OtpPurpose::EmailChange => [
                // Validate the new email address format and length.
                'new_email' => ['required', 'string', 'max:255', 'email'],
                // Allow an optional 64-hex challenge_id when retrying or resuming stage 2.
                'challenge_id' => ['sometimes', ...$challengeRules],
            ],
            // Owner-only sensitive operations require an action name and conditionally a target_id.
            OtpPurpose::SensitiveOperation => [
                // Restrict 'action' to the four allowed sensitive actions.
                'action' => ['required', 'string', Rule::in(['promote', 'demote', 'semester_start', 'semester_end'])],
                // Forbid target_id for semester_start (D07 computes it server-side), require valid DecimalId otherwise.
                'target_id' => ['missing_if:action,semester_start', 'required_unless:action,semester_start', new DecimalIdRule],
            ],
            // If purpose is missing or unknown, add no extra fields so 'purpose' validation fails cleanly.
            default => [],
        };

        // Combine the base 'purpose' rule with the purpose-specific rules.
        return ['purpose' => $purposeRules] + $purposeSpecificRules;
    }

    /**
     * Rejects non-JSON requests (415) and blocks query parameters or unexpected JSON keys (422)
     * before Laravel runs validation, preventing target/parameter injection.
     *
     * @return void Throws HttpResponseException on invalid content type or unexpected fields.
     */
    protected function prepareForValidation(): void
    {
        // Reject the request with HTTP 415 if the Content-Type is not JSON.
        if (! $this->isJson()) {
            // Immediately abort with a standardized UNSUPPORTED_MEDIA_TYPE JSON error.
            throw new HttpResponseException(
                ApiResponse::error('UNSUPPORTED_MEDIA_TYPE', 'JSON required.', 415)
            );
        }

        // Reject any URL query parameters or any JSON body keys not declared in rules().
        if ($this->query->count() > 0 || array_diff_key($this->all(), $this->rules()) !== []) {
            // Immediately abort with HTTP 422 to block target/parameter injection attacks.
            throw new HttpResponseException(
                ApiResponse::error('VALIDATION_FAILED', 'Unexpected fields.', 422)
            );
        }
    }

    /**
     * Converts Laravel validation failures into the unified SIM ApiResponse JSON error envelope (422).
     *
     * @return never Always throws HttpResponseException with code 'VALIDATION_FAILED' and field errors.
     */
    protected function failedValidation(Validator $validator): never
    {
        // Throw an HTTP 422 JSON error containing the validation messages per field.
        throw new HttpResponseException(
            ApiResponse::error('VALIDATION_FAILED', 'Validation failed.', 422, $validator->errors()->toArray())
        );
    }
}
