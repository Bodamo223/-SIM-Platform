<?php

namespace Database\Factories;

use App\Modules\IdentityAccess\Models\AcademicLevel;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AcademicLevel>
 */
class AcademicLevelFactory extends Factory
{
    protected $model = AcademicLevel::class;

    public function definition(): array
    {
        return [
            'name' => 'Level '.fake()->unique()->numerify('#####'),
        ];
    }
}
