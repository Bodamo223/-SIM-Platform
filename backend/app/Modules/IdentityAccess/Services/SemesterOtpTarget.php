<?php

declare(strict_types=1);

namespace App\Modules\IdentityAccess\Services;

use App\Shared\Api\DecimalId;
use DomainException;

abstract class SemesterOtpTarget
{
    /**
     * Returns the latest saved semester state from SemesterManagement.
     *
     * @return array<string, mixed> Expected keys: id (string|null), number (1|2|null), has_active (bool).
     */
    // SemesterManagement must distinguish an empty history from an unavailable store.
    // The future reader supplies id, number and has_active. Validate at this boundary.
    abstract public function latest(): array;

    /**
     * Computes the D07 semester_start target from the last saved semester row:
     * cycles null -> 1, 1 -> 2, 2 -> 1, and rejects active or inconsistent semester histories.
     *
     * @return array{action: 'semester_start', number: int, last_semester_id: string|null} Normalized D07 semester_start target.
     */
    final public static function start(?string $lastId, ?int $lastNumber, bool $hasActive): array
    {
        // Reject if a semester is already active, if lastId/lastNumber nullness disagrees, or if lastId is not a valid decimal ID.
        if ($hasActive || ($lastId === null) !== ($lastNumber === null)
            || ($lastId !== null && DecimalId::parse($lastId) === null)) {
            // Throw DomainException for inconsistent semester history.
            throw new DomainException('Invalid semester history.');
        }

        // Compute the next semester number according to D07: first semester or after 2 -> 1; after 1 -> 2.
        $number = match ($lastNumber) {
            // No previous semester or previous semester 2 starts semester 1.
            null, 2 => 1,
            // Previous semester 1 starts semester 2.
            1 => 2,
            // Any other number is invalid.
            default => throw new DomainException('Invalid semester number.'),
        };

        // Return the canonical D07 semester_start target binding both computed number and last_semester_id.
        return ['action' => 'semester_start', 'number' => $number, 'last_semester_id' => $lastId];
    }

    /**
     * Validates latest() from SemesterManagement and resolves either a D07 semester_start target
     * (when no semester is active and targetId is null) or a semester_end target matching the active semester ID.
     *
     * @return array<string, mixed> Resolved semester_start or semester_end target array; throws OtpException(503/403) on invalid state.
     */
    final public function resolve(string $action, ?string $targetId): array
    {
        // Fetch the latest semester state from the SemesterManagement implementation.
        $last = $this->latest();
        // Verify the returned array has the exact 3 required keys and a boolean has_active flag.
        if (count($last) !== 3 || ! array_key_exists('id', $last) || ! array_key_exists('number', $last)
            || ! is_bool($last['has_active'] ?? null)) {
            // Fail closed with 503 if the semester source returned malformed data.
            throw new OtpException(503);
        }

        // For semester_start, require no targetId from client and no currently active semester.
        if ($action === 'semester_start' && $targetId === null && ! $last['has_active']) {
            // Compute and return the D07 semester_start target.
            return self::start($last['id'], $last['number'], false);
        }

        // For semester_end, require an active semester and an exact match with the client's targetId.
        if ($action === 'semester_end' && $last['has_active'] && $targetId !== null && $last['id'] === $targetId) {
            // Return the canonical semester_end target.
            return ['action' => $action, 'target_id' => $targetId];
        }

        // Reject any other combination (e.g., starting while active or ending a non-active semester) with 403.
        throw new OtpException(403);
    }
}
