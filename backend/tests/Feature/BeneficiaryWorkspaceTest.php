<?php

namespace Tests\Feature;

use App\Models\BeneficiaryProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class BeneficiaryWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    public function test_beneficiary_workspace_reads_profile_requests_and_request_linked_distributions(): void
    {
        $this->seed();
        $beneficiary = User::where('email', 'beneficiary.preview@athar.test')->firstOrFail();

        $this->actingAs($beneficiary)
            ->getJson('/api/profile')
            ->assertOk()
            ->assertJsonPath('beneficiary_profile.verification_status', 'approved')
            ->assertJsonPath('beneficiary_profile.city.name', 'Tangier');

        $this->getJson('/api/beneficiary/aid-requests')
            ->assertOk()
            ->assertJsonFragment(['reference' => 'REQ-26-1001'])
            ->assertJsonPath('0.category.name', 'Food');

        $this->getJson('/api/beneficiary/distributions')
            ->assertOk()
            ->assertJsonFragment(['reference' => 'DIST-26-905'])
            ->assertJsonPath('0.aid_request.reference', 'REQ-26-1001');
    }

    public function test_beneficiary_can_update_profile_and_notification_preferences(): void
    {
        $this->seed();
        $beneficiary = User::where('email', 'beneficiary.preview@athar.test')->firstOrFail();
        $cityId = $beneficiary->city_id;

        $this->actingAs($beneficiary)
            ->putJson('/api/profile/beneficiary', [
                'name' => 'Updated Beneficiary',
                'phone' => '+212 611-222-333',
                'city_id' => $cityId,
                'address' => 'New neighborhood',
                'household_size' => 4,
                'situation' => 'Updated household details.',
            ])
            ->assertOk()
            ->assertJsonPath('city_id', $cityId)
            ->assertJsonPath('address', 'New neighborhood');

        $preferences = [
            'requestUpdates' => false,
            'distributionUpdates' => true,
            'communityUpdates' => true,
        ];
        $this->putJson('/api/profile/beneficiary/preferences', $preferences)
            ->assertOk()
            ->assertJson($preferences);

        $this->assertDatabaseHas('users', [
            'id' => $beneficiary->id,
            'name' => 'Updated Beneficiary',
            'phone' => '+212 611-222-333',
        ]);
        $this->assertDatabaseHas('beneficiary_profiles', [
            'user_id' => $beneficiary->id,
            'household_size' => 4,
            'address' => 'New neighborhood',
            'situation' => 'Updated household details.',
        ]);
    }

    public function test_beneficiary_can_submit_a_request_and_reply_with_documents(): void
    {
        $this->seed();
        Storage::fake('local');
        $beneficiary = User::where('email', 'beneficiary.preview@athar.test')->firstOrFail();
        $categoryId = DB::table('aid_categories')->where('slug', 'medical')->value('id');
        $documentCategoryId = DB::table('document_categories')->where('slug', 'medical')->value('id');

        $created = $this->actingAs($beneficiary)
            ->post('/api/beneficiary/aid-requests', [
                'category_id' => $categoryId,
                'title' => 'Prescription assistance',
                'assistance_type' => 'Medication',
                'requested_quantity' => 'One month of medication',
                'affected_people' => 2,
                'amount_requested' => 400,
                'urgency' => 'standard',
                'summary' => 'Help with a current prescription.',
                'situation' => 'A family member needs ongoing medication.',
                'why_needed' => 'The prescription is difficult to afford this month.',
                'document_category_id' => $documentCategoryId,
                'documents' => [UploadedFile::fake()->create('prescription.pdf', 20, 'application/pdf')],
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('status', 'pending')
            ->assertJsonPath('category.name', 'Medical')
            ->assertJsonCount(1, 'documents');

        $requestId = $created->json('id');
        $document = $created->json('documents.0');
        $this->assertDatabaseHas('aid_documents', [
            'id' => $document['id'],
            'aid_request_id' => $requestId,
            'category_id' => $documentCategoryId,
        ]);

        DB::table('aid_requests')->where('id', $requestId)->update(['status' => 'need_info']);
        $responseDocumentCategoryId = DB::table('document_categories')->where('slug', 'certificate')->value('id');

        $this->post("/api/beneficiary/aid-requests/{$requestId}/respond", [
            'message' => 'The updated certificate is attached.',
            'document_category_id' => $responseDocumentCategoryId,
            'documents' => [UploadedFile::fake()->create('certificate.pdf', 20, 'application/pdf')],
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonCount(2, 'documents')
            ->assertJsonPath('responses.0.message', 'The updated certificate is attached.');

        $this->assertDatabaseHas('aid_request_responses', [
            'aid_request_id' => $requestId,
            'beneficiary_profile_id' => $beneficiary->beneficiaryProfile->id,
            'message' => 'The updated certificate is attached.',
        ]);

        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $this->actingAs($admin)
            ->patchJson("/api/admin/aid-requests/{$requestId}/review", [
                'status' => 'in_review',
                'decision' => 'review resumed',
            ])
            ->assertOk();

        $notificationResponse = $this->actingAs($beneficiary)
            ->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonFragment(['title' => 'Your aid request was updated']);
        $notificationId = $notificationResponse->json('notifications.0.id');
        $this->postJson("/api/notifications/{$notificationId}/read")->assertOk();
        $readNotifications = $this->getJson('/api/notifications')->assertOk();
        $this->assertNotNull($readNotifications->json('notifications.0.read_at'));
    }

    public function test_beneficiary_cannot_respond_to_another_beneficiary_request(): void
    {
        $this->seed();
        $owner = User::where('email', 'beneficiary.preview@athar.test')->firstOrFail();
        $requestId = DB::table('aid_requests')->where('reference', 'REQ-26-1001')->value('id');
        DB::table('aid_requests')->where('id', $requestId)->update(['status' => 'need_info']);
        $other = User::factory()->create(['city_id' => $owner->city_id]);
        $beneficiaryRoleId = DB::table('roles')->where('name', 'beneficiary')->value('id');
        $other->roles()->attach($beneficiaryRoleId);
        BeneficiaryProfile::create([
            'user_id' => $other->id,
            'city_id' => $owner->city_id,
            'address' => '',
            'household_size' => 1,
            'situation' => '',
            'verification_status' => 'approved',
        ]);

        $this->actingAs($other)
            ->postJson("/api/beneficiary/aid-requests/{$requestId}/respond", ['message' => 'Unauthorized update.'])
            ->assertForbidden();

        $this->assertDatabaseMissing('aid_request_responses', [
            'aid_request_id' => $requestId,
            'message' => 'Unauthorized update.',
        ]);
    }
}
