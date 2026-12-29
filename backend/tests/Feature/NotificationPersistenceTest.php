<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\IdentityAccess\Models\User;
use App\Modules\Notifications\Services\NotificationPreferences;
use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use InvalidArgumentException;
use LogicException;
use Tests\TestCase;

class NotificationPersistenceTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->assertTrue(app()->environment('testing'));
        $this->assertSame('mysql', DB::connection()->getDriverName());
        $this->assertSame('sim_test', DB::connection()->getDatabaseName());
        $this->assertSame('127.0.0.1', config('database.connections.mysql.host'));
        $this->assertSame(0, DB::transactionLevel());

        if (! Schema::hasTable('notification_preferences')) {
            $this->artisan('migrate', ['--no-interaction' => true])->assertSuccessful();
        }
    }

    public function test_default_preference_is_created_with_the_account_and_repeated_calls_preserve_it(): void
    {
        $this->withinRollback(function (): void {
            $this->travelTo(now('UTC')->setDate(2026, 12, 26)->setTime(9, 30));

            $account = User::factory()->create();
            $service = app(NotificationPreferences::class);
            $service->ensureDefaultsFor((string) $account->id);

            $preferences = DB::table('notification_preferences')->where('user_id', $account->id);
            $original = $preferences->sole();
            $this->assertSame(1, (int) $original->push_enabled);
            $this->assertSame('2026-12-26 09:30:00', $original->created_at);
            $this->assertSame($original->created_at, $original->updated_at);

            $preferences->update(['push_enabled' => false]);
            $this->travel(1)->hour();
            $service->ensureDefaultsFor((string) $account->id);

            $preserved = $preferences->sole();
            $this->assertSame(0, (int) $preserved->push_enabled);
            $this->assertSame($original->id, $preserved->id);
            $this->assertSame($original->created_at, $preserved->created_at);
            $this->assertSame($original->updated_at, $preserved->updated_at);
        });
    }

    public function test_preference_failure_rolls_back_new_account(): void
    {
        $email = fake()->unique()->safeEmail();

        try {
            DB::transaction(function () use ($email): void {
                User::factory()->create(['email' => $email]);

                // Force the real preference write to fail its foreign key.
                app(NotificationPreferences::class)->ensureDefaultsFor('18446744073709551615');
            });
            $this->fail('A missing preference owner did not abort the transaction.');
        } catch (QueryException $exception) {
            $this->assertSame(1452, $exception->errorInfo[1]);
        }

        $this->assertDatabaseMissing('users', ['email' => $email]);
    }

    public function test_default_preference_requires_the_account_transaction(): void
    {
        $this->expectException(LogicException::class);

        app(NotificationPreferences::class)->ensureDefaultsFor('1');
    }

    public function test_default_preference_rejects_noncanonical_id(): void
    {
        $this->withinRollback(function (): void {
            $this->expectException(InvalidArgumentException::class);
            app(NotificationPreferences::class)->ensureDefaultsFor('01');
        });
    }

    public function test_recipient_state_is_independent_and_duplicate_recipients_are_rejected(): void
    {
        $this->withinRollback(function (): void {
            $notificationId = $this->notification();
            $first = User::factory()->create();
            $second = User::factory()->create();
            $recipients = DB::table('notification_recipients');
            $recipient = ['notification_id' => $notificationId, 'user_id' => $first->id];

            $recipients->insert([$recipient, ['notification_id' => $notificationId, 'user_id' => $second->id]]);
            DB::table('notification_recipients')->where($recipient)->update(['read_at' => now('UTC'), 'deleted_at' => now('UTC')]);
            $this->assertDatabaseHas('notification_recipients', [
                'notification_id' => $notificationId,
                'user_id' => $second->id,
                'read_at' => null,
                'deleted_at' => null,
            ]);

            $this->assertMysqlError(1062, fn () => $recipients->insert($recipient));
        });
    }

    public function test_foreign_keys_preserve_sender_history_and_cascade_recipients_only_with_notification(): void
    {
        $this->withinRollback(function (): void {
            $sender = User::factory()->create();
            $recipient = User::factory()->create();
            $notificationId = $this->notification((string) $sender->id);
            $recipients = DB::table('notification_recipients');

            $this->assertMysqlError(1452, fn () => $recipients->insert([
                'notification_id' => $notificationId, 'user_id' => '18446744073709551615',
            ]));
            $recipients->insert(['notification_id' => $notificationId, 'user_id' => $recipient->id]);
            $this->assertMysqlError(1451, fn () => $recipient->delete());

            $sender->delete();
            $this->assertDatabaseHas('notifications', ['id' => $notificationId, 'created_by' => null]);
            $this->assertDatabaseHas('notification_recipients', ['notification_id' => $notificationId, 'user_id' => $recipient->id]);

            DB::table('notifications')->where('id', $notificationId)->delete();
            $this->assertDatabaseMissing('notification_recipients', ['notification_id' => $notificationId]);
        });
    }

    public function test_preferences_restrict_account_deletion_until_account_lifecycle_removes_them(): void
    {
        $this->withinRollback(function (): void {
            $account = User::factory()->create();
            app(NotificationPreferences::class)->ensureDefaultsFor((string) $account->id);
            $this->assertMysqlError(1451, fn () => $account->delete());

            DB::table('notification_preferences')->where('user_id', $account->id)->delete();
            $account->delete();
            $this->assertDatabaseMissing('users', ['id' => $account->id]);
        });
    }

    private function notification(?string $createdBy = null): int
    {
        return DB::table('notifications')->insertGetId([
            'message' => 'Isolated notification.',
            'category' => 'announcements',
            'type' => $createdBy === null ? 'automatic' : 'manual',
            'created_by' => $createdBy,
            'created_at' => now('UTC'),
        ]);
    }

    private function assertMysqlError(int $code, Closure $operation): void
    {
        try {
            $operation();
            $this->fail('Expected a MySQL constraint violation.');
        } catch (QueryException $exception) {
            $this->assertSame($code, $exception->errorInfo[1]);
        }
    }

    private function withinRollback(Closure $test): void
    {
        DB::beginTransaction();

        try {
            $test();
        } finally {
            DB::rollBack();
        }
    }
}
