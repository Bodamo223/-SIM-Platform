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
        Schema::create('ban_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete()->restrictOnUpdate();
            $table->string('student_name');
            $table->string('student_id', 11);
            $table->foreignId('banned_by')->nullable()->constrained('users')->nullOnDelete()->restrictOnUpdate();
            $table->string('banned_by_name');
            $table->string('banned_by_student_id', 11);
            $table->dateTime('banned_at');
            $table->foreignId('unbanned_by')->nullable()->constrained('users')->nullOnDelete()->restrictOnUpdate();
            $table->string('unbanned_by_name')->nullable();
            $table->string('unbanned_by_student_id', 11)->nullable();
            $table->dateTime('unbanned_at')->nullable();
            $table->dateTime('created_at');
            $table->dateTime('updated_at');

            $table->index('user_id');
            $table->index('student_id');
            $table->index('student_name');
            $table->index('banned_by');
            $table->index('unbanned_by');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ban_records');
    }
};
