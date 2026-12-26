<?php

namespace Tests\Feature;

use App\Modules\IdentityAccess\Enums\OtpPurpose;
use App\Modules\IdentityAccess\Enums\UserRole;
use App\Modules\IdentityAccess\jobs\SendOtpEmailJob;
use App\Modules\IdentityAccess\Mail\OtpMail;
use App\Modules\IdentityAccess\Models\User;
use App\Modules\IdentityAccess\Services\OtpException;
use App\Modules\IdentityAccess\Services\OtpService;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

abstract class OtpTestCase extends TestCase
{
    protected const PHONE = ['new_phone_number' => '01012345678'];

    protected const IP = '192.0.2.1';

    protected User $user;

    protected string $browser;

    protected OtpService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->assertTrue(app()->environment('testing'));
        $this->assertSame('sim_test', DB::connection()->getDatabaseName());
        $this->assertSame('127.0.0.1', config('database.redis.cache.host'));
        $this->assertSame('127.0.0.1', config('database.redis.default.host'));

        // OTP uses independent commits and separate worker connections.
        if (! Schema::hasTable('otp_verifications')) {
            $this->artisan('migrate', ['--no-interaction' => true])->assertSuccessful();
        }

        config([
            'otp.hmac_key' => bin2hex(random_bytes(32)),
            'otp.provider_hourly_limit' => 10000,
            'otp.identity_hourly_limit' => 100,
            'cache.prefix' => 'sim_test_'.bin2hex(random_bytes(12)).'_',
        ]);
        Queue::fake();
        Mail::fake();
        $this->browser = bin2hex(random_bytes(32));
        $this->user = User::factory()->create()->refresh();
        $this->service = app(OtpService::class);
    }

    protected function assumeRole(UserRole $role): void
    {
        $this->user->role = $role;
        $this->user->save();
    }

    protected function issue(OtpPurpose $purpose = OtpPurpose::PhoneNumberChange, array $target = self::PHONE): array
    {
        $guest = $purpose === OtpPurpose::EmailVerification;

        return $this->service->issueOtp(
            $guest ? null : (string) $this->user->id, $guest ? fake()->unique()->safeEmail() : $this->user->email,
            $purpose, $guest ? null : $this->user->auth_version, $this->browser, $target,
        );
    }

    protected function deliveredCode(?string $email = null): string
    {
        $job = Queue::pushed(SendOtpEmailJob::class)->last();
        $this->assertInstanceOf(ShouldBeEncrypted::class, $job);
        $job->handle();
        $mail = Mail::sent(OtpMail::class)->last();
        $this->assertInstanceOf(OtpMail::class, $mail);
        $this->assertTrue($mail->hasTo($email ?? $this->user->email));
        $code = $mail->content()->with['otp'];
        $this->assertMatchesRegularExpression('/^[0-9]{6}$/D', $code);

        return $code;
    }

    protected function verify(string $challenge, string $code, OtpPurpose $purpose = OtpPurpose::PhoneNumberChange): array
    {
        $guest = $purpose === OtpPurpose::EmailVerification;

        return $this->service->verifyOtp(
            $challenge, $code, $purpose, $guest ? null : (string) $this->user->id,
            $guest ? null : $this->user->auth_version, $this->browser, self::IP,
        );
    }

    protected function proof(OtpPurpose $purpose = OtpPurpose::PhoneNumberChange, array $target = self::PHONE): string
    {
        $challenge = $this->issue($purpose, $target);
        $result = $this->verify($challenge['challenge_id'], $this->deliveredCode(), $purpose);
        $this->assertSame('action_proof', $result['type']);
        $this->assertSame(300, $result['data']['expires_in']);

        return $result['data']['verification_token'];
    }

    protected function consume(string $token, OtpPurpose $purpose = OtpPurpose::PhoneNumberChange, array $target = self::PHONE): array
    {
        return $this->service->consumeActionProof(
            $token, $purpose, (string) $this->user->id, $this->user->auth_version, $this->browser, $target,
        );
    }

    protected function assertDenied(callable $attempt, int $status = 422): void
    {
        try {
            $attempt();
            $this->fail('OTP operation unexpectedly succeeded.');
        } catch (OtpException $exception) {
            $this->assertSame($status, $exception->status);
        }
    }
}
