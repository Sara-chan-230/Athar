<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\User;
use App\Models\VolunteerApplication;
use App\Models\VolunteerSession;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class HelperWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    public function test_helper_profile_and_volunteer_draft_are_persisted(): void
    {
        $this->seed();
        $helper = User::where('email', 'helper.preview@athar.test')->firstOrFail();
        $cityId = $helper->city_id;

        $this->actingAs($helper)
            ->getJson('/api/helper/donations')
            ->assertOk()
            ->assertJsonFragment(['reference' => 'ATH-DEMO-0001']);

        $this->actingAs($helper)
            ->patchJson('/api/profile', [
                'name' => 'Updated Helper',
                'city_id' => $cityId,
            ])
            ->assertOk()
            ->assertJsonPath('name', 'Updated Helper');

        $this->putJson('/api/profile/helper', ['bio' => 'Available for local support.'])
            ->assertOk()
            ->assertJsonPath('bio', 'Available for local support.');

        $this->putJson('/api/profile/volunteer', [
            'submit' => false,
            'address' => 'New neighborhood',
            'skills' => ['Logistics'],
            'languages' => ['French'],
        ])
            ->assertOk()
            ->assertJsonPath('status', 'in_progress');

        $this->assertDatabaseHas('users', ['id' => $helper->id, 'name' => 'Updated Helper']);
        $this->assertDatabaseHas('helper_profiles', ['user_id' => $helper->id, 'bio' => 'Available for local support.']);
        $this->assertDatabaseHas('volunteer_profiles', [
            'user_id' => $helper->id,
            'address' => 'New neighborhood',
            'status' => 'in_progress',
        ]);
        $this->assertDatabaseHas('volunteer_skill', [
            'volunteer_profile_id' => $helper->volunteerProfile->id,
        ]);

        $this->getJson('/api/profile')
            ->assertOk()
            ->assertJsonPath('user.name', 'Updated Helper')
            ->assertJsonPath('helper_profile.bio', 'Available for local support.')
            ->assertJsonPath('volunteer_profile.status', 'in_progress');

        $this->putJson('/api/profile/volunteer', [
            'submit' => true,
            'date_of_birth' => '1998-04-12',
            'city_id' => $cityId,
            'emergency_contact_name' => 'Samira',
            'emergency_contact_phone' => '+212 611-111-111',
            'emergency_contact_relationship' => 'Sister',
            'has_experience' => false,
            'availability' => 'both',
            'preferred_time_slots' => ['Morning'],
            'preferred_categories' => ['Other'],
            'other_category' => 'Community outreach',
            'skills' => ['Other'],
            'other_skill' => 'Sign language',
            'languages' => ['Other'],
            'other_language' => 'Amazigh',
        ])
            ->assertCreated()
            ->assertJsonPath('status', 'pending_review');

        $this->assertDatabaseHas('volunteer_profiles', [
            'user_id' => $helper->id,
            'status' => 'pending_review',
            'other_category' => 'Community outreach',
            'other_skill' => 'Sign language',
            'other_language' => 'Amazigh',
        ]);
    }

    public function test_helper_avatar_is_stored_and_profile_preferences_are_persisted(): void
    {
        $this->seed();
        Storage::fake('public');
        $helper = User::where('email', 'helper.preview@athar.test')->firstOrFail();
        $image = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jUx8AAAAASUVORK5CYII=');
        $this->assertIsString($image);

        $avatarResponse = $this->actingAs($helper)
            ->post('/api/profile/avatar', ['avatar' => UploadedFile::fake()->createWithContent('helper.png', $image)])
            ->assertOk();

        $path = $avatarResponse->json('avatar_path');
        $this->assertNotNull($path);
        $this->assertStringStartsWith('avatars/', $path);
        $helper->refresh();
        Storage::disk('public')->assertExists($path);

        $preferences = [
            'campaignUpdates' => false,
            'volunteerReminders' => true,
            'monthlySummary' => true,
            'language' => 'Français',
        ];
        $this->putJson('/api/profile/helper/preferences', $preferences)
            ->assertOk()
            ->assertJson($preferences);
        $this->assertSame($preferences, $helper->fresh()->notification_preferences);
    }

    public function test_helper_can_submit_and_cancel_an_upcoming_session_request(): void
    {
        $this->seed();
        $helper = User::where('email', 'helper.preview@athar.test')->firstOrFail();
        $campaign = Campaign::where('slug', 'fes-mobile-clinic-volunteers')->firstOrFail();
        $session = VolunteerSession::create([
            'campaign_id' => $campaign->id,
            'title' => 'Test volunteer session',
            'location' => 'Community center',
            'city_id' => $helper->city_id,
            'starts_at' => now()->addDays(3),
            'ends_at' => now()->addDays(3)->addHours(4),
            'capacity' => 4,
            'status' => 'open',
        ]);

        $response = $this->actingAs($helper)
            ->postJson('/api/volunteers', [
                'campaignId' => $campaign->id,
                'sessionId' => $session->id,
            ])
            ->assertCreated()
            ->assertJsonPath('application.status', 'pending');

        $applicationId = $response->json('application.id');
        $this->getJson('/api/helper/participations')
            ->assertOk()
            ->assertJsonFragment(['id' => $applicationId]);

        $this->deleteJson("/api/helper/participations/{$applicationId}")
            ->assertOk()
            ->assertJsonPath('application.status', 'cancelled');

        $this->assertDatabaseHas('volunteer_applications', [
            'id' => $applicationId,
            'status' => 'cancelled',
        ]);
        $this->assertDatabaseHas('volunteer_application_status_histories', [
            'volunteer_application_id' => $applicationId,
            'previous_status' => 'pending',
            'new_status' => 'cancelled',
        ]);
    }

    public function test_helper_cannot_request_a_session_without_an_approved_volunteer_profile(): void
    {
        $this->seed();
        $helper = User::where('email', 'helper.preview@athar.test')->firstOrFail();
        $helper->volunteerProfile()->update(['status' => 'pending_review']);
        $campaign = Campaign::where('slug', 'fes-mobile-clinic-volunteers')->firstOrFail();
        $session = VolunteerSession::create([
            'campaign_id' => $campaign->id,
            'title' => 'Pending profile test session',
            'location' => 'Community center',
            'city_id' => $helper->city_id,
            'starts_at' => now()->addDays(3),
            'ends_at' => now()->addDays(3)->addHours(4),
            'capacity' => 4,
            'status' => 'open',
        ]);

        $this->actingAs($helper)
            ->postJson('/api/volunteers', [
                'campaignId' => $campaign->id,
                'sessionId' => $session->id,
            ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'An approved volunteer profile is required to request a session.');

        $this->assertSame(0, VolunteerApplication::where('session_id', $session->id)->count());
    }
}
