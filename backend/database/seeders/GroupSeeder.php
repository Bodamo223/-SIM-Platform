<?php

namespace Database\Seeders;

use App\Modules\IdentityAccess\Models\Group;
use Illuminate\Database\Seeder;

class GroupSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        for ($i = 1; $i <= 12; $i++) {
            Group::firstOrCreate([
                'name' => "مجموعة {$i}",
            ]);
        }
    }
}
