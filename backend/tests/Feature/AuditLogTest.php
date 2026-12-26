<?php

namespace Tests\Feature;

use App\Modules\AuditLog\Services\AuditLogService;
use App\Modules\IdentityAccess\Enums\AccountStatus;
use App\Modules\IdentityAccess\Enums\UserRole;
use App\Modules\IdentityAccess\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use InvalidArgumentException;
use LogicException;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\TestCase;

class AuditLogTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->assertTrue(app()->environment('testing'));
        $this->assertSame('sim_test', DB::connection()->getDatabaseName());
        $this->assertSame('127.0.0.1', config('database.connections.mysql.host'));
        $this->assertSame(0, DB::transactionLevel());

        // The audit tests need real commits and can run before any other schema tests.
        if (! Schema::hasTable('audit_logs')) {
            $this->artisan('migrate', ['--no-interaction' => true])->assertSuccessful();
        }
    }

    public function test_writer_requires_a_producer_transaction(): void
    {
        $this->expectException(LogicException::class);

        app(AuditLogService::class)->record(
            new User, 'identity_access', 'ban', 'user', '42', ['account_status' => 'active'], ['account_status' => 'banned'],
        );
    }

    public function test_successful_ban_commits_one_row_and_snapshot_survives_actor_and_target_deletion(): void
    {
        [$actor, $student] = DB::transaction(function (): array {
            $actor = $this->admin();
            $student = User::factory()->create();
            $student->forceFill(['account_status' => AccountStatus::Banned])->save();
            $this->recordBan($actor, (string) $student->id);

            return [$actor, $student];
        });

        try {
            $record = DB::table('audit_logs')->where('actor_id', $actor->id)->sole();
            $this->assertSame('admin', $record->actor_role);
            $this->assertSame($actor->name, $record->actor_name);
            $this->assertSame($actor->student_id, $record->actor_student_id);
            $this->assertSame(['account_status' => 'active'], json_decode($record->old_values, true));
            $this->assertSame(['account_status' => 'banned'], json_decode($record->new_values, true));
            $this->assertSame(AccountStatus::Banned, $student->fresh()->account_status);

            $actor->update(['name' => 'Changed after audit']);
            $actor->delete();
            $student->delete();

            $retained = DB::table('audit_logs')->where('id', $record->id)->sole();
            $this->assertNull($retained->actor_id);
            $this->assertSame($record->actor_name, $retained->actor_name);
            $this->assertSame($record->actor_student_id, $retained->actor_student_id);
            $this->assertSame($record->entity_id, $retained->entity_id);
        } finally {
            DB::table('audit_logs')->where('entity_type', 'user')->where('entity_id', $student->id)->delete();
            $actor->delete();
            $student->delete();
        }
    }

    public function test_operation_and_audit_row_roll_back_together(): void
    {
        $this->withinRollback(function (): void {
            $actor = $this->admin();
            $student = User::factory()->create();

            try {
                DB::transaction(function () use ($actor, $student): never {
                    $student->forceFill(['account_status' => AccountStatus::Banned])->save();
                    $this->recordBan($actor, (string) $student->id);
                    $this->assertDatabaseHas('audit_logs', ['actor_id' => $actor->id]);
                    throw new RuntimeException('Synthetic operation failure.');
                });
            } catch (RuntimeException $error) {
                $this->assertSame('Synthetic operation failure.', $error->getMessage());
            }

            $this->assertDatabaseMissing('audit_logs', ['actor_id' => $actor->id]);
            $this->assertSame(AccountStatus::Active, $student->fresh()->account_status);
        });
    }

    public function test_failed_audit_write_rolls_back_producer_change(): void
    {
        $this->withinRollback(function (): void {
            $actor = $this->admin();
            $student = User::factory()->create();

            try {
                DB::transaction(function () use ($actor, $student): void {
                    $student->forceFill(['account_status' => AccountStatus::Banned])->save();
                    $this->recordBan($actor, (string) $student->id, ['account_status' => 'banned', 'otp' => 'example']);
                });
                $this->fail('The invalid audit snapshot was accepted.');
            } catch (InvalidArgumentException) {
                $this->assertSame(AccountStatus::Active, $student->fresh()->account_status);
                $this->assertDatabaseMissing('audit_logs', ['actor_id' => $actor->id]);
            }
        });
    }

    public function test_writer_rechecks_actor_role_from_the_database(): void
    {
        $this->withinRollback(function (): void {
            $actor = $this->admin();
            DB::table('users')->where('id', $actor->id)->update(['role' => 'student']);

            $this->expectException(InvalidArgumentException::class);
            $this->recordBan($actor, '42');
        });
    }

    #[DataProvider('actorChanges')]
    public function test_writer_rejects_actor_changed_after_the_read_snapshot_was_opened(array $change): void
    {
        $actor = $this->admin();
        $connection = DB::connection();
        $peerName = 'audit_role_peer';

        try {
            $peer = DB::build(array_replace($connection->getConfig(), ['name' => $peerName]));
            $this->assertNotSame($connection->getPdo(), $peer->getPdo());
            $connection->statement('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');

            try {
                $connection->transaction(function () use ($actor, $peer, $change): void {
                    $query = DB::table('users')->where('id', $actor->id);
                    $columns = ['role', 'account_status'];
                    $before = $query->sole($columns);
                    $this->assertSame('admin', $before->role);
                    $this->assertSame('active', $before->account_status);

                    $peer->transaction(function () use ($peer, $actor, $change): void {
                        $this->assertSame(1, $peer->table('users')->where('id', $actor->id)->update($change));
                    });

                    $this->assertEquals($before, $query->sole($columns));
                    $this->recordBan($actor, '42');
                    $this->fail('The audit writer accepted an actor from a stale read snapshot.');
                });
            } catch (InvalidArgumentException $error) {
                $this->assertSame('Invalid audit actor.', $error->getMessage());
            }

            $this->assertDatabaseHas('users', ['id' => $actor->id] + $change);
            $this->assertDatabaseMissing('audit_logs', ['actor_id' => $actor->id]);
        } finally {
            DB::purge($peerName);
            $actor->delete();
        }
    }

    public static function actorChanges(): array
    {
        return [
            'role revoked' => [['role' => 'student']],
            'actor banned' => [['account_status' => 'banned']],
        ];
    }

    #[DataProvider('invalidSnapshots')]
    public function test_unapproved_operations_or_fields_cannot_be_written(
        string $module, string $action, string $entity, ?array $before, ?array $after,
    ): void {
        $this->withinRollback(function () use ($module, $action, $entity, $before, $after): void {
            $actor = $this->admin();
            $this->expectException(InvalidArgumentException::class);

            app(AuditLogService::class)->record($actor, $module, $action, $entity, '42', $before, $after);
        });
    }

    public static function invalidSnapshots(): array
    {
        return [
            'semester display label is not a stored module' => ['Semester Management', 'start', 'semester', null, ['number' => 1, 'started_at' => '2026-09-20T08:00:00Z']],
            'semester management is not an enum alias' => ['semester_management', 'end', 'semester', ['ended_at' => null], ['ended_at' => '2027-01-20T08:00:00Z']],
            'semester lifecycle requires the semester entity type' => ['schedule_builder', 'start', 'schedule', null, ['number' => 1, 'started_at' => '2026-09-20T08:00:00Z']],
            'start snapshot cannot have an old side' => ['schedule_builder', 'start', 'semester', ['number' => 1], ['number' => 2, 'started_at' => '2026-09-20T08:00:00Z']],
            'start snapshot requires a date' => ['schedule_builder', 'start', 'semester', null, ['number' => 1]],
            'start snapshot rejects invalid date' => ['schedule_builder', 'start', 'semester', null, ['number' => 1, 'started_at' => '2026-02-30T08:00:00Z']],
            'start snapshot rejects semester number outside one and two' => ['schedule_builder', 'start', 'semester', null, ['number' => 3, 'started_at' => '2026-09-20T08:00:00Z']],
            'end snapshot requires an open semester before state' => ['schedule_builder', 'end', 'semester', ['ended_at' => '2027-01-19T08:00:00Z'], ['ended_at' => '2027-01-20T08:00:00Z']],
            'end snapshot requires a before snapshot' => ['schedule_builder', 'end', 'semester', null, ['ended_at' => '2027-01-20T08:00:00Z']],
            'end snapshot requires a time after the change' => ['schedule_builder', 'end', 'semester', ['ended_at' => null], ['ended_at' => null]],
            'end snapshot rejects extra fields' => ['schedule_builder', 'end', 'semester', ['ended_at' => null], ['ended_at' => '2027-01-20T08:00:00Z', 'otp' => 'example']],
            'end snapshot rejects non-UTC format' => ['schedule_builder', 'end', 'semester', ['ended_at' => null], ['ended_at' => '2027-01-20T10:00:00+02:00']],
            'unknown operation' => ['notifications', 'ban', 'user', ['account_status' => 'active'], ['account_status' => 'banned']],
            'reversed transition' => ['identity_access', 'ban', 'user', ['account_status' => 'banned'], ['account_status' => 'active']],
            'unapproved PI field' => ['assignments', 'update', 'assignment', ['max_marks' => 2], ['max_marks' => 3, 'email' => 'student@example.test']],
            'nested data cannot hide behind allowed field' => ['assignments', 'update', 'assignment', ['max_marks' => 2], ['max_marks' => ['sample' => 3]]],
            'create with before state' => ['projects_teams', 'create', 'project', ['course_id' => '10'], ['course_id' => '11']],
            'delete missing before state' => ['projects_teams', 'delete', 'project', null, null],
        ];
    }

    public function test_project_snapshots_and_large_ids_remain_accurate_across_repeated_operations(): void
    {
        $this->withinRollback(function (): void {
            $actor = $this->admin();
            $writer = app(AuditLogService::class);
            $entityId = '18446744073709551615';
            $snapshot = ['course_id' => $entityId];

            $writer->record($actor, 'projects_teams', 'create', 'project', $entityId, null, $snapshot);
            $writer->record($actor, 'projects_teams', 'delete', 'project', $entityId, $snapshot, null);
            $writer->record($actor, 'projects_teams', 'create', 'project', $entityId, null, $snapshot);

            $rows = DB::table('audit_logs')->where('entity_id', $entityId)->orderBy('id')->get();
            $this->assertCount(3, $rows);
            $this->assertSame($entityId, (string) $rows[0]->entity_id);
            $this->assertNull($rows[0]->old_values);
            $this->assertSame($snapshot, json_decode($rows[0]->new_values, true));
            $this->assertSame($snapshot, json_decode($rows[1]->old_values, true));
            $this->assertNull($rows[1]->new_values);
        });
    }

    public function test_supported_explicit_safe_changes_and_utc_time_are_persisted(): void
    {
        $this->withinRollback(function (): void {
            $this->travelTo(now('Africa/Cairo')->setDate(2026, 1, 15)->setTime(12, 0));
            $owner = User::factory()->create(['role' => UserRole::Owner]);
            $writer = app(AuditLogService::class);

            $writer->record($owner, 'projects_teams', 'update', 'team', '43', ['leader_id' => 12], ['leader_id' => 13]);
            $writer->record($owner, 'courses', 'update', 'ai_summary', '44', ['status' => 'ready'], ['status' => null]);
            $writer->record($owner, 'assignments', 'update', 'assignment', '45', ['max_marks' => null], ['max_marks' => 0], 'Test assignment');

            $records = DB::table('audit_logs')->where('actor_id', $owner->id)->orderBy('id')->get();
            $this->assertSame('owner', $records[0]->actor_role);
            $this->assertSame('2026-01-15 10:00:00', $records[0]->created_at);
            $this->assertSame(['leader_id' => '13'], json_decode($records[0]->new_values, true));
            $this->assertSame(['status' => null], json_decode($records[1]->new_values, true));
            $this->assertSame(['max_marks' => 0], json_decode($records[2]->new_values, true));
            $this->assertSame('Test assignment', $records[2]->entity_name);
        });
    }

    public function test_foreign_key_restricts_changing_the_actor_primary_key(): void
    {
        $this->withinRollback(function (): void {
            $actor = $this->admin();
            $this->recordBan($actor, '42');

            $this->expectException(QueryException::class);
            DB::table('users')->where('id', $actor->id)->update(['id' => '18446744073709551615']);
        });
    }

    public function test_owner_records_semester_start_and_end_using_the_legacy_module_token(): void
    {
        $this->withinRollback(function (): void {
            $owner = User::factory()->create(['role' => UserRole::Owner]);
            $writer = app(AuditLogService::class);
            $start = ['number' => 2, 'started_at' => '2026-09-20T08:00:00Z'];
            $end = ['ended_at' => '2027-01-20T08:00:00Z'];

            $writer->record($owner, 'schedule_builder', 'start', 'semester', '20', null, $start);
            $writer->record($owner, 'schedule_builder', 'end', 'semester', '20', ['ended_at' => null], $end);

            $records = DB::table('audit_logs')->where('actor_id', $owner->id)->orderBy('id')->get();
            $this->assertCount(2, $records);
            $this->assertSame(['schedule_builder', 'schedule_builder'], $records->pluck('module')->all());
            $this->assertSame(['semester', 'semester'], $records->pluck('entity_type')->all());
            $this->assertSame(['start', 'end'], $records->pluck('action')->all());
            $this->assertSame(['20', '20'], $records->pluck('entity_id')->map(fn (mixed $id): string => (string) $id)->all());
            $this->assertNull($records[0]->old_values);
            $this->assertEquals($start, json_decode($records[0]->new_values, true));
            $this->assertSame(['ended_at' => null], json_decode($records[1]->old_values, true));
            $this->assertSame($end, json_decode($records[1]->new_values, true));
        });
    }

    #[DataProvider('semesterActions')]
    public function test_admin_cannot_record_semester_lifecycle_actions(string $action, ?array $before, array $after): void
    {
        $this->withinRollback(function () use ($action, $before, $after): void {
            $this->expectException(InvalidArgumentException::class);
            $this->expectExceptionMessage('Only the owner can record this audit action.');
            app(AuditLogService::class)->record($this->admin(), 'schedule_builder', $action, 'semester', '20', $before, $after);
        });
    }

    #[DataProvider('semesterActions')]
    public function test_semester_audit_records_roll_back_with_the_producer(string $action, ?array $before, array $after): void
    {
        $this->withinRollback(function () use ($action, $before, $after): void {
            $owner = User::factory()->create(['role' => UserRole::Owner]);
            $entry = ['actor_id' => $owner->id, 'module' => 'schedule_builder', 'action' => $action];
            try {
                DB::transaction(function () use ($owner, $action, $before, $after, $entry): never {
                    app(AuditLogService::class)->record($owner, 'schedule_builder', $action, 'semester', '20', $before, $after);
                    $this->assertDatabaseHas('audit_logs', $entry);
                    throw new RuntimeException('Synthetic semester failure.');
                });
            } catch (RuntimeException $error) {
                $this->assertSame('Synthetic semester failure.', $error->getMessage());
            }

            $this->assertDatabaseMissing('audit_logs', $entry);
        });
    }

    public static function semesterActions(): array
    {
        return [
            'start' => ['start', null, ['number' => 2, 'started_at' => '2026-09-20T08:00:00Z']],
            'end' => ['end', ['ended_at' => null], ['ended_at' => '2027-01-20T08:00:00Z']],
        ];
    }

    #[DataProvider('roleTransitions')]
    public function test_admin_cannot_record_role_changes(string $action, array $before, array $after): void
    {
        $this->withinRollback(function () use ($action, $before, $after): void {
            $this->expectException(InvalidArgumentException::class);
            $this->expectExceptionMessage('Only the owner can record this audit action.');
            app(AuditLogService::class)->record($this->admin(), 'identity_access', $action, 'user', '42', $before, $after);
        });
    }

    #[DataProvider('roleTransitions')]
    public function test_owner_can_record_role_changes(string $action, array $before, array $after): void
    {
        $this->withinRollback(function () use ($action, $before, $after): void {
            $owner = User::factory()->create(['role' => UserRole::Owner]);
            app(AuditLogService::class)->record($owner, 'identity_access', $action, 'user', '42', $before, $after);

            $record = DB::table('audit_logs')->where('actor_id', $owner->id)->sole();
            $this->assertSame('owner', $record->actor_role);
            $this->assertSame($action, $record->action);
            $this->assertSame($before, json_decode($record->old_values, true));
            $this->assertSame($after, json_decode($record->new_values, true));
        });
    }

    public static function roleTransitions(): array
    {
        return [
            'promote' => ['promote', ['role' => 'student'], ['role' => 'admin']],
            'demote' => ['demote', ['role' => 'admin'], ['role' => 'student']],
        ];
    }

    private function admin(): User
    {
        return User::factory()->create(['role' => UserRole::Admin]);
    }

    private function recordBan(User $actor, string $entityId, array $after = ['account_status' => 'banned']): void
    {
        app(AuditLogService::class)->record(
            $actor, 'identity_access', 'ban', 'user', $entityId, ['account_status' => 'active'], $after,
        );
    }

    private function withinRollback(callable $test): void
    {
        DB::beginTransaction();

        try {
            $test();
        } finally {
            DB::rollBack();
        }
    }
}
