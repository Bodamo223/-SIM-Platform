<?php

declare(strict_types=1);

namespace App\Modules\AuditLog\Services;

use App\Modules\IdentityAccess\Enums\AccountStatus;
use App\Modules\IdentityAccess\Enums\UserRole;
use App\Modules\IdentityAccess\Models\User;
use App\Shared\Api\DecimalId;
use Illuminate\Database\Connection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use LogicException;

final class AuditLogService
{
    /**
     * Pass server-derived entity data in the active write transaction.
     * D16 lock order is actor before domain rows. Lock the actor first if the producer takes domain locks.
     */
    public function record(
        User $actor,
        string $module,
        string $action,
        string $entityType,
        string $entityId,
        ?array $oldValues,
        ?array $newValues,
        ?string $entityName = null,
    ): void {
        $connection = DB::connection();

        if ($connection->getDriverName() !== 'mysql' || $connection->transactionLevel() < 1) {
            throw new LogicException('Audit records require the producer MySQL transaction.');
        }

        if (DecimalId::parse($entityId) === null || ($entityName !== null && mb_strlen($entityName) > 255)) {
            throw new InvalidArgumentException('Invalid audit entity.');
        }

        [$oldValues, $newValues] = AuditSnapshots::encode($module, $action, $entityType, $oldValues, $newValues);
        $storedActor = $this->loadActor($connection, $actor);
        if (in_array($action, ['start', 'end', 'promote', 'demote'], true) && $storedActor->role !== UserRole::Owner) {
            throw new InvalidArgumentException('Only the owner can record this audit action.');
        }

        // The producer owns the transaction and must let write errors propagate.
        $connection->table('audit_logs')->insert([
            'actor_id' => DecimalId::serialize($storedActor->getRawOriginal('id')),
            'actor_name' => $storedActor->name,
            'actor_student_id' => $storedActor->student_id,
            'actor_role' => $storedActor->role->value,
            'module' => $module,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'entity_name' => $entityName,
            'old_values' => $oldValues,
            'new_values' => $newValues,
            'created_at' => now('UTC')->format('Y-m-d H:i:s'),
        ]);
    }

    private function loadActor(Connection $connection, User $actor): User
    {
        $actorId = DecimalId::serialize($actor->getRawOriginal('id'));
        if (! $actor->exists || $actorId === null || $actor->getConnection()->getName() !== $connection->getName()) {
            throw new InvalidArgumentException('Invalid audit actor.');
        }

        // A locking read sees current actor state instead of the transaction's earlier read snapshot.
        $storedActor = User::on($connection->getName())->sharedLock()->find($actorId);
        if ($storedActor === null || $storedActor->account_status !== AccountStatus::Active
            || ! in_array($storedActor->role, [UserRole::Admin, UserRole::Owner], true)) {
            throw new InvalidArgumentException('Invalid audit actor.');
        }

        return $storedActor;
    }
}
