<?php

namespace Tests\Unit;

use App\Modules\IdentityAccess\Services\SemesterOtpTarget;
use DomainException;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class SemesterOtpTargetTest extends TestCase
{
    public function test_first_semester_and_alternation_use_the_last_saved_row(): void
    {
        foreach ([[null, null, 1], ['7', 1, 2], ['18446744073709551615', 2, 1]] as [$id, $previous, $next]) {
            $this->assertSame([
                'action' => 'semester_start',
                'number' => $next,
                'last_semester_id' => $id,
            ], SemesterOtpTarget::start($id, $previous, false));
        }
    }

    #[DataProvider('invalidHistory')]
    public function test_rejects_active_or_inconsistent_history(?string $id, ?int $number, bool $active): void
    {
        $this->expectException(DomainException::class);
        SemesterOtpTarget::start($id, $number, $active);
    }

    public static function invalidHistory(): array
    {
        return [
            'active semester' => ['7', 2, true],
            'missing id' => [null, 2, false],
            'missing number' => ['7', null, false],
            'invalid number' => ['7', 3, false],
            'invalid id' => ['0', 1, false],
        ];
    }
}
