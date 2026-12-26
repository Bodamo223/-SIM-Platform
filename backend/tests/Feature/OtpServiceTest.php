<?php

namespace Tests\Feature;

use App\Modules\IdentityAccess\Enums\OtpPurpose;
use App\Modules\IdentityAccess\Enums\UserRole;
use App\Modules\IdentityAccess\jobs\SendOtpEmailJob;
use App\Modules\IdentityAccess\Mail\OtpMail;
use App\Modules\IdentityAccess\Models\OtpVerification;
use App\Modules\IdentityAccess\Services\SemesterOtpTarget;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use RedisException;
use RuntimeException;

class OtpServiceTest extends OtpTestCase
{
    public function test_second_email_dispatch_can_retry_only_after_cooldown_and_old_address_verification(): void
    {
        $new = fake()->unique()->safeEmail();
        $purpose = OtpPurpose::EmailChange;
        $challenge = $this->issue($purpose, ['new_email' => $new])['challenge_id'];
        $code = $this->deliveredCode();
        $dispatcher = Bus::getFacadeRoot();
        $failure = new RuntimeException('Queue unavailable');
        Bus::shouldReceive('dispatch')->once()->with(\Mockery::type(SendOtpEmailJob::class))->andThrow($failure);
        try {
            $this->verify($challenge, $code, $purpose);
            $this->fail('Failed mail dispatch returned a usable challenge.');
        } catch (RuntimeException $exception) {
            $this->assertSame($failure, $exception);
        } finally {
            Bus::swap($dispatcher);
        }

        $retry = fn () => $this->service->resendOtp(
            $challenge, $purpose, (string) $this->user->id, $this->user->auth_version, $this->browser,
        );
        $this->assertDenied($retry, 429);
        $this->travel(61)->seconds();
        $next = $retry();
        $this->assertDenied($retry);
        $proof = $this->verify($next['challenge_id'], $this->deliveredCode($new), $purpose);
        $this->assertSame('action_proof', $proof['type']);
    }

    public function test_privileged_login_resend_preserves_the_original_five_minute_deadline(): void
    {
        $this->freezeTime();
        $this->assumeRole(UserRole::Admin);
        $purpose = OtpPurpose::LoginVerification;
        $challenge = $this->issue($purpose, ['email' => $this->user->email])['challenge_id'];
        $this->travel(120)->seconds();
        $next = $this->service->resendOtp(
            $challenge, $purpose, (string) $this->user->id, $this->user->auth_version, $this->browser,
        );
        $this->assertSame(180, $next['expires_in']);
        $code = $this->deliveredCode();
        $this->travel(180)->seconds();
        $this->assertDenied(fn () => $this->verify($next['challenge_id'], $code, $purpose));
    }

    public function test_proof_consumption_cannot_authorize_during_a_redis_outage(): void
    {
        $token = $this->proof();
        $store = \Mockery::mock();
        $store->shouldReceive('get')->once()->andThrow(new RedisException('Store unavailable'));
        Cache::shouldReceive('store')->with('redis')->once()->andReturn($store);
        $this->expectException(RedisException::class);
        $this->consume($token);
    }

    public function test_job_renders_leading_zeroes_and_checks_transport_again_before_delivery(): void
    {
        $this->issue();
        $row = OtpVerification::where('user_id', $this->user->id)->sole();
        $job = new SendOtpEmailJob($row->id, $row->email, '001234', $row->purpose);
        $job->handle();
        Mail::sent(OtpMail::class)->sole()->assertSeeInHtml('001234');

        Mail::fake();
        config(['mail.default' => 'log']);
        try {
            $job->handle();
            $this->fail('Unsafe delivery transport accepted.');
        } catch (RuntimeException $exception) {
            $this->assertSame('OTP delivery unavailable', $exception->getMessage());
        }
        Mail::assertNothingSent();
    }

    public function test_provider_limit_applies_to_different_accounts(): void
    {
        config(['otp.provider_hourly_limit' => 1]);
        $this->issue();
        $this->assertDenied(fn () => $this->issue(OtpPurpose::EmailVerification, ['email' => 'another@example.test']), 429);
        Queue::assertPushed(SendOtpEmailJob::class, 1);
    }

    public function test_account_quota_applies_across_purposes(): void
    {
        config(['otp.identity_hourly_limit' => 1]);
        $this->issue();
        $this->assertDenied(fn () => $this->issue(OtpPurpose::PasswordRecovery, ['email' => $this->user->email]), 429);
        Queue::assertPushed(SendOtpEmailJob::class, 1);
    }

    public function test_mail_is_queued_and_a_substituted_code_hash_is_rejected(): void
    {
        $challenge = $this->issue();
        $this->assertSame(300, $challenge['expires_in']);
        $this->assertSame(60, $challenge['resend_after']);
        $this->assertArrayNotHasKey('otp', $challenge);
        Queue::assertPushed(SendOtpEmailJob::class, 1);
        Mail::assertNothingSent();
        $code = $this->deliveredCode();
        $record = OtpVerification::where('user_id', $this->user->id)->sole();
        $this->assertMatchesRegularExpression('/^[a-f0-9]{64}$/D', $record->code_hash);
        $this->assertNotSame(hash('sha256', $code), $record->code_hash);
        $record->update(['code_hash' => hash('sha256', $code)]);
        $this->assertDenied(fn () => $this->verify($challenge['challenge_id'], $code));
    }

    public function test_registration_and_privileged_login_do_not_issue_action_proofs(): void
    {
        $email = fake()->unique()->safeEmail();
        $purpose = OtpPurpose::EmailVerification;
        $registration = $this->service->issueOtp(null, $email, $purpose, null, $this->browser, ['email' => $email]);
        $result = $this->verify($registration['challenge_id'], $this->deliveredCode($email), $purpose);
        $this->assertSame('registration_verified', $result['type']);
        $this->assertArrayNotHasKey('verification_token', $result);

        $this->assumeRole(UserRole::Admin);
        $purpose = OtpPurpose::LoginVerification;
        $login = $this->issue($purpose, ['email' => $this->user->email]);
        $result = $this->verify($login['challenge_id'], $this->deliveredCode(), $purpose);
        $this->assertSame('login_verified', $result['type']);
        $this->assertArrayNotHasKey('verification_token', $result);
    }

    public function test_recovery_proof_is_single_use(): void
    {
        $purpose = OtpPurpose::PasswordRecovery;
        $target = ['email' => $this->user->email];
        $token = $this->proof($purpose, $target);
        $this->assertNotEmpty($this->consume($token, $purpose, $target));
        $this->assertDenied(fn () => $this->consume($token, $purpose, $target));
    }

    public function test_email_change_requires_both_addresses_in_order(): void
    {
        $new = fake()->unique()->safeEmail();
        $purpose = OtpPurpose::EmailChange;
        $first = $this->issue($purpose, ['new_email' => $new]);
        $next = $this->verify($first['challenge_id'], $this->deliveredCode(), $purpose);
        $this->assertSame('email_change_next', $next['type']);
        $this->assertArrayNotHasKey('verification_token', $next['data']);
        $this->assertNotSame($first['challenge_id'], $next['data']['challenge_id']);
        $result = $this->verify($next['data']['challenge_id'], $this->deliveredCode($new), $purpose);
        $target = ['old_email' => $this->user->email, 'new_email' => $new];
        $this->assertNotEmpty($this->consume($result['data']['verification_token'], $purpose, $target));
    }

    public function test_start_proof_binds_both_number_and_previous_row_even_when_number_cycles(): void
    {
        $this->assumeRole(UserRole::Owner);
        $purpose = OtpPurpose::SensitiveOperation;
        $target = SemesterOtpTarget::start(null, null, false);
        $token = $this->proof($purpose, $target);
        $this->assertDenied(fn () => $this->consume($token, $purpose, array_replace($target, ['number' => 2])));
        $this->assertDenied(fn () => $this->consume($token, $purpose, SemesterOtpTarget::start('8', 2, false)));
        $this->assertNotEmpty($this->consume($token, $purpose, $target));
    }

    public function test_wrong_actor_epoch_browser_target_and_token_cannot_consume_proof(): void
    {
        $token = $this->proof();
        $userId = (string) $this->user->id;
        $version = $this->user->auth_version;
        $purpose = OtpPurpose::PhoneNumberChange;
        $this->assertDenied(fn () => $this->consume(bin2hex(random_bytes(32))));
        $this->assertDenied(fn () => $this->consume($token, $purpose, ['new_phone_number' => '01112345678']));
        $this->assertDenied(fn () => $this->service->consumeActionProof($token, $purpose, $userId, $version, bin2hex(random_bytes(32)), self::PHONE));
        $this->assertDenied(fn () => $this->service->consumeActionProof($token, $purpose, $userId, $version + 1, $this->browser, self::PHONE));
        $this->assertDenied(fn () => $this->service->consumeActionProof($token, $purpose, '18446744073709551615', $version, $this->browser, self::PHONE));
        $this->assertNotEmpty($this->consume($token));
    }

    public function test_expired_challenge_and_proof_cannot_be_used(): void
    {
        $first = $this->issue();
        $code = $this->deliveredCode();
        $this->travel(300)->seconds();
        $this->assertDenied(fn () => $this->verify($first['challenge_id'], $code));

        $token = $this->proof();
        $this->travel(300)->seconds();
        $this->assertDenied(fn () => $this->consume($token));
    }

    public function test_resend_invalidates_the_previous_code_and_delayed_mail(): void
    {
        $challenge = $this->issue()['challenge_id'];
        $code = $this->deliveredCode();
        $resend = fn () => $this->service->resendOtp(
            $challenge, OtpPurpose::PhoneNumberChange, (string) $this->user->id,
            $this->user->auth_version, $this->browser,
        );
        $this->assertDenied($resend, 429);
        $this->travel(61)->seconds();
        $replacement = $resend();
        $this->assertNotSame($challenge, $replacement['challenge_id']);
        $this->assertDenied(fn () => $this->verify($challenge, $code));
        Mail::fake();
        Queue::pushed(SendOtpEmailJob::class)->first()->handle();
        Mail::assertNothingSent();
        $this->assertSame('action_proof', $this->verify($replacement['challenge_id'], $this->deliveredCode())['type']);
    }

    public function test_new_issuance_supersedes_the_previous_proof(): void
    {
        $token = $this->proof();
        $this->travel(61)->seconds();
        $this->issue();
        $this->assertDenied(fn () => $this->consume($token));
    }

    public function test_five_failures_persist_and_identity_limit_survives_challenge_rotation(): void
    {
        for ($round = 1; $round <= 2; $round++) {
            $challenge = $this->issue()['challenge_id'];
            $code = $this->deliveredCode();
            $wrong = $code === '000000' ? '000001' : '000000';
            $row = OtpVerification::where('user_id', $this->user->id)->latest('id')->firstOrFail();
            for ($attempt = 1; $attempt <= 5; $attempt++) {
                $this->assertDenied(fn () => $this->verify($challenge, $wrong), $attempt === 5 ? 429 : 422);
                $this->assertSame($attempt, $row->refresh()->failed_attempts);
                $this->assertNull($row->verified_at);
            }
            $this->travel(61)->seconds();
        }

        $fresh = $this->issue()['challenge_id'];
        $this->assertDenied(fn () => $this->verify($fresh, $this->deliveredCode()), 429);
    }

    public function test_hourly_limit_is_enforced_even_after_cooldown(): void
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->issue();
            $this->travel(61)->seconds();
        }
        $this->assertDenied(fn () => $this->issue(), 429);
        Queue::assertPushed(SendOtpEmailJob::class, 5);
    }
}
