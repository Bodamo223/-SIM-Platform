<?php

declare(strict_types=1);

namespace App\Shared\Api;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

final class DecimalIdRule implements ValidationRule
{
    // The rule receives the value after the request middleware has normalized it.
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (DecimalId::parse($value) === null) {
            $fail('The :attribute must be a valid decimal database ID.');
        }
    }
}
