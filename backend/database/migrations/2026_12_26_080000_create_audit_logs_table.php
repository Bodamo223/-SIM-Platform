<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_unicode_ci');

            $table->id();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete()->restrictOnUpdate();
            $table->string('actor_name');
            $table->string('actor_student_id', 11);
            $table->enum('actor_role', ['admin', 'owner']);
            $table->enum('module', ['identity_access', 'courses', 'schedule_builder', 'assignments', 'exams', 'projects_teams', 'notifications']);
            $table->enum('action', ['create', 'update', 'delete', 'ban', 'unban', 'promote', 'demote', 'send', 'start', 'end', 'revoke']);
            $table->string('entity_type', 100);
            $table->unsignedBigInteger('entity_id');
            $table->string('entity_name')->nullable();
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->dateTime('created_at');

            $table->index(['actor_id', 'created_at']);
            $table->index(['module', 'created_at']);
            $table->index(['action', 'created_at']);
            $table->index(['entity_type', 'entity_id']);
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
    }
};
