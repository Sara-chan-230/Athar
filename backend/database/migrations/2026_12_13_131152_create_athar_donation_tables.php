<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('donations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('reference')->unique();
            $table->string('transaction_reference')->nullable();
            $table->string('receipt_number')->nullable()->unique();
            $table->string('donor_name');
            $table->string('donor_email');
            $table->string('donor_phone', 30)->nullable();
            $table->string('donor_city')->nullable();
            $table->decimal('amount', 12, 2);
            $table->string('currency', 3)->default('MAD');
            $table->string('method', 20)->default('demo');
            $table->string('status', 20)->default('demo')->index();
            $table->boolean('is_anonymous')->default(false);
            $table->text('message')->nullable();
            $table->timestamp('submitted_at');
            $table->timestamp('refunded_at')->nullable();
            $table->timestamp('receipt_issued_at')->nullable();
            $table->timestamps();
            $table->index(['campaign_id', 'status']);
            $table->index(['user_id', 'submitted_at']);
        });

        Schema::create('donation_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('donation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('previous_status', 20)->nullable();
            $table->string('new_status', 20);
            $table->text('reason')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('donation_status_histories');
        Schema::dropIfExists('donations');
    }
};
