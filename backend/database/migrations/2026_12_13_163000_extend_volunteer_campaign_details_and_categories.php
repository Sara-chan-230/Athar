<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('volunteer_campaign_details', function (Blueprint $table) {
            $table->unsignedSmallInteger('volunteers_needed')->nullable()->after('campaign_id');
        });

        foreach ([
            ['name' => 'Environment', 'slug' => 'environment'],
            ['name' => 'Living Water', 'slug' => 'living-water'],
        ] as $category) {
            DB::table('campaign_categories')->updateOrInsert(
                ['slug' => $category['slug']],
                ['name' => $category['name'], 'created_at' => now(), 'updated_at' => now()],
            );
        }
    }

    public function down(): void
    {
        Schema::table('volunteer_campaign_details', function (Blueprint $table) {
            $table->dropColumn('volunteers_needed');
        });

        DB::table('campaign_categories')
            ->whereIn('slug', ['environment', 'living-water'])
            ->whereNotIn('id', DB::table('campaigns')->select('category_id'))
            ->delete();
    }
};
