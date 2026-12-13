<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Donation;
use App\Models\AidRequest;
use App\Models\VolunteerApplication;
use App\Models\VolunteerProfile;
use App\Models\VolunteerSession;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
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

    public function test_admin_can_mark_pending_aid_request_under_review_or_request_more_information(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $aidRequest = AidRequest::where('reference', 'REQ-26-1001')->firstOrFail();

        $this->actingAs($admin)
            ->patchJson("/api/admin/aid-requests/{$aidRequest->id}/review", [
                'status' => 'in_review',
                'decision' => 'in review',
            ])
            ->assertOk()
            ->assertJsonPath('status', 'in_review');

        $this->patchJson("/api/admin/aid-requests/{$aidRequest->id}/review", [
            'status' => 'need_info',
            'decision' => 'need info',
            'note' => 'Please provide an updated proof of address.',
        ])
            ->assertOk()
            ->assertJsonPath('status', 'need_info');

        $this->assertDatabaseHas('aid_request_status_histories', [
            'aid_request_id' => $aidRequest->id,
            'actor_id' => $admin->id,
            'previous_status' => 'in_review',
            'new_status' => 'need_info',
        ]);
    }

    public function test_approved_aid_request_cannot_be_rejected(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $aidRequest = AidRequest::where('reference', 'REQ-26-1001')->firstOrFail();
        $aidRequest->update(['status' => 'approved']);

        $this->actingAs($admin)
            ->patchJson("/api/admin/aid-requests/{$aidRequest->id}/review", [
                'status' => 'rejected',
                'decision' => 'rejected',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Invalid aid request transition from approved.');

        $this->assertDatabaseHas('aid_requests', [
            'id' => $aidRequest->id,
            'status' => 'approved',
        ]);
    }

    public function test_admin_donation_stats_are_aggregated_from_database_by_payment_status(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $campaignId = DB::table('campaigns')->where('slug', 'tangier-family-food-boxes')->value('id');
        $submittedAt = now();

        foreach ([
            ['reference' => 'TEST-COMPLETE-RECEIPT', 'status' => 'completed', 'amount' => 125, 'receipt_issued_at' => $submittedAt],
            ['reference' => 'TEST-COMPLETE-NO-RECEIPT', 'status' => 'completed', 'amount' => 75, 'receipt_issued_at' => null],
            ['reference' => 'TEST-PENDING', 'status' => 'pending', 'amount' => 40, 'receipt_issued_at' => null],
            ['reference' => 'TEST-REFUNDED', 'status' => 'refunded', 'amount' => 60, 'receipt_issued_at' => null],
        ] as $donation) {
            Donation::create([
                'campaign_id' => $campaignId,
                'reference' => $donation['reference'],
                'donor_name' => 'Test Donor',
                'donor_email' => 'donor@example.test',
                'amount' => $donation['amount'],
                'currency' => 'MAD',
                'method' => 'card',
                'status' => $donation['status'],
                'is_anonymous' => false,
                'submitted_at' => $submittedAt,
                'receipt_issued_at' => $donation['receipt_issued_at'],
            ]);
        }

        $this->actingAs($admin)
            ->getJson('/api/admin/donations/stats')
            ->assertOk()
            ->assertJson([
                'completedVolume' => 200,
                'completedCount' => 2,
                'receiptsReady' => 1,
                'pendingCount' => 1,
                'refundedCount' => 1,
                'demoCount' => 1,
                'demoVolume' => 500,
            ]);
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
            'volunteers_needed' => 15,
            'requirements' => 'Available on weekends.',
            'minimum_age' => 18,
            'minimum_interval_days' => 7,
            'requires_approval' => true,
        ])->assertCreated();

        $campaignId = $response->json('id');
        $this->assertDatabaseHas('campaigns', [
            'id' => $campaignId,
            'title' => 'Community learning spaces',
            'status' => 'draft',
        ]);
        $this->assertDatabaseHas('volunteer_campaign_details', [
            'campaign_id' => $campaignId,
            'volunteers_needed' => 15,
            'requirements' => 'Available on weekends.',
            'minimum_age' => 18,
            'minimum_interval_days' => 7,
            'requires_approval' => true,
        ]);
    }

    public function test_admin_can_upload_and_replace_campaign_image_and_video(): void
    {
        $this->seed();
        Storage::fake('public');
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $categoryId = DB::table('campaign_categories')->where('slug', 'community')->value('id');
        $fakeImage = fn (string $name) => UploadedFile::fake()->createWithContent(
            $name,
            base64_decode('R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs='),
        );

        $created = $this->actingAs($admin)->post('/api/admin/campaigns', [
            'category_id' => $categoryId,
            'city' => 'Rabat',
            'title' => 'Campaign media upload',
            'summary' => 'A campaign with uploaded media.',
            'description' => 'Campaign media should be stored and replaceable.',
            'type' => 'volunteer',
            'status' => 'active',
            'volunteers_needed' => 12,
            'requirements' => 'Weekend availability.',
            'requires_approval' => '1',
            'cover_image' => $fakeImage('cover.gif'),
            'cover_video' => UploadedFile::fake()->create('intro.mp4', 100, 'video/mp4'),
        ], ['Accept' => 'application/json'])->assertCreated();

        $campaignId = $created->json('id');
        $oldImage = $created->json('cover_image_path');
        $oldVideo = $created->json('cover_video_path');
        Storage::disk('public')->assertExists($oldImage);
        Storage::disk('public')->assertExists($oldVideo);

        $updated = $this->post("/api/admin/campaigns/{$campaignId}", [
            '_method' => 'PATCH',
            'requires_approval' => '0',
            'cover_image' => $fakeImage('replacement.gif'),
            'cover_video' => UploadedFile::fake()->create('replacement.mp4', 100, 'video/mp4'),
        ], ['Accept' => 'application/json'])->assertOk();

        Storage::disk('public')->assertMissing($oldImage);
        Storage::disk('public')->assertMissing($oldVideo);
        Storage::disk('public')->assertExists($updated->json('cover_image_path'));
        Storage::disk('public')->assertExists($updated->json('cover_video_path'));
        $this->assertDatabaseHas('volunteer_campaign_details', [
            'campaign_id' => $campaignId,
            'requires_approval' => false,
        ]);
        $publicCampaign = collect($this->getJson('/api/campaigns')->assertOk()->json())
            ->firstWhere('id', (string) $campaignId);
        $this->assertStringEndsWith('/storage/'.$updated->json('cover_image_path'), $publicCampaign['imagePath']);
        $this->assertStringEndsWith('/storage/'.$updated->json('cover_video_path'), $publicCampaign['videoPath']);
    }

    public function test_active_volunteer_campaign_exposes_its_target_to_the_public_api(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $categoryId = DB::table('campaign_categories')->where('slug', 'community')->value('id');

        $this->actingAs($admin)
            ->postJson('/api/admin/campaigns', [
                'category_id' => $categoryId,
                'city' => 'Tangier',
                'title' => 'Community meal volunteers',
                'summary' => 'Coordinate meal deliveries.',
                'description' => 'Help prepare and distribute meals to local families.',
                'type' => 'volunteer',
                'status' => 'active',
                'volunteers_needed' => 24,
                'requirements' => 'Weekend availability and food safety training.',
                'minimum_age' => 18,
                'minimum_interval_days' => 7,
                'requires_approval' => true,
            ])->assertCreated();

        $response = $this->getJson('/api/campaigns')->assertOk();
        $campaign = collect($response->json())->firstWhere('title', 'Community meal volunteers');

        $this->assertSame(24, $campaign['volunteersNeeded']);
        $this->assertSame('Weekend availability and food safety training.', $campaign['requirements']);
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

    public function test_admin_can_load_volunteer_profiles_with_their_city(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();

        $this->actingAs($admin)
            ->getJson('/api/admin/volunteers')
            ->assertOk()
            ->assertJsonPath('data.0.city.name', 'Tangier');
    }
}
