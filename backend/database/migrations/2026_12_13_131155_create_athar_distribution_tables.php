<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('distributions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('distributor_id')->nullable()->constrained('distributor_profiles')->nullOnDelete();
            $table->foreignId('beneficiary_profile_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('campaign_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('aid_request_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('region_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('city_id')->nullable()->constrained()->nullOnDelete();
            $table->string('reference')->unique();
            $table->string('title');
            $table->string('location');
            $table->string('recipient_label');
            $table->timestamp('scheduled_at');
            $table->string('status', 30)->default('pending')->index();
            $table->unsignedTinyInteger('progress_percentage')->nullable();
            $table->text('note')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['distributor_id', 'status']);
        });

        Schema::create('distribution_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('distribution_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('unit', 30)->default('units');
            $table->unsignedInteger('expected_quantity');
            $table->unsignedInteger('delivered_quantity')->default(0);
            $table->timestamps();
        });

        Schema::create('distribution_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('distribution_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('previous_status', 30)->nullable();
            $table->string('new_status', 30);
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('distribution_proofs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('distribution_id')->constrained()->cascadeOnDelete();
            $table->foreignId('uploaded_by')->constrained('users')->cascadeOnDelete();
            $table->string('original_name');
            $table->string('stored_path');
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('file_size');
            $table->string('proof_type', 30)->default('delivery');
            $table->timestamps();
        });

        Schema::create('distribution_validations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('distribution_id')->constrained()->cascadeOnDelete();
            $table->foreignId('validated_by')->constrained('users')->restrictOnDelete();
            $table->string('status', 30)->default('pending');
            $table->text('note')->nullable();
            $table->timestamps();
            $table->index(['distribution_id', 'status']);
        });

        Schema::create('distribution_issues', function (Blueprint $table) {
            $table->id();
            $table->foreignId('distribution_id')->constrained()->cascadeOnDelete();
            $table->foreignId('reported_by')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('description');
            $table->string('status', 20)->default('open')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['distribution_issues', 'distribution_validations', 'distribution_proofs', 'distribution_status_histories', 'distribution_items', 'distributions'] as $tableName) {
            Schema::dropIfExists($tableName);
        }
    }
};
