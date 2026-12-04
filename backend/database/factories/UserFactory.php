<?php

namespace Database\Factories;

use App\Modules\IdentityAccess\Models\AcademicLevel;
use App\Modules\IdentityAccess\Models\Group;
use App\Modules\IdentityAccess\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected $model = User::class;

    protected static ?string $password = null;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'student_id' => fake()->unique()->numerify('###########'),
            'email' => fake()->unique()->safeEmail(),
            'phone_number' => fake()->unique()->numerify('010########'),
            'password' => static::$password ??= Hash::make('Test@123456'),
            'academic_level_id' => AcademicLevel::factory(),
            'group_id' => Group::factory(),
        ];
    }
}
