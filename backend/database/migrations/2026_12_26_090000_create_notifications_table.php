<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notifications', function (Blueprint $table) {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_unicode_ci');

            $table->id();
            $table->text('message');
            $table->enum('category', ['courses', 'schedule', 'assignments', 'exams', 'projects', 'announcements', 'account', 'system']);
            $table->enum('type', ['manual', 'automatic']);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete()->restrictOnUpdate();
            $table->dateTime('created_at');

            $table->index('created_by');
            $table->index('created_at');
            $table->index(['category', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};
