<?php

declare(strict_types=1);

namespace App\Modules\IdentityAccess\Requests;

use App\Modules\IdentityAccess\Enums\OtpPurpose;
use App\Shared\Api\ApiResponse;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

final class VerifyOtpRequest extends FormRequest
{
    /**
     * Defines validation rules for POST /api/v1/auth/otp/verify:
     * requires a valid OtpPurpose, a 64-character lowercase hex challenge_id, and a 6-digit numeric otp.
     *
     * @return array<string, array<int, mixed>> Map of request field names to Laravel validation rules.
     */
    public function rules(): array
    {
        // Return the exact three required fields for verifying an OTP challenge.
        return [
            // Purpose must be a valid OtpPurpose enum string.
            'purpose' => ['required', 'string', Rule::enum(OtpPurpose::class)],
            // Challenge ID must be an exact 64-character lowercase hex string.
            'challenge_id' => ['required', 'string', 'regex:/\A[a-f0-9]{64}\z/'],
            // OTP code must be an exact 6-digit string (allowing leading zeroes).
            'otp' => ['required', 'string', 'regex:/\A[0-9]{6}\z/'],
        ];
    }

    /**
     * Rejects non-JSON requests (415) and blocks query parameters or unexpected JSON keys (422)
     * before Laravel runs validation.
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

        // Reject any URL query parameters or any JSON body keys other than purpose, challenge_id, and otp.
        if ($this->query->count() > 0 || array_diff_key($this->all(), $this->rules()) !== []) {
            // Immediately abort with HTTP 422 to block unexpected fields.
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
