<?php

declare(strict_types=1);

namespace App\Shared\Api;

use InvalidArgumentException;

final class DecimalId
{
    private const MAX_UNSIGNED_BIGINT = '18446744073709551615';

    private const MAX_SAFE_JSON_INTEGER = 9007199254740991;

    public static function parse(mixed $value): ?string
    {
        if (is_int($value) && $value <= self::MAX_SAFE_JSON_INTEGER) {
            $value = (string) $value;
        }

        return is_string($value) && self::isCanonical($value) ? $value : null;
    }

    public static function serialize(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }

        if (! is_int($value) && ! is_string($value)) {
            throw new InvalidArgumentException('Database ID must be an integer or a decimal string.');
        }

        $digits = (string) $value;

        if (! self::isCanonical($digits)) {
            throw new InvalidArgumentException('Database ID must be a positive unsigned BIGINT.');
        }

        return $digits;
    }

    private static function isCanonical(string $digits): bool
    {
        $length = strlen($digits);
        $maxLength = strlen(self::MAX_UNSIGNED_BIGINT);

        if ($length > $maxLength || preg_match('/\A[1-9][0-9]*\z/', $digits) !== 1) {
            return false;
        }

        return $length < $maxLength || strcmp($digits, self::MAX_UNSIGNED_BIGINT) <= 0;
    }
}
