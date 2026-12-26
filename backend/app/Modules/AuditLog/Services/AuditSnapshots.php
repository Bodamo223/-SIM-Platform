<?php

declare(strict_types=1);

namespace App\Modules\AuditLog\Services;

use App\Shared\Api\DecimalId;
use DateTimeImmutable;
use DateTimeZone;
use InvalidArgumentException;

final class AuditSnapshots
{
    private const UTC_TIMESTAMP = 'Y-m-d\TH:i:s\Z';

    /** @return array{?string, ?string} */
    public static function encode(string $module, string $action, string $entityType, ?array $before, ?array $after): array
    {
        if ($module === 'schedule_builder' && $entityType === 'semester' && in_array($action, ['start', 'end'], true)) {
            return self::encodeSemester($action, $before, $after);
        }

        // Enable an operation only when its producer contract establishes safe fields.
        $field = match ([$module, $action, $entityType]) {
            ['identity_access', 'ban', 'user'], ['identity_access', 'unban', 'user'] => 'account_status',
            ['identity_access', 'promote', 'user'], ['identity_access', 'demote', 'user'] => 'role',
            ['assignments', 'update', 'assignment'] => 'max_marks',
            ['projects_teams', 'create', 'project'], ['projects_teams', 'update', 'project'], ['projects_teams', 'delete', 'project'] => 'course_id',
            ['projects_teams', 'update', 'team'] => 'leader_id',
            ['courses', 'update', 'ai_summary'] => 'status',
            default => throw new InvalidArgumentException('Unsupported audit operation.'),
        };

        if (($before === null) !== ($action === 'create') || ($after === null) !== ($action === 'delete')) {
            throw new InvalidArgumentException('Invalid audit snapshot sides.');
        }

        self::assertTransition($action, $before, $after);

        return [self::encodeSide($field, $before), self::encodeSide($field, $after)];
    }

    /** @return array{?string, string} */
    private static function encodeSemester(string $action, ?array $before, ?array $after): array
    {
        if ($action === 'start') {
            if ($before !== null || $after === null || count($after) !== 2
                || ! in_array($after['number'] ?? null, [1, 2], true)
                || ! array_key_exists('started_at', $after)) {
                throw new InvalidArgumentException('Invalid semester start snapshots.');
            }

            return [null, json_encode([
                'number' => $after['number'],
                'started_at' => self::utcTimestamp($after['started_at']),
            ], JSON_THROW_ON_ERROR)];
        }

        if ($before !== ['ended_at' => null] || $after === null || array_keys($after) !== ['ended_at']) {
            throw new InvalidArgumentException('Invalid semester end snapshots.');
        }

        return [json_encode($before, JSON_THROW_ON_ERROR), json_encode([
            'ended_at' => self::utcTimestamp($after['ended_at']),
        ], JSON_THROW_ON_ERROR)];
    }

    private static function utcTimestamp(mixed $value): string
    {
        if (! is_string($value) || preg_match('/\A[1-9]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\z/', $value) !== 1) {
            throw new InvalidArgumentException('Invalid audit snapshot timestamp.');
        }

        $timestamp = DateTimeImmutable::createFromFormat(self::UTC_TIMESTAMP, $value, new DateTimeZone('UTC'));
        if ($timestamp === false || $timestamp->format(self::UTC_TIMESTAMP) !== $value) {
            throw new InvalidArgumentException('Invalid audit snapshot timestamp.');
        }

        return $value;
    }

    private static function assertTransition(string $action, ?array $before, ?array $after): void
    {
        $transition = match ($action) {
            'ban' => ['account_status', 'active', 'banned'],
            'unban' => ['account_status', 'banned', 'active'],
            'promote' => ['role', 'student', 'admin'],
            'demote' => ['role', 'admin', 'student'],
            default => null,
        };

        if ($transition !== null) {
            [$field, $old, $new] = $transition;
            if (($before[$field] ?? null) !== $old || ($after[$field] ?? null) !== $new) {
                throw new InvalidArgumentException('Invalid audit state transition.');
            }
        }
    }

    private static function encodeSide(string $field, ?array $snapshot): ?string
    {
        if ($snapshot === null) {
            return null;
        }

        if (array_keys($snapshot) !== [$field]) {
            throw new InvalidArgumentException('Unexpected audit snapshot fields.');
        }

        $value = $snapshot[$field];
        $value = match ($field) {
            'leader_id', 'course_id' => self::decimalId($value),
            'max_marks' => self::marks($value),
            'status' => self::summaryStatus($value),
            // The transition check already validated the exact before and after values.
            default => $value,
        };

        return json_encode([$field => $value], JSON_THROW_ON_ERROR);
    }

    private static function decimalId(mixed $value): string
    {
        if (! is_int($value) && ! is_string($value)) {
            throw new InvalidArgumentException('Invalid audit snapshot ID.');
        }

        return DecimalId::parse((string) $value) ?? throw new InvalidArgumentException('Invalid audit snapshot ID.');
    }

    private static function marks(mixed $value): ?int
    {
        if ($value !== null && (! is_int($value) || $value < 0 || $value > 65535)) {
            throw new InvalidArgumentException('Invalid audit snapshot marks.');
        }

        return $value;
    }

    private static function summaryStatus(mixed $value): ?string
    {
        if (! in_array($value, [null, 'pending', 'processing', 'ready', 'deferred', 'failed'], true)) {
            throw new InvalidArgumentException('Invalid audit summary state.');
        }

        return $value;
    }
}
