<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $this->createIfMissing('helper_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('helper_type', 20);
            $table->string('organization_name')->nullable();
            $table->text('bio')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        $this->createIfMissing('volunteer_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('city_id')->nullable()->constrained()->nullOnDelete();
            $table->date('date_of_birth')->nullable();
            $table->string('gender', 30)->nullable();
            $table->string('address')->nullable();
            $table->string('photo_path')->nullable();
            $table->string('blood_type', 10)->nullable()->index();
            $table->string('emergency_contact_name')->nullable();
            $table->string('emergency_contact_phone', 30)->nullable();
            $table->string('emergency_contact_relationship')->nullable();
            $table->text('medical_conditions')->nullable();
            $table->text('allergies')->nullable();
            $table->text('accessibility_needs')->nullable();
            $table->boolean('has_experience')->default(false);
            $table->text('experience_description')->nullable();
            $table->string('availability', 20)->nullable();
            $table->json('preferred_time_slots')->nullable();
            $table->string('preferred_locations')->nullable();
            $table->unsignedSmallInteger('max_travel_distance_km')->nullable();
            $table->boolean('has_transportation')->default(false);
            $table->string('status', 30)->default('not_started')->index();
            $table->timestamps();
            $table->softDeletes();
        });

        $this->createIfMissing('volunteer_profile_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('volunteer_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('previous_status', 30)->nullable();
            $table->string('new_status', 30);
            $table->text('note')->nullable();
            $table->timestamps();
        });

        $this->createIfMissing('volunteer_skill', function (Blueprint $table) {
            $table->id();
            $table->foreignId('volunteer_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('skill_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['volunteer_profile_id', 'skill_id']);
        });

        $this->createIfMissing('volunteer_language', function (Blueprint $table) {
            $table->id();
            $table->foreignId('volunteer_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('language_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            $table->unique(['volunteer_profile_id', 'language_id']);
        });

        $this->createIfMissing('volunteer_certificates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('volunteer_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('original_name');
            $table->string('stored_path');
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('file_size');
            $table->timestamp('verified_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        $this->createIfMissing('beneficiary_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('city_id')->nullable()->constrained()->nullOnDelete();
            $table->string('address');
            $table->unsignedSmallInteger('household_size');
            $table->text('situation');
            $table->text('national_id_encrypted')->nullable();
            $table->string('national_id_masked', 30)->nullable();
            $table->string('verification_status', 30)->default('pending')->index();
            $table->timestamps();
            $table->softDeletes();
        });

        $this->createIfMissing('beneficiary_verification_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('beneficiary_profile_id');
            $table->foreign('beneficiary_profile_id', 'bvh_beneficiary_profile_foreign')
                ->references('id')->on('beneficiary_profiles')->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('previous_status', 30)->nullable();
            $table->string('new_status', 30);
            $table->text('note')->nullable();
            $table->timestamps();
        });

        $this->ensureForeignKey('beneficiary_verification_histories', 'beneficiary_profile_id', 'bvh_beneficiary_profile_foreign', 'beneficiary_profiles');
        $this->ensureForeignKey('beneficiary_verification_histories', 'actor_id', 'bvh_actor_foreign', 'users', 'null');

        $this->createIfMissing('distributor_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('city_id')->nullable()->constrained()->nullOnDelete();
            $table->string('employee_id', 50)->unique();
            $table->string('vehicle')->nullable();
            $table->string('address')->nullable();
            $table->string('status', 20)->default('active')->index();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        foreach (['distributor_profiles', 'beneficiary_verification_histories', 'beneficiary_profiles', 'volunteer_certificates', 'volunteer_language', 'volunteer_skill', 'volunteer_profile_status_histories', 'volunteer_profiles', 'helper_profiles'] as $tableName) {
            Schema::dropIfExists($tableName);
        }
    }

    private function createIfMissing(string $table, \Closure $definition): void
    {
        if (! Schema::hasTable($table)) {
            Schema::create($table, $definition);
        }
    }

    private function ensureForeignKey(string $tableName, string $column, string $name, string $referencedTable, string $onDelete = 'cascade'): void
    {
        foreach (Schema::getForeignKeys($tableName) as $foreignKey) {
            if (in_array($column, $foreignKey['columns'], true)) {
                return;
            }
        }

        Schema::table($tableName, function (Blueprint $table) use ($column, $name, $referencedTable, $onDelete) {
            $foreignKey = $table->foreign($column, $name)->references('id')->on($referencedTable);
            if ($onDelete === 'null') {
                $foreignKey->nullOnDelete();
            } else {
                $foreignKey->cascadeOnDelete();
            }
        });
    }
};
