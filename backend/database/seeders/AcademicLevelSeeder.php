<?php

namespace Database\Seeders;

use App\Modules\IdentityAccess\Models\AcademicLevel;
use Illuminate\Database\Seeder;

class AcademicLevelSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $levels = [
            'المستوى الأول',
            'المستوى الثاني',
            'المستوى الثالث',
            'المستوى الرابع',
        ];

        foreach ($levels as $level) {
            AcademicLevel::firstOrCreate([
                'name' => $level,
            ]);
        }
    }
}
