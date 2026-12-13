<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\VolunteerApplication;
use App\Models\VolunteerProfile;
use App\Models\VolunteerSession;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AdminWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_settings_are_persisted(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $settings = [
            'platformName' => 'Athar Foundation',
            'contactEmail' => 'support@example.test',
            'contactPhone' => '+212 500-000-000',
            'hqAddress' => 'Rabat, Morocco',
            'receiptThankYou' => 'Thank you for supporting our work.',
            'notifyCriticalAid' => true,
            'notifyModeration' => false,
        ];

        $this->actingAs($admin)
            ->putJson('/api/admin/settings', $settings)
            ->assertOk()
            ->assertJson($settings);

        $this->getJson('/api/admin/settings')
            ->assertOk()
            ->assertJson($settings);
    }

    public function test_admin_can_create_a_database_campaign_with_its_details(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $categoryId = DB::table('campaign_categories')->where('slug', 'community')->value('id');

        $response = $this->actingAs($admin)->postJson('/api/admin/campaigns', [
            'category_id' => $categoryId,
            'city' => 'Rabat',
            'title' => 'Community learning spaces',
            'summary' => 'Support learning spaces.',
            'description' => 'Support community-led learning spaces.',
            'type' => 'volunteer',
            'status' => 'draft',
            'requirements' => 'Available on weekends.',
        ])->assertCreated();

        $campaignId = $response->json('id');
        $this->assertDatabaseHas('campaigns', [
            'id' => $campaignId,
            'title' => 'Community learning spaces',
            'status' => 'draft',
        ]);
        $this->assertDatabaseHas('volunteer_campaign_details', [
            'campaign_id' => $campaignId,
            'requirements' => 'Available on weekends.',
        ]);
    }

    public function test_application_review_records_a_status_history(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $profile = VolunteerProfile::where('status', 'approved')->firstOrFail();
        $session = VolunteerSession::firstOrFail();
        $application = VolunteerApplication::create([
            'volunteer_profile_id' => $profile->id,
            'session_id' => $session->id,
            'status' => 'pending',
            'attendance_status' => 'pending',
            'motivation' => 'I want to help.',
            'applied_at' => now(),
        ]);

        $this->actingAs($admin)
            ->patchJson("/api/admin/volunteer-applications/{$application->id}/review", [
                'status' => 'approved',
            ])
            ->assertOk()
            ->assertJsonPath('status', 'approved');

        $this->assertDatabaseHas('volunteer_application_status_histories', [
            'volunteer_application_id' => $application->id,
            'actor_id' => $admin->id,
            'previous_status' => 'pending',
            'new_status' => 'approved',
        ]);
    }
}
