<?php

namespace App\Modules\IdentityAccess\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BanRecord extends Model
{
    protected $fillable = [
        'user_id',
        'student_name',
        'student_id',
        'banned_by',
        'banned_by_name',
        'banned_by_student_id',
        'unbanned_by',
        'unbanned_by_name',
        'unbanned_by_student_id',
        'banned_at',
        'unbanned_at',
    ];

    protected function casts(): array
    {
        return [
            'banned_at' => 'datetime',
            'unbanned_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function bannedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'banned_by');
    }

    public function unbannedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'unbanned_by');
    }
}
