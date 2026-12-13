<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $this->createIfMissing('volunteer_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('location');
            $table->foreignId('city_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('starts_at');
            $table->timestamp('ends_at');
            $table->unsignedInteger('capacity');
            $table->string('status', 20)->default('open')->index();
            $table->timestamps();
            $table->index(['campaign_id', 'starts_at']);
        });

        $this->createIfMissing('volunteer_applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('volunteer_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('session_id')->constrained('volunteer_sessions')->cascadeOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status', 20)->default('pending')->index();
            $table->string('attendance_status', 20)->default('pending')->index();
            $table->text('motivation')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->timestamp('applied_at');
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamp('checked_in_at')->nullable();
            $table->timestamps();
            $table->unique(['volunteer_profile_id', 'session_id']);
        });

        $this->createIfMissing('volunteer_application_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('volunteer_application_id');
            $table->foreign('volunteer_application_id', 'vash_application_foreign')
                ->references('id')->on('volunteer_applications')->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('previous_status', 20)->nullable();
            $table->string('new_status', 20);
            $table->text('note')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('volunteer_application_status_histories');
        Schema::dropIfExists('volunteer_applications');
        Schema::dropIfExists('volunteer_sessions');
    }

    private function createIfMissing(string $table, \Closure $definition): void
    {
        if (! Schema::hasTable($table)) {
            Schema::create($table, $definition);
        }
    }
};
