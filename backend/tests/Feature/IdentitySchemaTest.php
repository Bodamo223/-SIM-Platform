<?php

namespace Tests\Feature;

use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class IdentitySchemaTest extends TestCase
{
    use RefreshDatabase;

    // 1. Lookup uniqueness

    #[DataProvider('lookupTables')]
    public function test_duplicate_lookup_names_are_rejected(
        string $table
    ): void {
        $data = [
            'name' => 'Test Name',
            'created_at' => now(),
            'updated_at' => now(),
        ];

        DB::table($table)->insert($data);

        $this->expectException(
            UniqueConstraintViolationException::class
        );

        DB::table($table)->insert($data);
    }

    // 2. User uniqueness

    #[DataProvider('uniqueUserColumns')]
    public function test_duplicate_user_identifiers_are_rejected(
        string $column
    ): void {
        $firstUser = $this->userData(1);
        $secondUser = $this->userData(2);

        DB::table('users')->insert($firstUser);

        $secondUser[$column] = $firstUser[$column];

        $this->expectException(
            UniqueConstraintViolationException::class
        );

        DB::table('users')->insert($secondUser);
    }

    // 3. Default values

    public function test_user_default_values(): void
    {
        $userId = DB::table('users')->insertGetId(
            $this->userData(1)
        );

        $this->assertDatabaseHas('users', [
            'id' => $userId,
            'role' => 'student',
            'account_status' => 'active',
            'auth_version' => 1,
            'is_online' => false,
            'last_seen_at' => null,
        ]);
    }

    // 4. Foreign key integrity

    #[DataProvider('lookupRelationships')]
    public function test_invalid_foreign_keys_are_rejected(
        string $table,
        string $column
    ): void {
        $user = $this->userData(1);
        $user[$column] = 999999;

        $this->assertDatabaseMissing($table, [
            'id' => 999999,
        ]);

        $this->assertDatabaseError(1452, function () use ($user) {
            DB::table('users')->insert($user);
        });
    }

    // 5. ON DELETE RESTRICT

    #[DataProvider('lookupRelationships')]
    public function test_referenced_lookup_cannot_be_deleted(
        string $table,
        string $column
    ): void {
        $lookupId = $this->createLookup($table);

        $user = $this->userData(1);
        $user[$column] = $lookupId;

        DB::table('users')->insert($user);

        $this->assertDatabaseError(
            1451,
            function () use ($table, $lookupId) {
                DB::table($table)
                    ->where('id', $lookupId)
                    ->delete();
            }
        );
    }

    // 6. ON UPDATE RESTRICT

    #[DataProvider('lookupRelationships')]
    public function test_referenced_lookup_id_cannot_be_updated(
        string $table,
        string $column
    ): void {
        $lookupId = $this->createLookup($table);

        $user = $this->userData(1);
        $user[$column] = $lookupId;

        DB::table('users')->insert($user);

        $this->assertDatabaseError(
            1451,
            function () use ($table, $lookupId) {
                DB::table($table)
                    ->where('id', $lookupId)
                    ->update(['id' => 999999]);
            }
        );
    }

    // 7. OTP defaults and nullability

    public function test_otp_defaults_and_nullable_user(): void
    {
        $otpId = DB::table('otp_verifications')->insertGetId([
            'user_id' => null,
            'email' => 'student@example.com',
            'code_hash' => 'test-code-hash',
            'purpose' => 'email_verification',
            'expires_at' => now()->addMinutes(5),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->assertDatabaseHas('otp_verifications', [
            'id' => $otpId,
            'user_id' => null,
            'failed_attempts' => 0,
            'verified_at' => null,
        ]);
    }

    // 8. ON DELETE CASCADE

    public function test_user_deletion_cascades_to_otp_records(): void
    {
        $userId = DB::table('users')->insertGetId(
            $this->userData(1)
        );

        $otpId = DB::table('otp_verifications')->insertGetId([
            'user_id' => $userId,
            'email' => 'user1@example.com',
            'code_hash' => 'test-code-hash',
            'purpose' => 'password_recovery',
            'expires_at' => now()->addMinutes(5),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('users')->where('id', $userId)->delete();

        $this->assertDatabaseMissing('otp_verifications', [
            'id' => $otpId,
        ]);
    }

    // 9. ON DELETE SET NULL and historical snapshots

    public function test_ban_history_survives_account_deletion(): void
    {
        $student = $this->userData(1);
        $admin = $this->userData(2);
        $otherAdmin = $this->userData(3);

        $admin['role'] = 'admin';
        $otherAdmin['role'] = 'admin';

        $studentId = DB::table('users')->insertGetId($student);
        $adminId = DB::table('users')->insertGetId($admin);
        $otherAdminId = DB::table('users')->insertGetId($otherAdmin);

        $banId = DB::table('ban_records')->insertGetId([
            'user_id' => $studentId,
            'student_name' => $student['name'],
            'student_id' => $student['student_id'],
            'banned_by' => $adminId,
            'banned_by_name' => $admin['name'],
            'banned_by_student_id' => $admin['student_id'],
            'banned_at' => now()->subMinute(),
            'unbanned_by' => $otherAdminId,
            'unbanned_by_name' => $otherAdmin['name'],
            'unbanned_by_student_id' => $otherAdmin['student_id'],
            'unbanned_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('users')
            ->whereIn('id', [$studentId, $adminId, $otherAdminId])
            ->delete();

        $this->assertDatabaseHas('ban_records', [
            'id' => $banId,
            'user_id' => null,
            'banned_by' => null,
            'unbanned_by' => null,
            'student_name' => $student['name'],
            'student_id' => $student['student_id'],
            'banned_by_name' => $admin['name'],
            'banned_by_student_id' => $admin['student_id'],
            'unbanned_by_name' => $otherAdmin['name'],
            'unbanned_by_student_id' => $otherAdmin['student_id'],
        ]);
    }

    // Helper methods

    private function userData(int $number): array
    {
        return [
            'name' => "Test User {$number}",
            'student_id' => str_pad(
                (string) $number,
                11,
                '0',
                STR_PAD_LEFT
            ),
            'email' => "user{$number}@example.com",
            'phone_number' => '010'.str_pad(
                (string) $number,
                8,
                '0',
                STR_PAD_LEFT
            ),
            'password' => 'test-password-hash',
            'created_at' => now(),
            'updated_at' => now(),
        ];
    }

    private function createLookup(string $table): int
    {
        return DB::table($table)->insertGetId([
            'name' => 'Test Name',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    private function assertDatabaseError(
        int $expectedCode,
        callable $operation
    ): void {
        try {
            $operation();
        } catch (QueryException $exception) {
            $this->assertSame(
                $expectedCode,
                (int) $exception->errorInfo[1]
            );

            return;
        }

        $this->fail(
            "Expected MySQL error {$expectedCode} was not raised."
        );
    }

    // Data providers

    public static function lookupTables(): array
    {
        return [
            'academic levels' => ['academic_levels'],
            'groups' => ['groups'],
        ];
    }

    public static function uniqueUserColumns(): array
    {
        return [
            'student ID' => ['student_id'],
            'email' => ['email'],
            'phone number' => ['phone_number'],
        ];
    }

    public static function lookupRelationships(): array
    {
        return [
            'academic level' => [
                'academic_levels',
                'academic_level_id',
            ],
            'group' => [
                'groups',
                'group_id',
            ],
        ];
    }
}
