<?php

namespace App\Services;

use App\Models\AidRequest;
use App\Models\BeneficiaryProfile;
use App\Models\BeneficiaryVerificationHistory;
use App\Models\Campaign;
use App\Models\CommunityPost;
use App\Models\Distribution;
use App\Models\Distribution;
use App\Models\Donation;
use App\Models\User;
use App\Models\VolunteerApplication;
use App\Models\VolunteerProfile;
use App\Models\VolunteerProfileStatusHistory;
use App\Models\VolunteerSession;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminService
{
    public function createPost(array $data, User $admin): CommunityPost
    {
        return CommunityPost::create([
            'author_id' => $admin->id,
            'category_id' => $data['category_id'],
            'title' => $data['title'],
            'content' => $data['content'],
            'status' => $data['status'] ?? 'draft',
            'featured' => $data['featured'] ?? false,
            'published_at' => ($data['status'] ?? 'draft') === 'published' ? now() : null,
        ]);
    }

    public function createSession(array $data): VolunteerSession
    {
        return VolunteerSession::create([
            'campaign_id' => $data['campaign_id'],
            'title' => $data['title'],
            'location' => $data['location'],
            'city_id' => $data['city_id'] ?? null,
            'starts_at' => $data['starts_at'],
            'ends_at' => $data['ends_at'],
            'capacity' => $data['capacity'],
            'status' => $data['status'] ?? 'open',
        ]);
    }

    public function createDistribution(array $data, User $admin): Distribution
    {
        return DB::transaction(function () use ($data, $admin): Distribution {
            $distribution = Distribution::create([
                'created_by' => $admin->id,
                'distributor_id' => $data['distributor_id'] ?? null,
                'beneficiary_profile_id' => $data['beneficiary_profile_id'] ?? null,
                'campaign_id' => $data['campaign_id'] ?? null,
                'aid_request_id' => $data['aid_request_id'] ?? null,
                'region_id' => $data['region_id'] ?? null,
                'city_id' => $data['city_id'] ?? null,
                'reference' => 'DIST-'.now()->format('y').'-'.strtoupper(Str::random(6)),
                'title' => $data['title'],
                'location' => $data['location'],
                'recipient_label' => $data['recipient_label'],
                'scheduled_at' => $data['scheduled_at'],
                'status' => $data['distributor_id'] ? 'assigned' : 'pending',
                'progress_percentage' => $data['distributor_id'] ? 15 : 5,
            ]);

            foreach ($data['items'] as $item) {
                $distribution->items()->create([
                    'name' => $item['name'],
                    'unit' => $item['unit'] ?? 'units',
                    'expected_quantity' => $item['expected_quantity'],
                    'delivered_quantity' => 0,
                ]);
            }

            return $distribution->load(['items', 'distributor']);
        });
    }

    public function createCampaign(array $data, User $admin): Campaign
    {
        return DB::transaction(function () use ($data, $admin): Campaign {
            $campaign = Campaign::create([
                'created_by' => $admin->id,
                'category_id' => $data['category_id'],
                'city_id' => $data['city_id'] ?? null,
                'title' => $data['title'],
                'slug' => Str::slug($data['title']).'-'.Str::lower(Str::random(6)),
                'summary' => $data['summary'],
                'description' => $data['description'],
                'type' => $data['type'],
                'status' => $data['status'] ?? 'draft',
                'cover_image_path' => $data['cover_image_path'] ?? null,
                'cover_alt' => $data['cover_alt'] ?? null,
                'is_featured' => $data['is_featured'] ?? false,
                'starts_at' => $data['starts_at'] ?? null,
                'ends_at' => $data['ends_at'] ?? null,
                'published_at' => ($data['status'] ?? 'draft') === 'active' ? now() : null,
            ]);

            if ($campaign->type === 'financial') {
                $campaign->financialDetails()->create([
                    'goal_amount' => $data['goal_amount'] ?? 0,
                    'currency' => $data['currency'] ?? 'MAD',
                ]);
            } else {
                $campaign->volunteerDetails()->create([
                    'requirements' => $data['requirements'] ?? null,
                    'minimum_age' => $data['minimum_age'] ?? null,
                    'minimum_interval_days' => $data['minimum_interval_days'] ?? null,
                    'requires_approval' => $data['requires_approval'] ?? true,
                ]);
            }

            return $campaign->load(['financialDetails', 'volunteerDetails']);
        });
    }

    public function dashboard(): array
    {
        return [
            'users' => User::count(),
            'active_campaigns' => Campaign::where('status', 'active')->count(),
            'donations_total' => (float) Donation::whereIn('status', ['completed', 'demo'])->sum('amount'),
            'pending_aid_requests' => AidRequest::whereIn('status', ['pending', 'in_review', 'need_info'])->count(),
            'pending_volunteers' => VolunteerProfile::where('status', 'pending_review')->count(),
            'pending_beneficiaries' => BeneficiaryProfile::where('verification_status', 'pending')->count(),
            'active_distributions' => Distribution::whereNotIn('status', ['completed', 'cancelled'])->count(),
            'published_posts' => CommunityPost::where('status', 'published')->count(),
        ];
    }

    public function users()
    {
        return User::query()->with(['roles', 'city'])->latest()->paginate(25);
    }

    public function updateUserStatus(User $user, array $data): User
    {
        $user->update(['status' => $data['status']]);

        return $user->refresh();
    }

    public function verifyBeneficiary(BeneficiaryProfile $profile, User $admin, array $data): BeneficiaryProfile
    {
        $previous = $profile->verification_status;
        $profile->update(['verification_status' => $data['status']]);
        BeneficiaryVerificationHistory::create([
            'beneficiary_profile_id' => $profile->id,
            'actor_id' => $admin->id,
            'previous_status' => $previous,
            'new_status' => $data['status'],
            'note' => $data['note'] ?? null,
        ]);

        return $profile->refresh();
    }

    public function reviewVolunteer(VolunteerProfile $profile, User $admin, array $data): VolunteerProfile
    {
        $previous = $profile->status;
        $profile->update(['status' => $data['status']]);
        VolunteerProfileStatusHistory::create([
            'volunteer_profile_id' => $profile->id,
            'actor_id' => $admin->id,
            'previous_status' => $previous,
            'new_status' => $data['status'],
            'note' => $data['note'] ?? null,
        ]);

        return $profile->refresh();
    }

    public function reviewApplication(VolunteerApplication $application, User $admin, array $data): VolunteerApplication
    {
        $application->update([
            'status' => $data['status'],
            'reviewed_by' => $admin->id,
            'reviewed_at' => now(),
            'rejection_reason' => $data['rejection_reason'] ?? null,
        ]);

        return $application->refresh();
    }

    public function markAttendance(VolunteerApplication $application, array $data): VolunteerApplication
    {
        $application->update([
            'attendance_status' => $data['attendance_status'],
            'checked_in_at' => $data['attendance_status'] === 'checked_in' ? now() : $application->checked_in_at,
        ]);

        return $application->refresh();
    }

    public function campaignAction(Campaign $campaign, User $admin, array $data): Campaign
    {
        $allowedStatuses = ['draft', 'active', 'closed', 'cancelled', 'archived'];
        if (! in_array($data['status'], $allowedStatuses, true)) {
            abort(422, 'Invalid campaign status.');
        }

        if (in_array($data['status'], ['closed', 'cancelled', 'archived'], true) &&
            ! in_array($campaign->status, ['active', 'closed', 'cancelled'], true)) {
            abort(422, 'This campaign cannot transition to the requested status.');
        }

        $previous = $campaign->status;
        $campaign->update([
            'status' => $data['status'],
            'published_at' => $data['status'] === 'active' ? ($campaign->published_at ?? now()) : $campaign->published_at,
            'ended_at' => in_array($data['status'], ['closed', 'cancelled', 'archived'], true) ? now() : null,
        ]);
        $campaign->statusHistories()->create([
            'actor_id' => $admin->id,
            'previous_status' => $previous,
            'new_status' => $data['status'],
            'reason' => $data['reason'] ?? null,
            'note' => $data['note'] ?? null,
        ]);

        return $campaign->refresh();
    }

    public function deleteEmptyCampaign(Campaign $campaign): void
    {
        if ($campaign->donations()->exists() || $campaign->sessions()->exists()) {
            abort(422, 'Campaign deletion is forbidden because historical records exist.');
        }
        $campaign->delete();
    }

    public function moderatePost(CommunityPost $post, array $data): CommunityPost
    {
        $post->update([
            'status' => $data['status'],
            'published_at' => $data['status'] === 'published' ? ($post->published_at ?? now()) : $post->published_at,
            'featured' => $data['featured'] ?? $post->featured,
        ]);

        return $post->refresh();
    }

    public function refundDonation(Donation $donation, array $data): Donation
    {
        $previous = $donation->status;
        $donation->update([
            'status' => 'refunded',
            'refunded_at' => now(),
        ]);
        $donation->statusHistories()->create([
            'actor_id' => null,
            'previous_status' => $previous,
            'new_status' => 'refunded',
            'reason' => $data['reason'] ?? null,
        ]);

        return $donation->refresh();
    }

    public function distributions()
    {
        return Distribution::query()->with(['items', 'statusHistories', 'proofs', 'validation'])->latest()->paginate(25);
    }
}
