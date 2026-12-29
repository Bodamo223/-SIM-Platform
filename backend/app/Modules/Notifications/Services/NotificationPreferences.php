<?php

declare(strict_types=1);

namespace App\Modules\Notifications\Services;

use App\Shared\Api\DecimalId;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use LogicException;

final class NotificationPreferences
{
    /** Call on the same MySQL connection and transaction that creates the account. */
    public function ensureDefaultsFor(string $userId): void
    {
        if (DecimalId::parse($userId) === null) {
            throw new InvalidArgumentException('Invalid notification preference user ID.');
        }

        $connection = DB::connection();
        if ($connection->getDriverName() !== 'mysql' || $connection->transactionLevel() < 1) {
            throw new LogicException('Preferences require the account creation transaction.');
        }

        $now = now('UTC')->format('Y-m-d H:i:s');

        // Repeat calls preserve the user's current preference and timestamps.
        $connection->table('notification_preferences')->upsert(
            ['user_id' => $userId, 'created_at' => $now, 'updated_at' => $now],
            ['user_id'],
            ['user_id'],
        );
    }
}
