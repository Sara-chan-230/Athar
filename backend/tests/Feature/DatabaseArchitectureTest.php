<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DatabaseArchitectureTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeded_database_contains_complete_connected_profiles(): void
    {
        $this->seed();

        $this->assertDatabaseHas('users', ['email' => 'helper.preview@athar.test']);
        $this->assertDatabaseHas('helper_profiles', [
            'user_id' => DB::table('users')->where('email', 'helper.preview@athar.test')->value('id'),
        ]);
        $this->assertDatabaseHas('volunteer_profiles', [
            'status' => 'approved',
        ]);
        $this->assertDatabaseHas('campaigns', ['status' => 'active', 'type' => 'financial']);
        $this->assertDatabaseHas('donations', ['status' => 'demo', 'reference' => 'ATH-DEMO-0001']);
        $this->assertDatabaseHas('aid_requests', ['status' => 'pending']);
        $this->assertDatabaseHas('distributions', ['status' => 'assigned']);
    }

    public function test_campaign_api_returns_active_database_records(): void
    {
        $this->seed();

        $this->getJson('/api/campaigns')
            ->assertOk()
            ->assertJsonFragment(['title' => 'A little support. A fresh start.'])
            ->assertJsonFragment(['currency' => 'MAD']);
    }

    public function test_csrf_cookie_allows_the_frontend_origin(): void
    {
        $this->withHeader('Origin', 'http://localhost:5173')
            ->get('/sanctum/csrf-cookie')
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
            ->assertHeader('Access-Control-Allow-Credentials', 'true');
    }

    public function test_seed_is_idempotent(): void
    {
        $this->seed();
        $this->seed();

        $this->assertSame(
            1,
            DB::table('users')->where('email', 'helper.preview@athar.test')->count(),
        );
        $this->assertSame(
            1,
            DB::table('donations')->where('reference', 'ATH-DEMO-0001')->count(),
        );
    }

    public function test_public_login_and_profile_session_work(): void
    {
        $this->seed();

        $this->postJson('/api/login', [
            'email' => 'helper.preview@athar.test',
            'password' => 'preview',
        ])->assertOk()->assertJsonFragment(['role' => 'helper']);

        $this->getJson('/api/profile')
            ->assertOk()
            ->assertJsonFragment(['email' => 'helper.preview@athar.test']);
    }

    public function test_helper_registration_creates_an_account_and_profile(): void
    {
        $this->postJson('/api/register', [
            'role' => 'helper',
            'full_name' => 'Test Helper',
            'email' => 'new-helper@example.test',
            'password' => 'secure-password-123',
            'phone' => '+212600000000',
            'city' => 'Rabat',
            'helper_type' => 'individual',
        ])->assertCreated()
            ->assertJsonPath('user.email', 'new-helper@example.test')
            ->assertJsonPath('user.role', 'helper');

        $userId = DB::table('users')->where('email', 'new-helper@example.test')->value('id');
        $this->assertDatabaseHas('helper_profiles', [
            'user_id' => $userId,
            'helper_type' => 'individual',
        ]);
    }

    public function test_internal_login_rejects_public_helper_role(): void
    {
        $this->seed();

        $this->postJson('/api/internal/login', [
            'email' => 'helper.preview@athar.test',
            'password' => 'preview',
        ])->assertForbidden();
    }

    public function test_admin_dashboard_is_role_protected(): void
    {
        $this->seed();
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
    }
}
