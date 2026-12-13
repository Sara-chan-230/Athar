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
        Schema::table('volunteer_profiles', function (Blueprint $table) {
            $table->json('preferred_categories')->nullable()->after('preferred_locations');
            $table->string('other_category')->nullable()->after('preferred_categories');
            $table->json('language_preferences')->nullable()->after('other_category');
            $table->string('other_skill')->nullable()->after('languages');
            $table->string('other_language')->nullable()->after('other_skill');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('volunteer_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'preferred_categories',
                'other_category',
                'language_preferences',
                'other_skill',
                'other_language',
            ]);
        });
    }
};
