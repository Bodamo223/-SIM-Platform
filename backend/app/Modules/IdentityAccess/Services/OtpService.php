<?php

declare(strict_types=1);

namespace App\Modules\IdentityAccess\Services;

use App\Modules\IdentityAccess\Enums\OtpPurpose;
use App\Modules\IdentityAccess\jobs\SendOtpEmailJob;
use App\Modules\IdentityAccess\Models\OtpVerification;
use App\Modules\IdentityAccess\Policies\OtpPolicy;
use App\Shared\Api\DecimalId;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use LogicException;
use RuntimeException;
use Throwable;

/**
 * Internal OTP operations. OtpWorkflow checks each request's IP before lookups.
 * Registration and login callers must also reserve the IP budget at entry.
 */
class OtpService
{
    /**
     * Injects the rate limiter, HMAC/token hasher, and Redis challenge/proof store.
     */
    public function __construct(
        private readonly OtpRateLimiter $rateLimiter,
        private readonly OtpHasher $hasher,
        private readonly OtpRedisStore $redisStore,
    ) {}

    /**
     * Verifies that the active mail transport is a real delivery driver (smtp, ses, postmark, resend, sendmail)
     * or 'array' in testing, preventing OTP codes from ever being written to log/failover transports.
     *
     * @return void Throws OtpException(503) if the configured mail transport is unsafe.
     */
    public static function assertMailTransport(): void
    {
        // Read the default mailer name from config/mail.php.
        $mailer = config('mail.default');
        // Read the transport driver configured for that mailer.
        $transport = config("mail.mailers.$mailer.transport");

        // Allow Laravel's in-memory 'array' mailer strictly during automated testing.
        if ($transport === 'array' && app()->environment('testing')) {
            // Safe for testing; return without error.
            return;
        }

        // Reject any non-delivery transport (such as 'log' or 'failover') so OTP codes never leak to logs.
        if (! in_array($transport, ['smtp', 'ses', 'postmark', 'resend', 'sendmail'], true)) {
            // Return 503 Service Unavailable.
            throw new OtpException(503);
        }
    }

    /**
     * Issues a Redis-only decoy challenge for missing or banned guest password-recovery emails
     * so attackers cannot enumerate registered accounts from HTTP status codes or payload shape.
     *
     * @return array{challenge_id: string, expires_in: int, resend_after: int} Decoy challenge metadata matching a real response.
     */
    public function decoyRecovery(string $email, string $browserContext): array
    {
        // Verify mail transport safety first so a misconfigured mailer behaves identically for guests.
        self::assertMailTransport();
        // Normalize the target email to lowercase and trim whitespace.
        $normalizedEmail = strtolower(trim($email));

        // Charge the send rate limiter for this email so decoy requests cannot bypass send quotas.
        $this->rateLimiter->send('email:'.$normalizedEmail, OtpPurpose::PasswordRecovery->value, '', null);

        // Store and return a Redis-only decoy challenge bound to the caller's browser.
        return $this->storeDecoyChallenge($normalizedEmail, $this->hasher->hashBrowserContext($browserContext));
    }

    /**
     * Builds the browser- and target-bound OTP context, sets login_deadline for LoginVerification,
     * and acquires OtpLock to issue a new OTP record, Redis challenge, and queued email.
     *
     * @return array{challenge_id: string, expires_in: int, resend_after: int} Issued challenge metadata.
     */
    public function issueOtp(
        ?string $userId,
        string $email,
        OtpPurpose $purpose,
        ?int $authVersion,
        string $browserContext,
        array $target,
        bool $guestRecovery = false,
    ): array {
        // Normalize the recipient email address.
        $normalizedEmail = strtolower(trim($email));
        // Build the immutable context array that will be bound to both the code hash and Redis challenge.
        $context = [
            // User's decimal ID string (or null for pre-registration EmailVerification).
            'user_id' => $userId,
            // Normalized recipient email address.
            'email' => $normalizedEmail,
            // String value of the OtpPurpose enum.
            'purpose' => $purpose->value,
            // User's session epoch (or null for EmailVerification).
            'auth_version' => $authVersion,
            // HMAC hash of the caller's browser session ID.
            'browser_context' => $this->hasher->hashBrowserContext($browserContext),
            // Normalized business target validated by OtpPolicy.
            'target' => OtpPolicy::normalizeTarget($purpose, $normalizedEmail, $target),
        ];

        // For privileged login verification, anchor a fixed 5-minute deadline that resends cannot extend.
        if ($purpose === OtpPurpose::LoginVerification) {
            // Compute the absolute Unix timestamp when the login challenge must expire.
            $context['login_deadline'] = now()->getTimestamp() + config('otp.login_challenge_ttl');
        }

        // Compute the lock scope key from (user_id ?? email, purpose).
        $lockScope = $this->hasher->hashLockScope($context['user_id'], $context['email'], $context['purpose']);

        // Acquire the two-layer Redis + MySQL lock and issue the OTP inside the critical section.
        return OtpLock::run(
            $lockScope,
            fn (OtpLock $lock): array => $this->issueUnderLock($context, $lock, guestRecovery: $guestRecovery),
        );
    }

    /**
     * Loads an OTP challenge from Redis and verifies that it belongs to the caller's browser context
     * (and optionally matches the expected purpose, userId, and authVersion).
     *
     * @return array<string, mixed> Challenge payload: {user_id, email, purpose, auth_version, browser_context, target, otp_record_id?, login_deadline?}.
     */
    public function challengeContext(
        string $challengeId,
        string $browserContext,
        ?OtpPurpose $purpose = null,
        ?string $userId = null,
        ?int $authVersion = null,
    ): array {
        // Delegate challenge lookup and browser/actor validation to OtpRedisStore.
        return $this->redisStore->getChallenge($challengeId, $browserContext, $purpose, $userId, $authVersion);
    }

    /**
     * Resends a fresh OTP for an existing unverified challenge (superseding the previous code and Redis challenge)
     * or resumes a failed stage-2 email_change dispatch when a retry marker or verified old record exists.
     *
     * @return array{challenge_id: string, expires_in: int, resend_after: int} New challenge metadata with remaining TTL.
     */
    public function resendOtp(
        string $challengeId,
        OtpPurpose $purpose,
        ?string $userId,
        ?int $authVersion,
        string $browserContext,
    ): array {
        // Load and validate the existing challenge against browser, purpose, userId, and authVersion.
        $context = $this->challengeContext($challengeId, $browserContext, $purpose, $userId, $authVersion);
        // Compute the lock scope key for this actor and purpose.
        $lockScope = $this->hasher->hashLockScope($context['user_id'], $context['email'], $context['purpose']);

        // Execute the resend inside OtpLock to prevent races with concurrent verifies or resends.
        return OtpLock::run($lockScope, function (OtpLock $lock) use ($context, $challengeId): array {
            // Check if a previous stage-2 email_change dispatch failed and left a retry marker in Redis.
            $retryRecordId = $this->redisStore->getEmailChangeRetry($challengeId);
            // Fetch the matching otp_verifications row from MySQL (using retryRecordId if present).
            $record = $this->findCurrentRecord($context, retryRecordId: $retryRecordId);

            // If retrying a failed stage-2 dispatch or the stage-1 record is already verified, advance to new email.
            if ($retryRecordId !== null || $record->verified_at !== null) {
                // Issue the stage-2 OTP for the new email address.
                return $this->issueForNewEmailAddress($context, $challengeId, $lock);
            }

            // Reject resends if the current OTP record has already expired.
            if ($record->expires_at->lessThanOrEqualTo(now())) {
                // Throw generic 422 OtpException.
                throw new OtpException;
            }

            // Issue a fresh OTP and challenge, deleting the old challengeId on success.
            return $this->issueUnderLock($this->stripRecordIdForHash($context), $lock, previousChallengeId: $challengeId);
        });
    }

    /**
     * Verifies a submitted 6-digit OTP against the Redis challenge and MySQL record under OtpLock:
     * persists failed_attempts or verified_at before returning/throwing, advances email_change stage 'old' -> 'new',
     * deletes the consumed challenge, and returns the final verification outcome.
     *
     * @return array<string, mixed> Outcome array:
     *                              - {type: 'action_proof', data: {verification_token: string, expires_in: int}}
     *                              - {type: 'email_change_next', data: {challenge_id: string, expires_in: int, resend_after: int}}
     *                              - {type: 'registration_verified'|'login_verified', context: array<string, mixed>}.
     */
    public function verifyOtp(
        string $challengeId,
        string $otp,
        OtpPurpose $purpose,
        ?string $userId,
        ?int $authVersion,
        string $browserContext,
        string $ip,
    ): array {
        // Load and validate the challenge against browser, purpose, userId, and authVersion.
        $context = $this->challengeContext($challengeId, $browserContext, $purpose, $userId, $authVersion);
        // Charge the per-identity (and per-user) verification rate limiter before locking.
        $this->rateLimiter->verifyIdentity($this->buildIdentityKey($context), $userId);

        // If this is a guest password-recovery decoy challenge (user_id is null), handle decoy attempt counting.
        if ($purpose === OtpPurpose::PasswordRecovery && $userId === null) {
            // Compute the HMAC hash of the decoy email.
            $decoyHash = $this->hasher->hashDecoyEmail($context['email']);
            // Reject if a newer decoy challenge has superseded this one.
            if (! $this->redisStore->isLatestDecoyChallenge($decoyHash, $challengeId)) {
                // Throw generic 422 OtpException.
                throw new OtpException;
            }

            // Record the decoy attempt (throws 429 on the 5th attempt, matching real accounts).
            $this->rateLimiter->decoyAttempt($challengeId);
            // Always reject decoy verification attempts 1-4 with 422.
            throw new OtpException;
        }

        // Compute the lock scope key for this actor and purpose.
        $lockScope = $this->hasher->hashLockScope($context['user_id'], $context['email'], $context['purpose']);

        // Acquire OtpLock so concurrent verify requests cannot double-spend the OTP or bypass max_attempts.
        return OtpLock::run($lockScope, function (OtpLock $lock) use ($context, $challengeId, $otp, $ip, $browserContext): array {
            // Re-read the challenge from Redis because it may have been replaced while waiting for the lock.
            if ($this->challengeContext($challengeId, $browserContext) !== $context) {
                // Abort if the challenge changed or disappeared.
                throw new OtpException;
            }

            // Verify the OTP inside a DB transaction and commit failed_attempts before throwing on mismatch.
            $this->recordVerificationAttempt($context, $challengeId, $otp, $lock);
            // Confirm we still hold both Redis and MySQL locks after the verification transaction.
            $lock->assertOwned();

            // If stage 'old' of email_change just succeeded, issue the stage-'new' OTP to the new address.
            if (($context['target']['stage'] ?? null) === 'old' && $context['purpose'] === OtpPurpose::EmailChange->value) {
                // Verifying the old address also sends a new code, so both IP budgets apply.
                $this->rateLimiter->sendIp($ip);

                // Return the stage-2 challenge response (HTTP 202) instead of an action proof.
                return ['type' => 'email_change_next', 'data' => $this->issueForNewEmailAddress($context, $challengeId, $lock)];
            }

            // Delete the consumed challenge from Redis so it cannot be replayed.
            if (! $this->redisStore->deleteChallenge($challengeId)) {
                // Fail if the challenge key could not be deleted.
                throw new OtpException;
            }

            // Return the final verification result based on the OTP purpose.
            return match (OtpPurpose::from($context['purpose'])) {
                // Registration returns verified context directly to the registration caller.
                OtpPurpose::EmailVerification => ['type' => 'registration_verified', 'context' => $context],
                // Privileged login returns verified context directly to the login caller.
                OtpPurpose::LoginVerification => ['type' => 'login_verified', 'context' => $context],
                // All other purposes issue a single-use Action Proof token in Redis.
                default => ['type' => 'action_proof', 'data' => $this->generateActionProof($context)],
            };
        });
    }

    /**
     * Validates and atomically consumes a single-use Action Proof token under OtpLock:
     * checks purpose, userId, authVersion, browserContext, and server-derived target, re-validates the actor
     * and verified DB record, checks expiry, and deletes the Redis proof key once.
     *
     * @return array<string, mixed> Consumed proof context: {user_id, email, purpose, auth_version, browser_context, target, otp_record_id, expires_at}.
     */
    // Pass the current server-derived target. Consumers recheck it under their own write guard.
    public function consumeActionProof(
        string $token,
        OtpPurpose $purpose,
        string $userId,
        int $authVersion,
        string $browserContext,
        array $target,
    ): array {
        // Fetch the action proof payload from Redis.
        $proof = $this->redisStore->getActionProof($token);

        // Verify the proof exists and matches purpose, userId, authVersion, browserContext, and target.
        if (! is_array($proof)
            || ! isset($proof['otp_record_id'], $proof['expires_at'])
            || ($proof['purpose'] ?? null) !== $purpose->value
            || ($proof['user_id'] ?? null) !== $userId
            || ($proof['auth_version'] ?? null) !== $authVersion
            || ($proof['browser_context'] ?? null) !== $this->hasher->hashBrowserContext($browserContext)
            || ($proof['target'] ?? null) !== $target) {
            // Reject missing, expired, or mismatched action proofs.
            throw new OtpException;
        }

        // Compute the lock scope key from the proof's actor and purpose.
        $lockScope = $this->hasher->hashLockScope($proof['user_id'], $proof['email'], $proof['purpose']);

        // Acquire OtpLock so two concurrent consumers cannot both consume the same proof token.
        return OtpLock::run($lockScope, function (OtpLock $lock) use ($token, $proof): array {
            // Re-verify in MySQL that the actor is still active and matches auth_version, email, and role.
            OtpPolicy::assertActorIsStillValid($proof);

            // Confirm the linked otp_verifications row is the latest one and is marked verified_at.
            if ($this->findCurrentRecord($proof)->verified_at === null) {
                // Reject if a newer OTP issuance superseded this proof or it was never verified.
                throw new OtpException;
            }

            // Confirm we still hold both Redis and MySQL locks before deleting the proof.
            $lock->assertOwned();

            // Check expiry timestamp and delete the Redis key; DEL must succeed to authorize single-use consumption.
            if ($proof['expires_at'] <= now()->getTimestamp() || ! $this->redisStore->deleteActionProof($token)) {
                // Reject expired or already-consumed proofs.
                throw new OtpException;
            }

            // Return the consumed proof context to the calling business operation.
            return $proof;
        });
    }

    /**
     * Creates and persists a Redis-only decoy challenge for guest password recovery.
     *
     * @return array{challenge_id: string, expires_in: int, resend_after: int} Formatted decoy challenge metadata.
     */
    private function storeDecoyChallenge(string $email, string $browserHash): array
    {
        // Generate a random 64-hex challenge ID.
        $challengeId = $this->hasher->generateRandomToken();
        // Read the configured OTP TTL in seconds.
        $ttl = (int) config('otp.ttl');
        // Build a decoy context array with user_id=null and auth_version=null.
        $context = [
            // Null user_id marks this challenge as a decoy in verifyOtp().
            'user_id' => null,
            // Normalized target email.
            'email' => $email,
            // Purpose is always password_recovery for decoys.
            'purpose' => OtpPurpose::PasswordRecovery->value,
            // No auth_version for decoy challenges.
            'auth_version' => null,
            // Browser binding hash.
            'browser_context' => $browserHash,
            // Canonical recovery target.
            'target' => ['email' => $email],
        ];

        // Persist the decoy challenge and update the latest decoy marker in Redis.
        $this->redisStore->storeDecoyChallenge($challengeId, $context, $this->hasher->hashDecoyEmail($email), $ttl);

        // Return the standard challenge response array.
        return $this->formatIssuedChallenge($challengeId, $ttl);
    }

    /**
     * Core OTP issuance routine executed inside OtpLock: checks mail transport and send rate limits,
     * generates OTP + challengeId + HMAC hash, commits the MySQL record, publishes to Redis, queues email,
     * and compensates on Redis/queue failure.
     *
     * @return array{challenge_id: string, expires_in: int, resend_after: int} Formatted challenge metadata.
     */
    private function issueUnderLock(
        array $context,
        OtpLock $lock,
        ?string $previousChallengeId = null,
        bool $guestRecovery = false,
    ): array {
        // Compute remaining TTL (capped by login_deadline for LoginVerification resends).
        $ttl = $this->calculateRemainingTtl($context);

        // Ensure the mail transport is safe before reserving rate-limit quotas or writing to DB.
        self::assertMailTransport();
        // Atomically reserve all five send-side rate-limit quotas.
        $this->rateLimiter->send(
            $this->buildIdentityKey($context),
            $context['purpose'],
            $context['target']['stage'] ?? '',
            $context['user_id'],
        );

        // Generate a random 6-digit OTP code.
        $otp = $this->hasher->generateNumericOtp();
        // Generate a random 64-hex challenge ID.
        $challengeId = $this->hasher->generateRandomToken();
        // Compute the HMAC-SHA256 hash of the OTP bound to challengeId and context.
        $codeHash = $this->hasher->hashOtpCode($challengeId, $context, $otp);

        // Confirm lock ownership before starting the database transaction.
        $lock->assertOwned();
        // Expire any previous unverified OTPs and insert the new otp_verifications row.
        $recordId = $this->replaceOtpRecord($context, $codeHash, $ttl, $lock);

        // Only publish the challenge and queue its email after the SQL transaction commits.
        try {
            // Confirm lock ownership before writing the challenge to Redis.
            $lock->assertOwned();
            // Store the challenge payload (plus the new otp_record_id) in Redis.
            $this->redisStore->storeChallenge($challengeId, $context + ['otp_record_id' => $recordId], $ttl);

            // Dispatch the encrypted OTP email job to the 'high' queue.
            if (! $this->queueOtpEmail($recordId, $context, $otp, $guestRecovery)) {
                // For guest PasswordRecovery, compensate and return a decoy so queue outages do not reveal registered emails.
                $this->compensateFailedIssuance($recordId, $challengeId, $previousChallengeId, $context);
                // Confirm lock ownership before storing the fallback decoy challenge.
                $lock->assertOwned();
                // Log the delivery failure without exposing the email address.
                Log::error('OTP recovery delivery unavailable');

                // Return a decoy challenge matching normal recovery responses.
                return $this->storeDecoyChallenge($context['email'], $context['browser_context']);
            }

            // Confirm lock ownership after queueing the email.
            $lock->assertOwned();
        } catch (Throwable $error) {
            // Roll back/expire the DB row and clean up Redis if publishing or queueing threw an exception.
            $this->compensateFailedIssuance($recordId, $challengeId, $previousChallengeId, $context);
            // Rethrow the original exception.
            throw $error;
        }

        // On resend or stage-2 advancement, delete the superseded previous challenge from Redis.
        if ($previousChallengeId !== null) {
            // Remove the old challenge key.
            $this->redisStore->deleteChallenge($previousChallengeId);
        }

        // Return the formatted challenge metadata to the caller.
        return $this->formatIssuedChallenge($challengeId, $ttl);
    }

    /**
     * Computes the remaining challenge lifetime in seconds, capping LoginVerification resends
     * at the original login_deadline so resending cannot extend the 5-minute login window.
     *
     * @return int Remaining TTL in seconds (positive integer); throws OtpException if expired.
     */
    private function calculateRemainingTtl(array $context): int
    {
        // Start with the configured default OTP TTL (300 seconds).
        $ttl = config('otp.ttl');

        // For LoginVerification, cap TTL by the remaining seconds until the original login_deadline.
        if (isset($context['login_deadline']) && is_int($ttl)) {
            // Take the smaller of default TTL and remaining login window.
            $ttl = min($ttl, $context['login_deadline'] - now()->getTimestamp());
        }

        // Reject if TTL is invalid or the login deadline has already passed.
        if (! is_int($ttl) || $ttl <= 0) {
            // Throw generic 422 OtpException.
            throw new OtpException;
        }

        // Return the positive remaining TTL in seconds.
        return $ttl;
    }

    /**
     * Inside a 3-retry DB transaction: verifies DB lock ownership, re-validates the actor with FOR UPDATE,
     * checks MySQL hourly/cooldown limits, expires any prior unverified OTPs, and inserts the new otp_verifications row.
     *
     * @return string Canonical decimal string ID of the newly inserted otp_verifications row.
     */
    private function replaceOtpRecord(array $context, string $codeHash, int $ttl, OtpLock $lock): string
    {
        // Run inside a DB transaction that automatically retries up to 3 times on MySQL deadlocks.
        return DB::transaction(function () use ($context, $codeHash, $ttl, $lock): string {
            // Confirm our MySQL connection still owns the advisory lock at transaction start.
            $lock->assertDatabaseLockOwnership();
            // Lock and re-verify the user row in MySQL (or validate null actor for EmailVerification).
            OtpPolicy::assertActorIsStillValid($context, lockForUpdate: true);
            // Enforce MySQL hourly limit and resend cooldown inside the transaction.
            $this->validateDatabaseLimits($context);

            // Invalidate any prior active, unverified OTP rows for this actor and purpose.
            $this->queryMatchingRecords($context)
                ->where('expires_at', '>', now())
                ->whereNull('verified_at')
                ->update(['expires_at' => now()]);

            // Capture current timestamp once for consistent expires_at, created_at, and updated_at.
            $now = now();
            // Insert using query()->insert() to avoid signed integer casting of insertGetId() on unsigned BIGINT.
            $inserted = OtpVerification::query()->insert([
                // Actor user ID (nullable for EmailVerification).
                'user_id' => $context['user_id'],
                // Normalized recipient email.
                'email' => $context['email'],
                // HMAC-SHA256 hash of the 6-digit OTP.
                'code_hash' => $codeHash,
                // Purpose string value.
                'purpose' => $context['purpose'],
                // Expiration timestamp calculated from $ttl.
                'expires_at' => $now->copy()->addSeconds($ttl),
                // Creation timestamp.
                'created_at' => $now,
                // Update timestamp.
                'updated_at' => $now,
            ]);

            // Fail loudly if the insert did not succeed.
            if (! $inserted) {
                // Throw RuntimeException to roll back the transaction.
                throw new RuntimeException('Failed to issue OTP');
            }

            // Read the auto-increment ID as a canonical decimal string.
            $recordId = DecimalId::serialize(DB::connection()->getPdo()->lastInsertId());
            // Confirm our MySQL connection still owns the advisory lock before committing.
            $lock->assertDatabaseLockOwnership();

            // Return the new record's decimal ID string.
            return $recordId;
        }, 3);
    }

    /**
     * Dispatches the encrypted SendOtpEmailJob after DB commit; for guest PasswordRecovery only,
     * catches dispatch failures and returns false so issueUnderLock() can fall back to a decoy challenge.
     *
     * @return bool True if queued successfully; false only for suppressed guest recovery dispatch failures.
     */
    private function queueOtpEmail(string $recordId, array $context, string $otp, bool $guestRecovery): bool
    {
        try {
            // Queue the encrypted email job so it only runs after the DB transaction has committed.
            SendOtpEmailJob::dispatch(
                $recordId,
                $context['email'],
                $otp,
                OtpPurpose::from($context['purpose']),
            )->afterCommit();

            // Return true to indicate the email job was queued.
            return true;
        } catch (Throwable $error) {
            // For guest password recovery, suppress the exception and return false to trigger decoy fallback.
            if ($guestRecovery && $context['purpose'] === OtpPurpose::PasswordRecovery->value) {
                // Signal caller to switch to a decoy challenge.
                return false;
            }

            // For all other flows, rethrow so compensation runs and 503 is returned.
            throw $error;
        }
    }

    /**
     * Compensates when Redis storage or email queueing fails after MySQL commit:
     * expires the newly created DB record, removes the Redis challenge, and stores an email_change retry marker if applicable.
     */
    private function compensateFailedIssuance(
        string $recordId,
        string $challengeId,
        ?string $previousChallengeId,
        array $context,
    ): void {
        try {
            // Immediately expire the newly committed DB record so it can never be verified.
            OtpVerification::query()
                ->where('id', $recordId)
                ->whereNull('verified_at')
                ->update(['expires_at' => now()]);
        } catch (Throwable) {
            // Log compensation failure without throwing, so Redis cleanup still executes.
            Log::error('Failed to invalidate OTP during compensation');
        }

        try {
            // Delete the newly created Redis challenge if it was written.
            $this->redisStore->deleteChallenge($challengeId);
            // If stage 2 of email_change failed, save a retry marker linked to the old-email challengeId.
            if ($previousChallengeId !== null && ($context['target']['stage'] ?? null) === 'new') {
                // Store the failed stage-2 recordId so resendOtp() can retry after cooldown.
                $this->redisStore->storeEmailChangeRetry($previousChallengeId, $recordId, (int) config('otp.ttl'));
            }
        } catch (Throwable) {
            // Log Redis cleanup failure without masking the original error.
            Log::error('Failed to reconcile OTP challenge');
        }
    }

    /**
     * Advances a verified stage-'old' email_change flow to stage 'new' and issues a fresh OTP
     * to the student's new email address, superseding the old challenge.
     *
     * @return array{challenge_id: string, expires_in: int, resend_after: int} New challenge metadata for the new email address.
     */
    private function issueForNewEmailAddress(array $context, string $challengeId, OtpLock $lock): array
    {
        // Guard that this helper is only called from a stage-'old' email_change context.
        if ($context['purpose'] !== OtpPurpose::EmailChange->value || ($context['target']['stage'] ?? null) !== 'old') {
            // Throw generic 422 OtpException.
            throw new OtpException;
        }

        // Load the stage-'old' otp_verifications record from MySQL.
        $oldRecord = $this->queryMatchingRecords($context)->where('id', $context['otp_record_id'])->first();
        // Ensure the old-address OTP was verified and has not expired.
        if (! $oldRecord || $oldRecord->verified_at === null || $oldRecord->expires_at->lessThanOrEqualTo(now())) {
            // Reject if stage 1 was not completed or already expired.
            throw new OtpException;
        }

        // Transition the context stage from 'old' to 'new'.
        $context['target']['stage'] = 'new';
        // Switch the delivery email in the context to the student's new email address.
        $context['email'] = $context['target']['new_email'];

        // Strip the old otp_record_id and issue the stage-'new' OTP under the same held lock.
        return $this->issueUnderLock($this->stripRecordIdForHash($context), $lock, previousChallengeId: $challengeId);
    }

    /**
     * Executes OTP verification inside a 3-retry DB transaction and commits failed_attempts increments
     * BEFORE throwing OtpException(422/429) so failed attempts are never rolled back.
     *
     * @return void Returns normally on valid OTP; throws OtpException(422|429) on invalid/expired/locked-out OTP.
     */
    private function recordVerificationAttempt(array $context, string $challengeId, string $otp, OtpLock $lock): void
    {
        // Run verification in a DB transaction (up to 3 deadlock retries) and return an optional failure HTTP status.
        $failureStatus = DB::transaction(function () use ($context, $otp, $challengeId, $lock): ?int {
            // Confirm our MySQL connection still owns the advisory lock.
            $lock->assertDatabaseLockOwnership();
            // Lock and re-validate the actor in MySQL.
            OtpPolicy::assertActorIsStillValid($context, lockForUpdate: true);
            // Lock and fetch the latest matching otp_verifications row.
            $record = $this->findCurrentRecord($context, lockForUpdate: true);
            // Compare the OTP hash and persist either verified_at or failed_attempts + 1.
            $status = $this->verifyRecordAndPersistOutcome($record, $otp, $challengeId, $context);
            // Confirm advisory lock ownership before committing.
            $lock->assertDatabaseLockOwnership();

            // Return null on success, or 422/429 on failure so the DB commit completes first.
            return $status;
        }, 3);

        // Throw only after the failed-attempt update has committed to MySQL.
        if ($failureStatus !== null) {
            // Throw OtpException with 422 (mismatch) or 429 (max attempts reached).
            throw new OtpException($failureStatus);
        }
    }

    /**
     * Checks record expiry, login_deadline, and max_attempts, compares the HMAC hash via hash_equals(),
     * and updates either verified_at or failed_attempts in otp_verifications.
     *
     * @return int|null Null if the OTP matched and was verified; 422 on mismatch below limit; 429 on reaching max_attempts.
     */
    private function verifyRecordAndPersistOutcome(
        OtpVerification $record,
        string $otp,
        string $challengeId,
        array $context,
    ): ?int {
        // Reject if already verified, past expires_at, or past LoginVerification login_deadline.
        if ($record->verified_at !== null
            || $record->expires_at->lessThanOrEqualTo(now())
            || (isset($context['login_deadline']) && now()->getTimestamp() >= $context['login_deadline'])) {
            // Throw generic 422 OtpException.
            throw new OtpException;
        }

        // Read the maximum allowed failed attempts per OTP record (5).
        $maxAttempts = config('otp.max_attempts');
        // Reject with 429 immediately if the record has already reached max_attempts.
        if ($record->failed_attempts >= $maxAttempts) {
            // Throw 429 Rate Limited.
            throw new OtpException(429);
        }

        // Save the record ID for the SQL UPDATE query.
        $recordId = $context['otp_record_id'];
        // Compute the expected HMAC-SHA256 hash for the submitted OTP using the context without otp_record_id.
        $expectedHash = $this->hasher->hashOtpCode($challengeId, $this->stripRecordIdForHash($context), $otp);
        // Perform constant-time hash comparison to prevent timing side-channel attacks.
        $isCodeValid = hash_equals($record->code_hash, $expectedHash);

        // Choose which column to update: mark verified_at on match, or increment failed_attempts on mismatch.
        $columnsToUpdate = $isCodeValid
            ? ['verified_at' => now()]
            : ['failed_attempts' => $record->failed_attempts + 1];

        // Execute the single-row update and ensure exactly 1 row was affected.
        if (OtpVerification::query()->where('id', $recordId)->update($columnsToUpdate) !== 1) {
            // Fail loudly if the row could not be updated.
            throw new RuntimeException('OTP update failed');
        }

        // Return null to signal verification success.
        if ($isCodeValid) {
            // Verification succeeded.
            return null;
        }

        // Return 429 if this failure reached max_attempts, otherwise return 422.
        return ($record->failed_attempts + 1) >= $maxAttempts ? 429 : 422;
    }

    /**
     * Generates a single-use verification_token, strips the temporary email_change 'stage' key,
     * and stores the Action Proof payload in Redis with expires_at.
     *
     * @return array{verification_token: string, expires_in: int} Token and lifetime in seconds returned to the caller.
     */
    private function generateActionProof(array $context): array
    {
        // Read the configured action proof lifetime in seconds (300).
        $ttl = config('otp.action_proof_ttl');
        // Ensure action_proof_ttl is a valid positive integer.
        if (! is_int($ttl) || $ttl <= 0) {
            // Throw LogicException on misconfigured TTL.
            throw new LogicException('Invalid proof lifetime');
        }

        // For email_change, ensure stage 'new' was completed and strip the temporary 'stage' key from target.
        if ($context['purpose'] === OtpPurpose::EmailChange->value) {
            // Reject if someone tries to generate an email_change proof without completing stage 'new'.
            if (($context['target']['stage'] ?? null) !== 'new') {
                // Throw generic 422 OtpException.
                throw new OtpException;
            }
            // Remove 'stage' so consumers match clean ['old_email' => ..., 'new_email' => ...].
            unset($context['target']['stage']);
        }

        // Generate a cryptographically random 64-hex verification token.
        $token = $this->hasher->generateRandomToken();
        // Record the absolute Unix expiration timestamp inside the proof payload.
        $context['expires_at'] = now()->getTimestamp() + $ttl;

        // Store the single-use proof payload in Redis under the hashed token key.
        $this->redisStore->storeActionProof($token, $context, $ttl);

        // Return the verification_token and its lifetime in seconds.
        return ['verification_token' => $token, 'expires_in' => $ttl];
    }

    /**
     * Builds the base write-PDO Eloquent query scoped to (purpose, user_id) and email when user_id is null.
     *
     * @return Builder<OtpVerification> Scoped query builder on otp_verifications.
     */
    private function queryMatchingRecords(array $context): Builder
    {
        // Start a write-PDO query filtered by purpose and user_id.
        $query = OtpVerification::query()
            ->useWritePdo()
            ->where('purpose', $context['purpose'])
            ->where('user_id', $context['user_id']);

        // When user_id is null (pre-registration EmailVerification), also scope by email address.
        if ($context['user_id'] === null) {
            // Filter by the normalized email address.
            $query->where('email', $context['email']);
        }

        // Return the scoped Eloquent query builder.
        return $query;
    }

    /**
     * Fetches the latest matching otp_verifications row (optionally with FOR UPDATE) and verifies
     * its ID and email match the active challenge or retry marker.
     *
     * @return OtpVerification The matching otp_verifications Eloquent model instance.
     */
    private function findCurrentRecord(array $context, bool $lockForUpdate = false, ?string $retryRecordId = null): OtpVerification
    {
        // Query matching records ordered newest-first by primary key.
        $query = $this->queryMatchingRecords($context)->orderByDesc('id');
        // Acquire a row-level FOR UPDATE lock when verifying inside a transaction.
        if ($lockForUpdate) {
            // Lock the selected row until the transaction commits.
            $query->lockForUpdate();
        }

        // Fetch the most recent matching otp_verifications row.
        $record = $query->first();
        // Determine the expected record ID (either the stage-2 retry ID or the challenge's otp_record_id).
        $expectedRecordId = $retryRecordId ?? $context['otp_record_id'];

        // Verify the record exists, is the expected latest ID, and matches the context email (unless retrying).
        if (! $record
            || (string) $record->getRawOriginal('id') !== $expectedRecordId
            || ($retryRecordId === null && $record->email !== $context['email'])) {
            // Reject if a newer issuance superseded this challenge or the record is missing.
            throw new OtpException;
        }

        // Return the validated OtpVerification model.
        return $record;
    }

    /**
     * Enforces MySQL-backed hourly_limit (5/hour across purpose) and resend_cooldown (60s per email)
     * inside the issuance transaction.
     *
     * @return void Throws OtpException(429) if either database quota is exceeded.
     */
    private function validateDatabaseLimits(array $context): void
    {
        // Query all records for this actor and purpose created within the last hour.
        $recentRecords = $this->queryMatchingRecords($context)->where('created_at', '>', now()->subHour());
        // Reject with 429 if the hourly issuance limit (5) has been reached.
        if ($recentRecords->count() >= config('otp.hourly_limit')) {
            // Throw 429 Rate Limited.
            throw new OtpException(429);
        }

        // Check if an OTP was already sent to this exact email within the resend cooldown window (60s).
        $sentWithinCooldown = $recentRecords
            ->where('email', $context['email'])
            ->where('created_at', '>', now()->subSeconds(config('otp.resend_cooldown')))
            ->exists();

        // Reject with 429 if still inside the cooldown period.
        if ($sentWithinCooldown) {
            // Throw 429 Rate Limited.
            throw new OtpException(429);
        }
    }

    /**
     * Resolves the rate-limiter identity bucket key: 'email:{email}' for guests and PasswordRecovery,
     * or 'user:{userId}' for authenticated non-recovery purposes.
     *
     * @return string Rate-limiter identity key string.
     */
    private function buildIdentityKey(array $context): string
    {
        // Use email-based identity for guests and password recovery so guest/user recovery share one bucket.
        if ($context['user_id'] === null || $context['purpose'] === OtpPurpose::PasswordRecovery->value) {
            // Return 'email:{normalized_email}'.
            return 'email:'.$context['email'];
        }

        // Use user-ID-based identity for all authenticated non-recovery purposes.
        return 'user:'.$context['user_id'];
    }

    /**
     * Removes 'otp_record_id' from a copy of $context so HMAC code hashes match the pre-insert context.
     *
     * @return array<string, mixed> Context array without 'otp_record_id'.
     */
    private function stripRecordIdForHash(array $context): array
    {
        // Remove otp_record_id because the code hash was computed before the DB row was inserted.
        unset($context['otp_record_id']);

        // Return the clean context array.
        return $context;
    }

    /**
     * Formats the standard challenge response array returned to callers and OtpController::send().
     *
     * @return array{challenge_id: string, expires_in: int, resend_after: int} Standardized challenge metadata.
     */
    private function formatIssuedChallenge(string $challengeId, int $ttl): array
    {
        // Return the challenge ID, remaining lifetime in seconds, and resend cooldown in seconds.
        return [
            // 64-hex challenge ID.
            'challenge_id' => $challengeId,
            // Remaining challenge lifetime in seconds.
            'expires_in' => $ttl,
            // Configured resend cooldown in seconds (60).
            'resend_after' => config('otp.resend_cooldown'),
        ];
    }
}
