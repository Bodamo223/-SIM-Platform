<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_preferences', function (Blueprint $table) {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_unicode_ci');

            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->restrictOnDelete()->restrictOnUpdate();
            $table->boolean('push_enabled')->default(true);
            $table->dateTime('created_at');
            $table->dateTime('updated_at');
        });

        // Existing accounts predate the registration hook. Use the same database default.
        DB::table('notification_preferences')->insertUsing(
            ['user_id', 'created_at', 'updated_at'],
            DB::table('users')->selectRaw('id, UTC_TIMESTAMP(), UTC_TIMESTAMP()'),
        );
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_preferences');
    }
};
