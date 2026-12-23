<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Shared\Api\DecimalId;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class DecimalIdTest extends TestCase
{
    #[DataProvider('invalidIds')]
    public function test_parse_rejects_noncanonical_or_out_of_range_values(mixed $value): void
    {
        self::assertNull(DecimalId::parse($value));
    }

    /** @return iterable<string, array{mixed}> */
    public static function invalidIds(): iterable
    {
        yield 'empty' => [''];
        yield 'plus' => ['+1'];
        yield 'space prefix' => [' 1'];
        yield 'space suffix' => ['1 '];
        yield 'newline suffix' => ["1\n"];
        yield 'scientific notation' => ['1e2'];
        yield 'float' => [1.0];
        yield 'negative text' => ['-1'];
        yield 'native integer outside JSON safe range' => [9007199254740992];
        yield 'larger than 20 digits' => [str_repeat('9', 21)];
    }

    public function test_serialize_preserves_an_exact_database_integer_outside_javascript_safe_range(): void
    {
        self::assertSame('9007199254740993', DecimalId::serialize(9007199254740993));
        self::assertSame('18446744073709551615', DecimalId::serialize('18446744073709551615'));
        self::assertNull(DecimalId::serialize(null));
    }

    #[DataProvider('invalidDatabaseIds')]
    public function test_serialize_fails_on_invalid_database_id(mixed $value): void
    {
        $this->expectException(InvalidArgumentException::class);

        DecimalId::serialize($value);
    }

    /** @return iterable<string, array{mixed}> */
    public static function invalidDatabaseIds(): iterable
    {
        yield 'overflow' => ['18446744073709551616'];
        yield 'float' => [1.0];
        yield 'boolean' => [true];
    }
}
