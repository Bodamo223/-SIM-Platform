<?php

namespace Tests\Feature;

use App\Modules\IdentityAccess\Enums\AccountStatus;
use App\Modules\IdentityAccess\Enums\OtpPurpose;
use App\Modules\IdentityAccess\Enums\UserRole;
use App\Modules\IdentityAccess\Models\AcademicLevel;
use App\Modules\IdentityAccess\Models\BanRecord;
use App\Modules\IdentityAccess\Models\Group;
use App\Modules\IdentityAccess\Models\OtpVerification;
use App\Modules\IdentityAccess\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class IdentityModelsTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_factory_creates_valid_user(): void
    {
        $user = User::factory()->create()->refresh();

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
        ]);

        $this->assertNotNull($user->academic_level_id);
        $this->assertNotNull($user->group_id);
        $this->assertSame(UserRole::Student, $user->role);
        $this->assertSame(AccountStatus::Active, $user->account_status);
        $this->assertFalse($user->is_online);
    }

    public function test_user_academic_relationships(): void
    {
        $user = User::factory()->create();

        $this->assertInstanceOf(
            AcademicLevel::class,
            $user->academicLevel
        );

        $this->assertInstanceOf(
            Group::class,
            $user->group
        );

        $this->assertTrue(
            $user->academicLevel->users->contains($user)
        );

        $this->assertTrue(
            $user->group->users->contains($user)
        );
    }

    public function test_user_attribute_casting(): void
    {
        $user = User::factory()->create();

        $user->role = UserRole::Admin;
        $user->account_status = AccountStatus::Banned;
        $user->is_online = true;
        $user->last_seen_at = now();
        $user->save();

        $user->refresh();

        $this->assertSame(UserRole::Admin, $user->role);
        $this->assertSame(AccountStatus::Banned, $user->account_status);
        $this->assertTrue($user->is_online);

        $this->assertInstanceOf(
            Carbon::class,
            $user->last_seen_at
        );
    }

    public function test_user_password_is_hashed(): void
    {
        $password = 'Test@123456';

        $user = User::factory()->create();

        $user->password = $password;
        $user->save();

        $user->refresh();

        $this->assertNotSame($password, $user->password);

        $this->assertTrue(
            Hash::check($password, $user->password)
        );
    }

    public function test_sensitive_user_attributes_are_hidden(): void
    {
        $user = User::factory()->create()->refresh();

        $data = $user->toArray();

        $this->assertArrayNotHasKey('password', $data);
        $this->assertArrayNotHasKey('auth_version', $data);
    }

    public function test_sensitive_user_attributes_are_not_fillable(): void
    {
        $user = new User;

        foreach ([
            'role',
            'account_status',
            'auth_version',
            'is_online',
            'last_seen_at',
        ] as $attribute) {
            $this->assertFalse(
                $user->isFillable($attribute)
            );
        }
    }

    public function test_otp_relationships_and_casting(): void
    {
        $user = User::factory()->create();

        $hash = hash_hmac(
            'sha256',
            '123456',
            'test-secret'
        );

        $otp = OtpVerification::create([
            'user_id' => $user->id,
            'email' => $user->email,
            'code_hash' => $hash,
            'purpose' => OtpPurpose::PasswordRecovery,
            'expires_at' => now()->addMinutes(5),
        ]);

        $otp->verified_at = now();
        $otp->save();
        $otp->refresh();

        $this->assertTrue($otp->user->is($user));

        $this->assertTrue(
            $user->otpVerifications->contains($otp)
        );

        $this->assertSame(
            OtpPurpose::PasswordRecovery,
            $otp->purpose
        );

        $this->assertInstanceOf(Carbon::class, $otp->expires_at);
        $this->assertInstanceOf(Carbon::class, $otp->verified_at);

        $this->assertSame(0, $otp->failed_attempts);

        $this->assertSame($hash, $otp->code_hash);

        $this->assertArrayNotHasKey(
            'code_hash',
            $otp->toArray()
        );
    }

    public function test_ban_record_relationships_and_casting(): void
    {
        $student = User::factory()->create();

        $admin = User::factory()->create([
            'role' => UserRole::Admin,
        ]);

        $otherAdmin = User::factory()->create([
            'role' => UserRole::Admin,
        ]);

        $record = BanRecord::create([
            'user_id' => $student->id,
            'student_name' => $student->name,
            'student_id' => $student->student_id,
            'banned_by' => $admin->id,
            'banned_by_name' => $admin->name,
            'banned_by_student_id' => $admin->student_id,
            'banned_at' => now()->subMinute(),
        ]);

        $record->unbanned_by = $otherAdmin->id;
        $record->unbanned_by_name = $otherAdmin->name;
        $record->unbanned_by_student_id = $otherAdmin->student_id;
        $record->unbanned_at = now();
        $record->save();

        $record->refresh();

        $this->assertTrue($record->user->is($student));
        $this->assertTrue($record->bannedBy->is($admin));
        $this->assertTrue($record->unbannedBy->is($otherAdmin));

        $this->assertTrue(
            $student->banRecords->contains($record)
        );

        $this->assertTrue(
            $admin->issuedBans->contains($record)
        );

        $this->assertTrue(
            $otherAdmin->issuedUnbans->contains($record)
        );

        $this->assertInstanceOf(Carbon::class, $record->banned_at);
        $this->assertInstanceOf(Carbon::class, $record->unbanned_at);
    }

    public function test_seeders_are_idempotent(): void
    {
        $this->seed();
        $this->seed();

        $this->assertDatabaseCount('academic_levels', 4);
        $this->assertDatabaseCount('groups', 12);

        foreach ([
            'المستوى الأول',
            'المستوى الثاني',
            'المستوى الثالث',
            'المستوى الرابع',
        ] as $level) {
            $this->assertDatabaseHas('academic_levels', [
                'name' => $level,
            ]);
        }

        for ($i = 1; $i <= 12; $i++) {
            $this->assertDatabaseHas('groups', [
                'name' => "مجموعة {$i}",
            ]);
        }
    }

    public function test_authentication_uses_identity_user_model(): void
    {
        $this->assertSame(
            User::class,
            config('auth.providers.users.model')
        );
    }
}
