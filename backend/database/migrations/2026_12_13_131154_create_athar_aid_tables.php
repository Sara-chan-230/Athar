<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('aid_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('beneficiary_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->constrained('aid_categories')->restrictOnDelete();
            $table->foreignId('assigned_admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('reference')->unique();
            $table->string('title');
            $table->string('assistance_type');
            $table->string('requested_quantity');
            $table->unsignedSmallInteger('affected_people')->nullable();
            $table->decimal('amount_requested', 12, 2)->nullable();
            $table->string('urgency', 20)->default('standard')->index();
            $table->string('status', 20)->default('pending')->index();
            $table->text('summary');
            $table->text('situation');
            $table->text('why_needed');
            $table->text('additional_information')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['category_id', 'status']);
        });

        Schema::create('aid_request_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('aid_request_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('previous_status', 20)->nullable();
            $table->string('new_status', 20);
            $table->string('decision', 100)->nullable();
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('aid_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('aid_request_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->constrained('document_categories')->restrictOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('original_name');
            $table->string('stored_path');
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('file_size');
            $table->timestamp('uploaded_at');
            $table->timestamp('verified_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['aid_request_id', 'category_id']);
        });

        Schema::create('aid_request_responses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('aid_request_id')->constrained()->cascadeOnDelete();
            $table->foreignId('beneficiary_profile_id')->constrained()->cascadeOnDelete();
            $table->text('message')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('aid_request_responses');
        Schema::dropIfExists('aid_documents');
        Schema::dropIfExists('aid_request_status_histories');
        Schema::dropIfExists('aid_requests');
    }
};
