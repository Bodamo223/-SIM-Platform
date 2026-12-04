<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('student_id', 11)->unique();
            $table->string('email')->unique();
            $table->string('phone_number', 11)->unique();
            $table->string('password');
            $table->unsignedBigInteger('auth_version')->default(1);
            $table->enum('role', ['student', 'admin', 'owner'])->default('student');
            $table->foreignId('academic_level_id')->nullable()->constrained('academic_levels')->restrictOnDelete()->restrictOnUpdate();
            $table->foreignId('group_id')->nullable()->constrained('groups')->restrictOnDelete()->restrictOnUpdate();
            $table->enum('account_status', ['active', 'banned'])->default('active');
            $table->boolean('is_online')->default(false);
            $table->dateTime('last_seen_at')->nullable();
            $table->dateTime('created_at');
            $table->dateTime('updated_at');

            $table->index('academic_level_id');
            $table->index('group_id');
            $table->index('account_status');
            $table->index('is_online');
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('users');
    }
};
