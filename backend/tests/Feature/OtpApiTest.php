<?php

namespace Tests\Feature;

use App\Modules\IdentityAccess\Enums\AccountStatus;
use App\Modules\IdentityAccess\Enums\UserRole;
use App\Modules\IdentityAccess\jobs\SendOtpEmailJob;
use App\Modules\IdentityAccess\Models\OtpVerification;
use App\Modules\IdentityAccess\Models\User;
use App\Modules\IdentityAccess\Services\SemesterOtpTarget;
use Illuminate\Redis\RedisManager;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Queue;
use RuntimeException;

class OtpApiTest extends OtpTestCase
{
    private const SEND = '/api/v1/auth/otp/send';

    private const VERIFY = '/api/v1/auth/otp/verify';

    private const START = ['purpose' => 'sensitive_operation', 'action' => 'semester_start'];

    private function signIn(): void
    {
        $this->actingAs($this->user, 'web')
            ->withHeader('Origin', 'http://localhost')
            ->withSession(['auth_version' => $this->user->auth_version])
            ->withCredentials()
            ->withCookie(config('session.cookie'), session()->getId());
    }

    public function test_phone_verification_returns_only_a_short_lived_proof_and_rejects_replay(): void
    {
        $this->signIn();
        $purpose = ['purpose' => 'phone_number_change'];
        $response = $this->postJson(self::SEND, $purpose + self::PHONE)->assertAccepted();
        $response->assertExactJsonStructure(['message', 'challenge_id', 'expires_in', 'resend_after'])
            ->assertJsonPath('expires_in', 300)->assertJsonPath('resend_after', 60);
        $input = $purpose + ['challenge_id' => $response->json('challenge_id'), 'otp' => $this->deliveredCode()];
        $proof = $this->postJson(self::VERIFY, $input)->assertOk()
            ->assertExactJsonStructure(['data' => ['verification_token', 'expires_in']])
            ->assertJsonPath('data.expires_in', 300);
        $this->assertTrue($response->headers->hasCacheControlDirective('no-store'));
        $this->assertTrue($proof->headers->hasCacheControlDirective('no-store'));
        $this->postJson(self::VERIFY, $input)->assertUnprocessable()->assertJsonPath('code', 'OTP_INVALID_OR_EXPIRED');
    }

    public function test_rejects_injected_targets_and_non_owner_starts(): void
    {
        $this->signIn();
        $this->postJson(self::SEND, self::START)->assertForbidden();
        $this->postJson(self::SEND, self::START + ['target_id' => '1'])->assertUnprocessable();
        $this->postJson(self::SEND, self::START + ['number' => 1])->assertUnprocessable();
        $this->postJson(self::VERIFY, ['purpose' => 'sensitive_operation', 'challenge_id' => 'bad', 'otp' => 123456])
            ->assertUnprocessable();
        Queue::assertNothingPushed();
    }

    public function test_a_missing_semester_source_is_not_an_empty_history(): void
    {
        $this->assumeRole(UserRole::Owner);
        $this->signIn();
        $this->postJson(self::SEND, self::START)->assertServiceUnavailable();
        Queue::assertNothingPushed();
    }

    public function test_owner_cannot_verify_after_the_last_saved_semester_changes(): void
    {
        $source = new class extends SemesterOtpTarget
        {
            public string $id = '7';

            public function latest(): array
            {
                return ['id' => $this->id, 'number' => 2, 'has_active' => false];
            }
        };
        $this->app->instance(SemesterOtpTarget::class, $source);
        $this->assumeRole(UserRole::Owner);
        $this->signIn();
        $response = $this->postJson(self::SEND, self::START)->assertAccepted();
        $source->id = '9';
        $this->postJson(self::VERIFY, [
            'purpose' => 'sensitive_operation',
            'challenge_id' => $response->json('challenge_id'),
            'otp' => $this->deliveredCode(),
        ])->assertUnprocessable()->assertJsonPath('code', 'OTP_INVALID_OR_EXPIRED');
    }

    public function test_guest_recovery_does_not_disclose_whether_account_exists(): void
    {
        $blocked = User::factory()->create(['account_status' => AccountStatus::Banned]);
        $this->withHeader('Origin', 'http://localhost')->withSession([])->withCredentials()
            ->withCookie(config('session.cookie'), session()->getId());
        foreach (['missing@example.test', $blocked->email, $this->user->email] as $email) {
            $response = $this->postJson(self::SEND, ['purpose' => 'password_recovery', 'email' => $email])
                ->assertAccepted()->assertExactJsonStructure(['message', 'challenge_id', 'expires_in', 'resend_after'])
                ->assertJsonPath('expires_in', 300)->assertJsonPath('resend_after', 60);
            $wrong = $email === $this->user->email && $this->deliveredCode() === '000000' ? '000001' : '000000';
            for ($attempt = 1; $attempt <= 6; $attempt++) {
                $this->postJson(self::VERIFY, [
                    'purpose' => 'password_recovery',
                    'challenge_id' => $response->json('challenge_id'),
                    'otp' => $wrong,
                ])->assertStatus($attempt >= 5 ? 429 : 422);
            }
        }
        Queue::assertCount(1);
    }

    public function test_failed_recovery_dispatch_expires_the_record_and_keeps_guest_response_generic(): void
    {
        Bus::shouldReceive('dispatch')->once()->with(\Mockery::type(SendOtpEmailJob::class))
            ->andThrow(new RuntimeException('Queue unavailable'));
        $this->withHeader('Origin', 'http://localhost')->withSession([])->withCredentials()
            ->withCookie(config('session.cookie'), session()->getId());
        $input = ['purpose' => 'password_recovery', 'email' => $this->user->email];
        $response = $this->postJson(self::SEND, $input)->assertAccepted()
            ->assertExactJsonStructure(['message', 'challenge_id', 'expires_in', 'resend_after']);
        $record = OtpVerification::where('user_id', $this->user->id)->sole();
        $this->assertTrue($record->expires_at->lessThanOrEqualTo(now()));
        $this->assertNull($record->verified_at);
        $this->postJson(self::VERIFY, [
            'purpose' => $input['purpose'],
            'challenge_id' => $response->json('challenge_id'),
            'otp' => '000000',
        ])->assertUnprocessable();
        $this->postJson(self::SEND, $input)->assertTooManyRequests();
        Queue::assertNothingPushed();
    }

    public function test_ip_limits_apply_even_when_the_requested_target_or_challenge_is_missing(): void
    {
        $this->signIn();
        $taken = ['purpose' => 'phone_number_change', 'new_phone_number' => $this->user->phone_number];
        for ($attempt = 1; $attempt <= 21; $attempt++) {
            $this->postJson(self::SEND, $taken)->assertStatus($attempt > 20 ? 429 : 422);
        }
        $unknown = ['purpose' => 'phone_number_change', 'challenge_id' => bin2hex(random_bytes(32)), 'otp' => '123456'];
        for ($attempt = 1; $attempt <= 31; $attempt++) {
            $this->postJson(self::VERIFY, $unknown)->assertStatus($attempt > 30 ? 429 : 422);
        }
        Queue::assertNothingPushed();
    }

    public function test_successful_send_and_verify_each_charge_the_ip_once(): void
    {
        $this->signIn();
        config(['otp.send_ip_hourly_limit' => 1, 'otp.verify_ip_limit' => 1]);
        $purpose = ['purpose' => 'phone_number_change'];
        $response = $this->postJson(self::SEND, $purpose + self::PHONE)->assertAccepted();
        $input = $purpose + ['challenge_id' => $response->json('challenge_id'), 'otp' => $this->deliveredCode()];
        $this->postJson(self::VERIFY, $input)->assertOk();
        $this->postJson(self::VERIFY, $input)->assertTooManyRequests();
        $this->postJson(self::SEND, $purpose + ['new_phone_number' => $this->user->phone_number])
            ->assertTooManyRequests();
        Queue::assertCount(1);
    }

    public function test_mail_logging_is_denied_even_via_fallback_transport(): void
    {
        $this->signIn();
        config(['mail.mailers.nested' => ['transport' => 'failover', 'mailers' => ['smtp', 'failover']]]);
        foreach (['log', 'failover', 'nested'] as $mailer) {
            config(['mail.default' => $mailer]);
            $this->postJson(self::SEND, ['purpose' => 'phone_number_change'] + self::PHONE)
                ->assertServiceUnavailable();
        }
        Queue::assertNothingPushed();
    }

    public function test_unavailable_redis_fails_closed_before_queuing_mail(): void
    {
        $this->signIn();
        // The manager constructed in setUp already holds the working connection settings.
        $offline = ['host' => '127.0.0.1', 'port' => 1, 'max_retries' => 0, 'timeout' => 0.2];
        $this->app->instance('redis', new RedisManager($this->app, 'phpredis', [
            'cache' => $offline, 'default' => $offline,
        ]));
        $this->postJson(self::SEND, ['purpose' => 'phone_number_change'] + self::PHONE)
            ->assertServiceUnavailable()->assertJsonPath('code', 'SERVICE_UNAVAILABLE');
        $this->assertDatabaseMissing('otp_verifications', ['user_id' => $this->user->id]);
        Queue::assertNothingPushed();
    }
}
