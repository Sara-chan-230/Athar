<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        DB::transaction(function (): void {
            $roles = [
                'admin' => 'Administrator',
                'helper' => 'Helper',
                'beneficiary' => 'Beneficiary',
                'distributor' => 'Distributor',
            ];
            foreach ($roles as $name => $label) {
                DB::table('roles')->updateOrInsert(['name' => $name], [
                    'label' => $label,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            $regionId = DB::table('regions')->updateOrInsert(
                ['code' => 'MA-TOU'],
                ['name' => 'Tanger-Tétouan-Al Hoceïma', 'updated_at' => now(), 'created_at' => now()],
            );
            $regionId = DB::table('regions')->where('code', 'MA-TOU')->value('id');
            $cityId = DB::table('cities')->updateOrInsert(
                ['region_id' => $regionId, 'name' => 'Tangier'],
                ['latitude' => 35.759465, 'longitude' => -5.833954, 'updated_at' => now(), 'created_at' => now()],
            );
            $cityId = DB::table('cities')->where('region_id', $regionId)->where('name', 'Tangier')->value('id');

            $accounts = [
                ['admin.preview@athar.test', 'Younes Belkacem', 'admin'],
                ['distributor.preview@athar.test', 'Karim Zemmouri', 'distributor'],
                ['helper.preview@athar.test', 'Meryem El Idrissi', 'helper'],
                ['beneficiary.preview@athar.test', 'Amina El Idrissi', 'beneficiary'],
            ];

            $userIds = [];
            foreach ($accounts as [$email, $name, $roleName]) {
                $userId = DB::table('users')->updateOrInsert(
                    ['email' => $email],
                    [
                        'name' => $name,
                        'password' => Hash::make('preview'),
                        'phone' => '+212 600-000-000',
                        'city_id' => $cityId,
                        'status' => 'active',
                        'email_verified_at' => now(),
                        'updated_at' => now(),
                        'created_at' => now(),
                    ],
                );
                $userId = DB::table('users')->where('email', $email)->value('id');
                $roleId = DB::table('roles')->where('name', $roleName)->value('id');
                DB::table('role_user')->updateOrInsert(
                    ['role_id' => $roleId, 'user_id' => $userId],
                    ['updated_at' => now(), 'created_at' => now()],
                );
                $userIds[$roleName] = $userId;
            }

            $helperProfileId = DB::table('helper_profiles')->updateOrInsert(
                ['user_id' => $userIds['helper']],
                ['helper_type' => 'individual', 'bio' => 'Community helper and volunteer.', 'updated_at' => now(), 'created_at' => now()],
            );
            $helperProfileId = DB::table('helper_profiles')->where('user_id', $userIds['helper'])->value('id');

            $volunteerProfileId = DB::table('volunteer_profiles')->updateOrInsert(
                ['user_id' => $userIds['helper']],
                [
                    'city_id' => $cityId,
                    'date_of_birth' => '1998-04-12',
                    'gender' => 'female',
                    'address' => 'Hay Saada, Tangier',
                    'blood_type' => 'A+',
                    'emergency_contact_name' => 'Samira El Idrissi',
                    'emergency_contact_phone' => '+212 611-111-111',
                    'emergency_contact_relationship' => 'Sister',
                    'has_experience' => true,
                    'experience_description' => 'Community food distribution and school support.',
                    'availability' => 'both',
                    'preferred_time_slots' => json_encode(['Morning', 'Afternoon']),
                    'preferred_locations' => 'Tangier',
                    'preferred_categories' => json_encode(['Food Distribution', 'Community Support']),
                    'language_preferences' => json_encode(['Arabic', 'French']),
                    'max_travel_distance_km' => 25,
                    'has_transportation' => true,
                    'status' => 'approved',
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );
            $volunteerProfileId = DB::table('volunteer_profiles')->where('user_id', $userIds['helper'])->value('id');
            foreach (['Logistics', 'Communication'] as $skillName) {
                DB::table('skills')->updateOrInsert(
                    ['name' => $skillName],
                    ['updated_at' => now(), 'created_at' => now()],
                );
                DB::table('volunteer_skill')->updateOrInsert(
                    [
                        'volunteer_profile_id' => $volunteerProfileId,
                        'skill_id' => DB::table('skills')->where('name', $skillName)->value('id'),
                    ],
                    ['updated_at' => now(), 'created_at' => now()],
                );
            }
            foreach (['Arabic', 'French'] as $languageName) {
                DB::table('languages')->updateOrInsert(
                    ['name' => $languageName],
                    ['updated_at' => now(), 'created_at' => now()],
                );
                DB::table('volunteer_language')->updateOrInsert(
                    [
                        'volunteer_profile_id' => $volunteerProfileId,
                        'language_id' => DB::table('languages')->where('name', $languageName)->value('id'),
                    ],
                    ['updated_at' => now(), 'created_at' => now()],
                );
            }

            $beneficiaryProfileId = DB::table('beneficiary_profiles')->updateOrInsert(
                ['user_id' => $userIds['beneficiary']],
                [
                    'city_id' => $cityId,
                    'address' => 'Hay Saada, Rue 8, Tangier',
                    'household_size' => 5,
                    'situation' => 'Seasonal household income with school-age children.',
                    'national_id_masked' => '••••• 12',
                    'verification_status' => 'approved',
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );
            $beneficiaryProfileId = DB::table('beneficiary_profiles')->where('user_id', $userIds['beneficiary'])->value('id');

            $distributorProfileId = DB::table('distributor_profiles')->updateOrInsert(
                ['user_id' => $userIds['distributor']],
                [
                    'city_id' => $cityId,
                    'employee_id' => 'ATH-DIS-013',
                    'vehicle' => 'Utility van · 14-ATH-04',
                    'address' => 'Al Qods, Tangier',
                    'status' => 'active',
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );
            $distributorProfileId = DB::table('distributor_profiles')->where('user_id', $userIds['distributor'])->value('id');

            foreach (['Community', 'Education', 'Healthcare', 'Emergency Relief', 'Environment', 'Living Water'] as $name) {
                $slug = strtolower(str_replace(' ', '-', $name));
                DB::table('campaign_categories')->updateOrInsert(
                    ['slug' => $slug],
                    ['name' => $name, 'updated_at' => now(), 'created_at' => now()],
                );
            }

            foreach (['Food', 'Medical', 'Education', 'Housing', 'Livelihood'] as $name) {
                $slug = strtolower($name);
                DB::table('aid_categories')->updateOrInsert(
                    ['slug' => $slug],
                    ['name' => $name, 'updated_at' => now(), 'created_at' => now()],
                );
            }

            foreach (['Identity', 'Proof of Address', 'Medical', 'Certificate', 'Evidence Photo', 'Financial'] as $name) {
                $slug = strtolower(str_replace(' ', '-', $name));
                DB::table('document_categories')->updateOrInsert(
                    ['slug' => $slug],
                    ['name' => $name, 'updated_at' => now(), 'created_at' => now()],
                );
            }

            foreach (['Announcements', 'Campaign Updates', 'Volunteer Activities', 'Success Stories', 'Events'] as $name) {
                $slug = str_replace(' ', '_', strtolower($name));
                DB::table('community_categories')->updateOrInsert(
                    ['slug' => $slug],
                    ['name' => $name, 'updated_at' => now(), 'created_at' => now()],
                );
            }

            $communityCategoryId = DB::table('community_categories')->where('slug', 'campaign_updates')->value('id');
            DB::table('community_posts')->updateOrInsert(
                ['title' => 'Winter parcels are being prepared in Tangier'],
                [
                    'author_id' => $userIds['admin'],
                    'category_id' => $communityCategoryId,
                    'content' => 'The northern coordination point opened this week for the household parcel drive.',
                    'status' => 'published',
                    'featured' => true,
                    'published_at' => now(),
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );

            $campaignCategoryId = DB::table('campaign_categories')->where('slug', 'community')->value('id');
            DB::table('campaigns')->updateOrInsert(
                ['slug' => 'tangier-family-food-boxes'],
                [
                    'created_by' => $userIds['admin'],
                    'category_id' => $campaignCategoryId,
                    'city_id' => $cityId,
                    'title' => 'A little support. A fresh start.',
                    'summary' => 'Delivering weekly family food boxes and warm winter blankets across northern neighborhoods.',
                    'description' => 'Local stewards coordinate food and blanket distributions for verified households.',
                    'type' => 'financial',
                    'status' => 'active',
                    'cover_image_path' => '/images/volunteering.jpg',
                    'is_featured' => true,
                    'starts_at' => now()->subMonth(),
                    'ends_at' => now()->addMonths(2),
                    'published_at' => now()->subMonth(),
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );
            $campaignId = DB::table('campaigns')->where('slug', 'tangier-family-food-boxes')->value('id');
            DB::table('financial_campaign_details')->updateOrInsert(
                ['campaign_id' => $campaignId],
                ['goal_amount' => 300000, 'currency' => 'MAD', 'updated_at' => now(), 'created_at' => now()],
            );

            DB::table('donations')->updateOrInsert(
                ['reference' => 'ATH-DEMO-0001'],
                [
                    'campaign_id' => $campaignId,
                    'user_id' => $userIds['helper'],
                    'donor_name' => 'Meryem El Idrissi',
                    'donor_email' => 'helper.preview@athar.test',
                    'amount' => 500,
                    'currency' => 'MAD',
                    'method' => 'demo',
                    'status' => 'demo',
                    'is_anonymous' => false,
                    'message' => 'Demo contribution for the preview.',
                    'submitted_at' => now(),
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );

            $aidCategoryId = DB::table('aid_categories')->where('slug', 'food')->value('id');
            DB::table('aid_requests')->updateOrInsert(
                ['reference' => 'REQ-26-1001'],
                [
                    'beneficiary_profile_id' => $beneficiaryProfileId,
                    'category_id' => $aidCategoryId,
                    'assigned_admin_id' => $userIds['admin'],
                    'title' => 'Winter food support for household',
                    'assistance_type' => 'Monthly staple food basket',
                    'requested_quantity' => '1 monthly basket for 5 people',
                    'affected_people' => 5,
                    'amount_requested' => 1250,
                    'urgency' => 'high',
                    'status' => 'pending',
                    'summary' => 'Food staples while seasonal work is unavailable.',
                    'situation' => 'Our household has five members and seasonal income is paused.',
                    'why_needed' => 'A food basket would help cover basic meals.',
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );
            $aidRequestId = DB::table('aid_requests')->where('reference', 'REQ-26-1001')->value('id');

            DB::table('distributions')->updateOrInsert(
                ['reference' => 'DIST-26-905'],
                [
                    'created_by' => $userIds['admin'],
                    'distributor_id' => $distributorProfileId,
                    'aid_request_id' => $aidRequestId,
                    'region_id' => $regionId,
                    'city_id' => $cityId,
                    'title' => 'Winter Relief Packages',
                    'location' => 'Tangier Coordination Centre',
                    'recipient_label' => 'Verified Tangier households',
                    'scheduled_at' => now()->addDay(),
                    'status' => 'assigned',
                    'progress_percentage' => 15,
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );

            $volunteerCategoryId = DB::table('campaign_categories')->where('slug', 'education')->value('id');
            DB::table('campaigns')->updateOrInsert(
                ['slug' => 'fes-mobile-clinic-volunteers'],
                [
                    'created_by' => $userIds['admin'],
                    'category_id' => $volunteerCategoryId,
                    'city_id' => $cityId,
                    'title' => 'Mobile clinic field coordinators.',
                    'summary' => 'Support a mobile clinic and community health activities.',
                    'description' => 'Volunteers assist physicians and coordination staff during field sessions.',
                    'type' => 'volunteer',
                    'status' => 'active',
                    'is_featured' => false,
                    'starts_at' => now(),
                    'ends_at' => now()->addMonths(3),
                    'published_at' => now(),
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );
            $volunteerCampaignId = DB::table('campaigns')->where('slug', 'fes-mobile-clinic-volunteers')->value('id');
            DB::table('volunteer_campaign_details')->updateOrInsert(
                ['campaign_id' => $volunteerCampaignId],
                ['requirements' => 'Calm communication and clinic hygiene awareness.', 'minimum_age' => 18, 'minimum_interval_days' => 14, 'requires_approval' => true, 'updated_at' => now(), 'created_at' => now()],
            );
            DB::table('volunteer_sessions')->updateOrInsert(
                ['campaign_id' => $volunteerCampaignId, 'title' => 'Pediatric Caravan — Tangier District'],
                ['location' => 'Centre Social', 'city_id' => $cityId, 'starts_at' => now()->addMonth(), 'ends_at' => now()->addMonth()->addHours(7), 'capacity' => 12, 'status' => 'open', 'updated_at' => now(), 'created_at' => now()],
            );
        });
    }
}
