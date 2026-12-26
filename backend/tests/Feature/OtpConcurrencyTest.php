<?php

namespace Tests\Feature;

use App\Modules\IdentityAccess\Enums\OtpPurpose;
use App\Modules\IdentityAccess\Services\OtpException;
use App\Modules\IdentityAccess\Services\OtpService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Concurrency;
use RuntimeException;

class OtpConcurrencyTest extends OtpTestCase
{
    public function test_simultaneous_verifications_and_consumptions_each_have_one_winner(): void
    {
        $challenge = $this->issue()['challenge_id'];
        $code = $this->deliveredCode();
        $this->race([$challenge, $code], false);
        $this->assertDenied(fn () => $this->verify($challenge, $code));

        $this->travel(61)->seconds();
        $token = $this->proof();
        $this->race([$token], true);
        $this->assertDenied(fn () => $this->consume($token));
    }

    private function race(array $input, bool $consume): void
    {
        $settings = [
            'otp' => config('otp'),
            'cache.prefix' => config('cache.prefix'),
        ];
        $actor = [(string) $this->user->id, $this->user->auth_version, $this->browser];
        $target = self::PHONE;
        $ip = self::IP;
        $barrier = bin2hex(random_bytes(16));
        $worker = static function () use ($input, $consume, $settings, $actor, $target, $ip, $barrier): int {
            if (! app()->environment('testing') || config('database.connections.mysql.database') !== 'sim_test') {
                throw new RuntimeException('Expected isolated worker.');
            }
            config($settings);
            $store = Cache::store('redis');
            $store->add($barrier, 0, 60);
            $store->increment($barrier);
            $deadline = microtime(true) + 30;
            while ((int) $store->get($barrier) !== 2) {
                if (microtime(true) > $deadline) {
                    throw new RuntimeException('Workers did not overlap.');
                }
                usleep(10000);
            }

            $service = app(OtpService::class);
            $purpose = OtpPurpose::PhoneNumberChange;
            try {
                if ($consume) {
                    $service->consumeActionProof($input[0], $purpose, ...[...$actor, $target]);
                } else {
                    $service->verifyOtp($input[0], $input[1], $purpose, ...[...$actor, $ip]);
                }

                return 200;
            } catch (OtpException $exception) {
                return $exception->status;
            }
        };

        $statuses = Concurrency::driver('process')->run([$worker, $worker]);
        sort($statuses);
        // The loser either hits the held lock (429) or arrives after consumption (422).
        $this->assertSame(200, $statuses[0]);
        $this->assertContains($statuses[1], [422, 429]);
    }
}
