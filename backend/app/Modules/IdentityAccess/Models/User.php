<?php

namespace App\Modules\IdentityAccess\Models;

use App\Modules\IdentityAccess\Enums\AccountStatus;
use App\Modules\IdentityAccess\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;

/**
 * @property AccountStatus $account_status
 * @property UserRole $role
 */
#[UseFactory(UserFactory::class)]
class User extends Authenticatable
{
    use HasFactory;

    protected $fillable = ['name', 'student_id', 'email', 'phone_number', 'password'];

    protected $hidden = ['password', 'auth_version'];

    protected function casts(): array
    {
        return [
            'is_online' => 'boolean',
            'last_seen_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'account_status' => AccountStatus::class,
        ];
    }

    public function banRecords(): HasMany
    {
        return $this->hasMany(BanRecord::class, 'user_id');
    }

    public function issuedBans(): HasMany
    {
        return $this->hasMany(BanRecord::class, 'banned_by');
    }

    public function issuedUnbans(): HasMany
    {
        return $this->hasMany(BanRecord::class, 'unbanned_by');
    }

    public function otpVerifications(): HasMany
    {
        return $this->hasMany(OtpVerification::class);
    }

    public function academicLevel(): BelongsTo
    {
        return $this->belongsTo(AcademicLevel::class);
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }
}
