<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\CommunityPost;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CampaignCommunityDonationTest extends TestCase
{
    use RefreshDatabase;

    public function test_beneficiaries_cannot_submit_donations(): void
    {
        $this->seed();

        $beneficiary = User::where('email', 'beneficiary.preview@athar.test')->firstOrFail();
        $campaignId = Campaign::where('type', 'financial')->value('id');
        $donationsBefore = \DB::table('donations')->count();

        $this->actingAs($beneficiary)
            ->postJson('/api/donations', [
                'campaignId' => $campaignId,
                'amount' => 100,
                'donorName' => 'Beneficiary',
                'donorEmail' => $beneficiary->email,
            ])
            ->assertForbidden();

        $this->assertSame($donationsBefore, \DB::table('donations')->count());
    }

    public function test_helper_donation_is_saved_with_submitted_details_and_receipt(): void
    {
        $this->seed();

        $helper = User::where('email', 'helper.preview@athar.test')->firstOrFail();
        $campaignId = Campaign::where('type', 'financial')->value('id');

        $response = $this->actingAs($helper)
            ->postJson('/api/donations', [
                'campaignId' => $campaignId,
                'amount' => 125,
                'donorName' => 'Anonymous',
                'donorEmail' => $helper->email,
                'donorPhone' => '+212600000000',
                'donorCity' => 'Rabat',
                'isAnonymous' => true,
                'message' => 'For the families.',
            ])
            ->assertCreated()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('donation.donor_city', 'Rabat')
            ->assertJsonPath('donation.is_anonymous', true)
            ->assertJsonPath('donation.message', 'For the families.');
        $this->assertStringStartsWith('RCP-', $response->json('donation.receipt_number'));

        $this->assertDatabaseHas('donations', [
            'user_id' => $helper->id,
            'donor_phone' => '+212600000000',
            'donor_city' => 'Rabat',
            'is_anonymous' => true,
            'message' => 'For the families.',
        ]);
    }

    public function test_community_feed_and_interactions_use_persisted_records(): void
    {
        $this->seed();

        $post = CommunityPost::where('title', 'Winter parcels are being prepared in Tangier')->firstOrFail();
        $helper = User::where('email', 'helper.preview@athar.test')->firstOrFail();
        $post->author()->update(['avatar_path' => 'avatars/community-author.jpg']);
        $helper->update(['avatar_path' => 'avatars/community-helper.jpg']);

        $this->getJson('/api/community/posts?category=campaign_updates')
            ->assertOk()
            ->assertJsonFragment(['title' => $post->title]);
        $postResponse = $this->getJson("/api/community/posts/{$post->id}")
            ->assertOk()
            ->assertJsonPath('data.author.name', $post->author->name);
        $this->assertStringContainsString('avatars/community-author.jpg', $postResponse->json('data.author.avatar'));

        $this->actingAs($helper)
            ->postJson("/api/community/posts/{$post->id}/like")
            ->assertOk()
            ->assertJsonPath('likes_count', 1)
            ->assertJsonPath('is_liked', true);

        $this->actingAs($helper)
            ->postJson("/api/community/posts/{$post->id}/comments", [
                'content' => 'Thank you for the update.',
            ])
            ->assertCreated()
            ->assertJsonPath('comment.content', 'Thank you for the update.');

        $commentResponse = $this->getJson("/api/community/posts/{$post->id}")->assertOk();
        $this->assertStringContainsString('avatars/community-helper.jpg', $commentResponse->json('data.comments.0.avatar'));

        $this->assertDatabaseHas('community_comments', [
            'post_id' => $post->id,
            'author_id' => $helper->id,
            'content' => 'Thank you for the update.',
        ]);
    }
}
