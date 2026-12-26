<?php

declare(strict_types=1);

namespace App\Modules\IdentityAccess\Controllers;

use App\Modules\IdentityAccess\Enums\OtpPurpose;
use App\Modules\IdentityAccess\Policies\OtpPolicy;
use App\Modules\IdentityAccess\Requests\SendOtpRequest;
use App\Modules\IdentityAccess\Requests\VerifyOtpRequest;
use App\Modules\IdentityAccess\Services\OtpException;
use App\Modules\IdentityAccess\Services\OtpWorkflow;
use App\Shared\Api\ApiResponse;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Timebox;
use Throwable;

final class OtpController
{
    private const RECOVERY_MINIMUM_MICROSECONDS = 200_000;

    /**
     * Handles POST /api/v1/auth/otp/send.
     * Delegates session, policy, Timebox, and error handling to executeOtpRequest() and returns a 202 challenge.
     *
     * @return JsonResponse HTTP 202 JSON containing message, challenge_id, expires_in (seconds), and resend_after (seconds),
     *                      or a standardized 403/422/429/503 error envelope with Cache-Control: private, no-store.
     */
    public function send(SendOtpRequest $request, OtpPolicy $policy, OtpWorkflow $workflow): JsonResponse
    {
        // Run the shared security pipeline and execute the send workflow, formatting the 202 challenge response.
        return $this->executeOtpRequest(
            request: $request,
            policy: $policy,
            operation: fn ($actor, $purpose, $input, $browser, $ip) => $this->buildChallengeAcceptedResponse(
                $workflow->send($actor, $purpose, $input, $browser, $ip)
            ),
            invalidCode: 'VALIDATION_FAILED',
            invalidMessage: 'Invalid verification request.',
        );
    }

    /**
     * Handles POST /api/v1/auth/otp/verify.
     * Delegates session, policy, Timebox, and error handling to executeOtpRequest() and returns either
     * a 200 Action Proof or a 202 second-stage challenge (for email_change).
     *
     * @return JsonResponse HTTP 200 {data: {verification_token, expires_in}} or HTTP 202 challenge payload,
     *                      or a standardized 403/422/429/503 error envelope with Cache-Control: private, no-store.
     */
    public function verify(VerifyOtpRequest $request, OtpPolicy $policy, OtpWorkflow $workflow): JsonResponse
    {
        // Run the shared security pipeline and execute the verify workflow, formatting proof or next-stage challenge.
        return $this->executeOtpRequest(
            request: $request,
            policy: $policy,
            operation: fn ($actor, $purpose, $input, $browser, $ip) => $this->buildVerifyResponse(
                $workflow->verify($actor, $purpose, $input, $browser, $ip)
            ),
            invalidCode: 'OTP_INVALID_OR_EXPIRED',
            invalidMessage: 'Invalid or expired code.',
        );
    }

    /**
     * Shared HTTP security pipeline for both send() and verify():
     * 1) Verifies an active started session,
     * 2) Checks OtpPolicy::allows() against actor status, auth_version, and role,
     * 3) Hashes the session ID as the browser binding context,
     * 4) Wraps guest PasswordRecovery in a 200ms Timebox to prevent timing enumeration,
     * 5) Maps OtpException / Throwable to safe JSON error responses and sets Cache-Control: private, no-store.
     *
     * @return JsonResponse Final HTTP JSON response with private, no-store cache headers.
     */
    private function executeOtpRequest(
        FormRequest $request,
        OtpPolicy $policy,
        callable $operation,
        string $invalidCode,
        string $invalidMessage,
    ): JsonResponse {
        try {
            // Require a started Laravel session so every challenge/proof can be bound to a browser session.
            if (! $request->hasSession() || ! $request->session()->isStarted()) {
                // Reject stateless/sessionless callers with 403 Forbidden.
                throw new OtpException(403);
            }

            // Load the currently authenticated user from the 'web' session guard (or null for guests).
            $actor = $request->user('web');
            // Convert the validated purpose string into the OtpPurpose enum.
            $purpose = OtpPurpose::from($request->validated('purpose'));

            // Verify that this actor (or guest) and their session auth_version are allowed to perform this purpose.
            if (! $policy->allows($actor, $request->session()->get('auth_version'), $purpose)) {
                // Reject unauthorized actors, banned users, revoked sessions, or disallowed purposes with 403.
                throw new OtpException(403);
            }

            // Hash the session ID so we never pass or store the raw session ID in OTP payloads.
            $browserContext = hash('sha256', $request->session()->getId());
            // Extract only the validated input fields from the FormRequest.
            $validatedInput = $request->validated();
            // Read the client IP address for per-IP rate limiting.
            $clientIp = (string) $request->ip();

            // Wrap the actual send or verify operation in a zero-arg closure for optional Timebox execution.
            $runOperation = fn (): JsonResponse => $operation($actor, $purpose, $validatedInput, $browserContext, $clientIp);

            // Pad guest password-recovery responses to 200ms to prevent email enumeration via timing.
            $response = $actor === null && $purpose === OtpPurpose::PasswordRecovery
                ? (new Timebox)->call($runOperation, self::RECOVERY_MINIMUM_MICROSECONDS)
                : $runOperation();
        } catch (OtpException $exception) {
            // Map domain OtpException status codes to sanitized, consistent API error envelopes.
            $response = match ($exception->status) {
                // 403 Forbidden for policy/ownership rejections.
                403 => ApiResponse::error('FORBIDDEN', 'Operation not permitted.', 403),
                // 422 Unprocessable Entity using either send or verify error code/message.
                422 => ApiResponse::error($invalidCode, $invalidMessage, 422),
                // 429 Too Many Requests when rate limits or max attempts are exceeded.
                429 => ApiResponse::error('RATE_LIMITED', 'Retry later.', 429),
                // Any other status (such as 503) becomes a generic service unavailable response.
                default => $this->buildServiceUnavailableResponse(),
            };
        } catch (Throwable) {
            // Database and queue exceptions may contain identity or message data, so return a generic 503.
            $response = $this->buildServiceUnavailableResponse();
        }

        // Prevent browsers or proxies from caching any OTP challenge or action proof response.
        return $response->header('Cache-Control', 'private, no-store');
    }

    /**
     * Formats the result returned by OtpWorkflow::verify() into an HTTP JSON response:
     * - 'action_proof' -> HTTP 200 {data: {verification_token: string, expires_in: int}}
     * - 'email_change_next' -> HTTP 202 challenge for the new email address.
     *
     * @return JsonResponse HTTP 200 or 202 response; throws OtpException(403) on unexpected result types.
     */
    private function buildVerifyResponse(array $result): JsonResponse
    {
        // Choose the HTTP response format based on the verification outcome type.
        return match ($result['type']) {
            // Normal purposes return HTTP 200 with the single-use verification_token.
            'action_proof' => ApiResponse::success($result['data']),
            // Stage 1 of email_change returns HTTP 202 with the new challenge for the new email address.
            'email_change_next' => $this->buildChallengeAcceptedResponse($result['data']),
            // Block registration/login internal types if they ever reach the public controller.
            default => throw new OtpException(403),
        };
    }

    /**
     * Builds the HTTP 202 Accepted JSON response after issuing or resending an OTP challenge.
     *
     * @return JsonResponse HTTP 202 payload: {message: string, challenge_id: string, expires_in: int, resend_after: int}.
     */
    private function buildChallengeAcceptedResponse(array $challenge): JsonResponse
    {
        // Return HTTP 202 Accepted with the challenge ID, expiry seconds, and resend cooldown seconds.
        return response()->json([
            // Human-readable status message.
            'message' => 'Verification required',
            // 64-hex challenge ID needed for the subsequent verify request.
            'challenge_id' => $challenge['challenge_id'],
            // Remaining challenge lifetime in seconds.
            'expires_in' => $challenge['expires_in'],
            // Minimum wait time in seconds before requesting a resend.
            'resend_after' => $challenge['resend_after'],
        ], 202);
    }

    /**
     * Builds a sanitized HTTP 503 Service Unavailable JSON error without leaking internal exception details.
     *
     * @return JsonResponse HTTP 503 payload: {message: 'Verification temporarily unavailable.', code: 'SERVICE_UNAVAILABLE'}.
     */
    private function buildServiceUnavailableResponse(): JsonResponse
    {
        // Return a generic 503 error envelope with no internal error details.
        return ApiResponse::error('SERVICE_UNAVAILABLE', 'Verification temporarily unavailable.', 503);
    }
}
