<?php

namespace Tests\Feature;

use App\Models\Distribution;
use App\Models\DistributorProfile;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DistributorWorkspaceTest extends TestCase
{
    use RefreshDatabase;

    public function test_distributor_can_progress_an_assigned_delivery_and_submit_quantities_and_proof(): void
    {
        $this->seed();
        Storage::fake('local');
        $distributor = User::where('email', 'distributor.preview@athar.test')->firstOrFail();
        $distribution = Distribution::where('reference', 'DIST-26-905')->firstOrFail();
        $item = $distribution->items()->create([
            'name' => 'Food packages',
            'unit' => 'packages',
            'expected_quantity' => 10,
            'delivered_quantity' => 0,
        ]);

        $this->actingAs($distributor)
            ->getJson('/api/distributor/distributions')
            ->assertOk()
            ->assertJsonFragment(['reference' => $distribution->reference]);

        $this->patchJson("/api/distributor/distributions/{$distribution->id}/status", ['status' => 'accepted'])
            ->assertOk()
            ->assertJsonPath('status', 'accepted');
        $this->patchJson("/api/distributor/distributions/{$distribution->id}/status", ['status' => 'picked_up'])
            ->assertOk()
            ->assertJsonPath('status', 'picked_up');
        $this->patchJson("/api/distributor/distributions/{$distribution->id}/status", ['status' => 'in_progress'])
            ->assertOk()
            ->assertJsonPath('status', 'in_progress');

        $this->patchJson("/api/distributor/distributions/{$distribution->id}/items", [
            'items' => [['id' => $item->id, 'delivered_quantity' => 11]],
        ])->assertUnprocessable();
        $this->patchJson("/api/distributor/distributions/{$distribution->id}/items", [
            'items' => [['id' => $item->id, 'delivered_quantity' => 8]],
        ])->assertOk();

        $proofResponse = $this->postJson("/api/distributor/distributions/{$distribution->id}/proof", [
            'proof' => UploadedFile::fake()->create('delivery-proof.pdf', 100, 'application/pdf'),
            'note' => 'Delivered to the coordination point.',
        ])->assertOk()->assertJsonPath('status', 'awaiting_validation');
        $proofId = $proofResponse->json('proofs.0.id');

        $this->get("/api/distributor/distributions/{$distribution->id}/proofs/{$proofId}")
            ->assertOk();
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $this->actingAs($admin)
            ->get("/api/admin/distributions/{$distribution->id}/proofs/{$proofId}")
            ->assertOk()
            ->assertHeader('content-type', 'application/pdf');

        $this->assertDatabaseHas('distribution_items', [
            'id' => $item->id,
            'delivered_quantity' => 8,
        ]);
        $this->assertDatabaseHas('distribution_status_histories', [
            'distribution_id' => $distribution->id,
            'new_status' => 'awaiting_validation',
        ]);
        $this->assertDatabaseHas('distribution_proofs', [
            'distribution_id' => $distribution->id,
            'uploaded_by' => $distributor->id,
        ]);
    }

    public function test_distributor_profile_preferences_and_password_are_persisted(): void
    {
        $this->seed();
        $distributor = User::where('email', 'distributor.preview@athar.test')->firstOrFail();
        $profile = $distributor->distributorProfile;
        $cityId = $profile->city_id;

        $this->actingAs($distributor)
            ->patchJson('/api/profile', [
                'name' => 'Karim Updated',
                'email' => 'karim.updated@athar.test',
                'phone' => '+212 600-111-222',
            ])
            ->assertOk();
        $this->putJson('/api/profile/distributor', [
            'city_id' => $cityId,
            'address' => 'Updated delivery address',
        ])->assertOk();

        $preferences = [
            'deliveryAssignments' => false,
            'scheduleChanges' => true,
            'issueResponses' => false,
            'validationUpdates' => true,
        ];
        $this->putJson('/api/profile/distributor/preferences', $preferences)
            ->assertOk()
            ->assertExactJson($preferences);

        $this->patchJson('/api/profile/password', [
            'current_password' => 'preview',
            'password' => 'strong-new-password',
            'password_confirmation' => 'strong-new-password',
        ])->assertOk();

        $this->assertDatabaseHas('users', [
            'id' => $distributor->id,
            'name' => 'Karim Updated',
            'email' => 'karim.updated@athar.test',
            'phone' => '+212 600-111-222',
        ]);
        $this->assertSame($preferences, $distributor->fresh()->notification_preferences);
        $this->assertTrue(Hash::check('strong-new-password', $distributor->fresh()->password));
        $this->assertSame('Updated delivery address', $profile->fresh()->address);
    }

    public function test_distributor_cannot_change_a_delivery_assigned_to_another_account(): void
    {
        $this->seed();
        $distribution = Distribution::where('reference', 'DIST-26-905')->firstOrFail();
        $role = Role::where('name', 'distributor')->firstOrFail();
        $otherUser = User::create([
            'name' => 'Other Distributor',
            'email' => 'other.distributor@athar.test',
            'password' => 'preview-password',
        ]);
        $otherUser->roles()->attach($role);
        DistributorProfile::create([
            'user_id' => $otherUser->id,
            'employee_id' => 'ATH-DIS-999',
            'status' => 'active',
        ]);

        $this->actingAs($otherUser)
            ->patchJson("/api/distributor/distributions/{$distribution->id}/status", ['status' => 'accepted'])
            ->assertForbidden();

        $this->assertDatabaseHas('distributions', [
            'id' => $distribution->id,
            'status' => 'assigned',
        ]);
    }

    public function test_admin_assignment_creates_a_database_notification_for_the_distributor(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $distributor = User::where('email', 'distributor.preview@athar.test')->firstOrFail();
        $distribution = Distribution::create([
            'created_by' => $admin->id,
            'reference' => 'DIST-26-999',
            'title' => 'Community food delivery',
            'location' => 'Tangier Community Centre',
            'recipient_label' => 'Local families',
            'scheduled_at' => now()->addDay(),
            'status' => 'pending',
            'progress_percentage' => 5,
        ]);

        $this->actingAs($admin)
            ->patchJson("/api/admin/distributions/{$distribution->id}", [
                'distributor_user_id' => $distributor->id,
            ])
            ->assertOk()
            ->assertJsonPath('status', 'assigned');

        $notificationResponse = $this->actingAs($distributor)
            ->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('notifications.0.data.title', 'New distribution assignment')
            ->assertJsonPath('unread_count', 1);
        $notificationId = $notificationResponse->json('notifications.0.id');

        $this->postJson("/api/notifications/{$notificationId}/read")->assertOk();
        $readNotifications = $this->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 0);
        $this->assertNotNull($readNotifications->json('notifications.0.read_at'));
    }

    public function test_distribution_created_by_admin_is_returned_to_the_assigned_distributor(): void
    {
        $this->seed();
        $admin = User::where('email', 'admin.preview@athar.test')->firstOrFail();
        $distributor = User::where('email', 'distributor.preview@athar.test')->firstOrFail();

        $created = $this->actingAs($admin)
            ->postJson('/api/admin/distributions', [
                'distributor_id' => $distributor->distributorProfile->id,
                'region' => 'Tangier-Tetouan-Al Hoceima',
                'title' => 'Assigned aid delivery',
                'location' => 'Tangier Community Centre',
                'recipient_label' => 'Local families',
                'beneficiary_count' => 4,
                'scheduled_at' => now()->addDay()->toIso8601String(),
                'items' => [
                    ['name' => 'Food packages', 'expected_quantity' => 12],
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('status', 'assigned');

        $assigned = $this->actingAs($distributor)
            ->getJson('/api/distributor/distributions')
            ->assertOk()
            ->assertJsonFragment([
                'id' => $created->json('id'),
                'reference' => $created->json('reference'),
                'title' => 'Assigned aid delivery',
            ]);

        $this->assertIsArray($assigned->json());
    }
}
