<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('category_id')->constrained('campaign_categories')->restrictOnDelete();
            $table->foreignId('city_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title');
            $table->string('slug')->unique();
            $table->string('summary', 500);
            $table->text('description');
            $table->string('type', 20);
            $table->string('status', 20)->default('draft')->index();
            $table->string('cover_image_path')->nullable();
            $table->string('cover_alt')->nullable();
            $table->string('cover_video_path')->nullable();
            $table->boolean('is_featured')->default(false);
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamp('ended_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['type', 'status']);
        });

        Schema::create('financial_campaign_details', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->unique()->constrained()->cascadeOnDelete();
            $table->decimal('goal_amount', 12, 2);
            $table->string('currency', 3)->default('MAD');
            $table->timestamps();
        });

        Schema::create('volunteer_campaign_details', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->unique()->constrained()->cascadeOnDelete();
            $table->text('requirements')->nullable();
            $table->unsignedSmallInteger('minimum_age')->nullable();
            $table->unsignedSmallInteger('minimum_interval_days')->nullable();
            $table->boolean('requires_approval')->default(true);
            $table->timestamps();
        });

        Schema::create('campaign_status_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('previous_status', 20)->nullable();
            $table->string('new_status', 20);
            $table->text('reason')->nullable();
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('campaign_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained()->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('type', 30);
            $table->string('label', 255);
            $table->timestamps();
            $table->index(['campaign_id', 'created_at']);
        });
    }

    public function down(): void
    {
        foreach (['campaign_events', 'campaign_status_histories', 'volunteer_campaign_details', 'financial_campaign_details', 'campaigns'] as $tableName) {
            Schema::dropIfExists($tableName);
        }
    }
};
