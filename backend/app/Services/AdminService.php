<?php

namespace App\Services;

use App\Models\AidRequest;
use App\Models\AidDocument;
use App\Models\BeneficiaryProfile;
use App\Models\BeneficiaryVerificationHistory;
use App\Models\Campaign;
use App\Models\City;
use App\Models\CommunityPost;
use App\Models\CommunityComment;
use App\Models\Distribution;
use App\Models\DistributorProfile;
use App\Models\Donation;
use App\Models\Role;
use App\Models\Region;
use App\Models\User;
use App\Models\VolunteerApplication;
use App\Models\VolunteerApplicationStatusHistory;
use App\Models\VolunteerProfile;
use App\Models\VolunteerProfileStatusHistory;
use App\Models\VolunteerSession;
use App\Notifications\DistributionUpdateNotification;
use App\Notifications\HelperUpdateNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AdminService
{
    public function __construct(private readonly BeneficiaryNotificationService $beneficiaryNotifications) {}

    public function createPost(array $data, User $admin): CommunityPost
    {
        $city = ! empty($data['city'])
            ? City::firstOrCreate(['name' => $data['city']], ['region_id' => null])
            : null;
        $post = CommunityPost::create([
            'author_id' => $admin->id,
            'category_id' => $data['category_id'],
            'city_id' => $city?->id,
            'title' => $data['title'],
            'content' => $data['content'],
            'status' => $data['status'] ?? 'draft',
            'featured' => $data['featured'] ?? false,
            'published_at' => ($data['status'] ?? 'draft') === 'published' ? now() : null,
        ]);

        $this->syncCommunityMedia($post, $data);

        return $post->load('media');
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
            $region = ! empty($data['region'])
                ? Region::firstOrCreate(['name' => $data['region']])
                : null;
            $distribution = Distribution::create([
                'created_by' => $admin->id,
                'distributor_id' => $data['distributor_id'] ?? null,
                'beneficiary_profile_id' => $data['beneficiary_profile_id'] ?? null,
                'campaign_id' => $data['campaign_id'] ?? null,
                'aid_request_id' => $data['aid_request_id'] ?? null,
                'region_id' => $region?->id ?? ($data['region_id'] ?? null),
                'city_id' => $data['city_id'] ?? null,
                'reference' => 'DIST-'.now()->format('y').'-'.strtoupper(Str::random(6)),
                'title' => $data['title'],
                'location' => $data['location'],
                'recipient_label' => $data['recipient_label'],
                'beneficiary_count' => $data['beneficiary_count'] ?? 1,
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

            $distribution->load(['items', 'distributor.user']);
            $this->notifyDistributor(
                $distribution,
                'deliveryAssignments',
                'New distribution assignment',
                "{$distribution->reference} {$distribution->title} was assigned to you.",
                'info',
            );
            $this->beneficiaryNotifications->distributionUpdated(
                $distribution,
                'Assistance has been scheduled',
                "{$distribution->title} is scheduled for ".($distribution->scheduled_at?->format('j M Y') ?? 'an upcoming date').'.',
                'info',
            );

            return $distribution->load(['items', 'distributor']);
        });
    }

    public function createCampaign(array $data, User $admin): Campaign
    {
        return DB::transaction(function () use ($data, $admin): Campaign {
            $city = ! empty($data['city'])
                ? City::firstOrCreate(['name' => $data['city']], ['region_id' => null])
                : null;
            $campaign = Campaign::create([
                'created_by' => $admin->id,
                'category_id' => $data['category_id'],
                'city_id' => $city?->id ?? ($data['city_id'] ?? null),
                'title' => $data['title'],
                'slug' => Str::slug($data['title']).'-'.Str::lower(Str::random(6)),
                'summary' => $data['summary'],
                'description' => $data['description'],
                'type' => $data['type'],
                'status' => $data['status'] ?? 'draft',
                'cover_image_path' => $data['cover_image_path'] ?? null,
                'cover_alt' => $data['cover_alt'] ?? null,
                'cover_video_path' => $data['cover_video_path'] ?? null,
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
                    'volunteers_needed' => $data['volunteers_needed'],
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

    public function donationStats(): array
    {
        $stats = DB::table('donations')
            ->selectRaw("
                COALESCE(SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END), 0) AS completed_volume,
                COUNT(CASE WHEN status = 'completed' THEN 1 END) AS completed_count,
                COUNT(CASE WHEN status = 'completed' AND receipt_issued_at IS NOT NULL THEN 1 END) AS receipts_ready,
                COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending_count,
                COUNT(CASE WHEN status = 'refunded' THEN 1 END) AS refunded_count,
                COUNT(CASE WHEN status = 'demo' THEN 1 END) AS demo_count,
                COALESCE(SUM(CASE WHEN status = 'demo' THEN amount ELSE 0 END), 0) AS demo_volume
            ")
            ->first();

        return [
            'completedVolume' => (float) $stats->completed_volume,
            'completedCount' => (int) $stats->completed_count,
            'receiptsReady' => (int) $stats->receipts_ready,
            'pendingCount' => (int) $stats->pending_count,
            'refundedCount' => (int) $stats->refunded_count,
            'demoCount' => (int) $stats->demo_count,
            'demoVolume' => (float) $stats->demo_volume,
        ];
    }

    public function settings(): array
    {
        $stored = DB::table('platform_settings')->where('id', 1)->value('settings');

        return array_merge([
            'platformName' => 'Athar Humanitarian Foundation',
            'contactEmail' => 'desk@athar-relief.ma',
            'contactPhone' => '+212 537-68-42-10',
            'hqAddress' => 'Avenue Mohammed V, Imm. 14, Rabat 10000, Morocco',
            'receiptThankYou' => 'Thank you for being part of the change. Your generosity makes a difference.',
            'notifyCriticalAid' => true,
            'notifyModeration' => true,
        ], $stored ? json_decode($stored, true, 512, JSON_THROW_ON_ERROR) : []);
    }

    public function updateSettings(array $settings): array
    {
        DB::table('platform_settings')->updateOrInsert(
            ['id' => 1],
            ['settings' => json_encode($settings, JSON_THROW_ON_ERROR), 'updated_at' => now(), 'created_at' => now()],
        );

        return $settings;
    }

    public function users(int $perPage = 50)
    {
        return User::query()
            ->with(['roles', 'city', 'helperProfile', 'volunteerProfile', 'beneficiaryProfile', 'distributorProfile'])
            ->latest()
            ->paginate($perPage);
    }

    public function createStaffUser(array $data): User
    {
        return DB::transaction(function () use ($data): User {
            $city = ! empty($data['city'])
                ? City::firstOrCreate(['name' => $data['city']], ['region_id' => null])
                : null;

            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'phone' => $data['phone'] ?? '+212 600-000-000',
                'status' => 'active',
                'city_id' => $city?->id,
                'email_verified_at' => now(),
            ]);

            $role = Role::firstOrCreate(
                ['name' => $data['role']],
                ['label' => ucfirst($data['role'])],
            );
            $user->roles()->syncWithoutDetaching([$role->id]);

            if ($data['role'] === 'distributor') {
                DistributorProfile::create([
                    'user_id' => $user->id,
                    'city_id' => $city?->id,
                    'employee_id' => 'ATH-DIS-'.str_pad((string) $user->id, 4, '0', STR_PAD_LEFT),
                    'status' => 'active',
                ]);
            }

            return $user->load(['roles', 'city', 'distributorProfile']);
        });
    }

    public function updateCampaign(Campaign $campaign, array $data): Campaign
    {
        $previousImage = $campaign->cover_image_path;
        $previousVideo = $campaign->cover_video_path;
        if (array_key_exists('city', $data)) {
            $data['city_id'] = ! empty($data['city'])
                ? City::firstOrCreate(['name' => $data['city']], ['region_id' => null])->id
                : null;
        }
        $campaign->update(array_intersect_key($data, array_flip([
            'title', 'summary', 'description', 'category_id', 'city_id',
            'is_featured', 'cover_image_path', 'cover_alt', 'cover_video_path',
        ])));
        if ($previousImage !== $campaign->cover_image_path) {
            $this->deleteCampaignMedia($previousImage, 'campaign-covers');
        }
        if ($previousVideo !== $campaign->cover_video_path) {
            $this->deleteCampaignMedia($previousVideo, 'campaign-videos');
        }

        if ($campaign->type === 'financial' && isset($data['goal_amount']) && $campaign->financialDetails) {
            $campaign->financialDetails->update(['goal_amount' => $data['goal_amount']]);
        }
        $volunteerFields = array_intersect_key($data, array_flip([
            'volunteers_needed',
            'requirements',
            'minimum_age',
            'minimum_interval_days',
            'requires_approval',
        ]));
        if ($campaign->type === 'volunteer' && $volunteerFields) {
            $campaign->volunteerDetails()->updateOrCreate(
                ['campaign_id' => $campaign->id],
                $volunteerFields,
            );
        }

        return $campaign->refresh()->load(['category', 'city', 'financialDetails', 'volunteerDetails', 'sessions', 'statusHistories']);
    }

    private function deleteCampaignMedia(?string $path, string $directory): void
    {
        if ($path && str_starts_with($path, $directory.'/')) {
            Storage::disk('public')->delete($path);
        }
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
        if ($previous !== $data['status']) {
            $this->beneficiaryNotifications->verificationUpdated($profile, $data['status'], $data['note'] ?? null);
        }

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
        if ($previous !== $data['status']) {
            $user = $profile->loadMissing('user')->user;
            $user?->notify(new HelperUpdateNotification(
                'Your volunteer profile was updated',
                'Your volunteer profile is now '.str_replace('_', ' ', $data['status']).'.'.(! empty($data['note']) ? ' '.$data['note'] : ''),
                match ($data['status']) {
                    'approved' => 'success',
                    'rejected' => 'error',
                    default => 'info',
                },
                '/helper/volunteer-profile',
            ));
        }

        return $profile->refresh();
    }

    public function reviewApplication(VolunteerApplication $application, User $admin, array $data): VolunteerApplication
    {
        DB::transaction(function () use ($application, $admin, $data): void {
            $previous = $application->status;
            $application->update([
                'status' => $data['status'],
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
                'rejection_reason' => $data['rejection_reason'] ?? null,
            ]);

            if ($previous !== $data['status']) {
                VolunteerApplicationStatusHistory::create([
                    'volunteer_application_id' => $application->id,
                    'actor_id' => $admin->id,
                    'previous_status' => $previous,
                    'new_status' => $data['status'],
                    'note' => $data['rejection_reason'] ?? null,
                ]);
                $user = $application->loadMissing('profile.user')->profile?->user;
                $message = match ($data['status']) {
                    'approved' => 'Your request to join this volunteering session was approved.',
                    'rejected' => 'Your request to join this volunteering session was declined.'.(! empty($data['rejection_reason']) ? ' '.$data['rejection_reason'] : ''),
                    default => 'Your session request status is now '.str_replace('_', ' ', $data['status']).'.',
                };
                $tone = match ($data['status']) {
                    'approved' => 'success',
                    'rejected' => 'error',
                    default => 'info',
                };
                $user?->notify(new HelperUpdateNotification(
                    'Your session request was updated',
                    $message,
                    $tone,
                    '/helper/volunteering',
                ));
            }
        });

        return $application->refresh()->load('statusHistories');
    }

    public function markAttendance(VolunteerApplication $application, array $data): VolunteerApplication
    {
        $application->update([
            'attendance_status' => $data['attendance_status'],
            'checked_in_at' => $data['attendance_status'] === 'checked_in' ? now() : $application->checked_in_at,
        ]);

        return $application->refresh();
    }

    public function updateSession(VolunteerSession $session, array $data): VolunteerSession
    {
        $session->update(['status' => $data['status']]);

        return $session->refresh();
    }

    public function verifyAidDocument(AidDocument $document, User $admin, array $data): AidDocument
    {
        $document->update([
            'verified_by' => $data['verified'] ? $admin->id : null,
            'verified_at' => $data['verified'] ? now() : null,
        ]);

        return $document->refresh();
    }

    public function updateDistribution(Distribution $distribution, User $admin, array $data): Distribution
    {
        return DB::transaction(function () use ($distribution, $admin, $data): Distribution {
            $updates = [];
            if (array_key_exists('status', $data)) {
                $updates['status'] = $data['status'];
                $updates['progress_percentage'] = match ($data['status']) {
                    'pending' => 5,
                    'preparing', 'assigned' => 25,
                    'in_transit', 'in_progress' => 65,
                    'delivered', 'verified' => 100,
                    'cancelled' => 0,
                    default => $distribution->progress_percentage,
                };
            }
            if (array_key_exists('note', $data)) {
                $updates['note'] = $data['note'];
            }
            if (array_key_exists('distributor_user_id', $data)) {
                $profile = $data['distributor_user_id']
                    ? DistributorProfile::where('user_id', $data['distributor_user_id'])->firstOrFail()
                    : null;
                $updates['distributor_id'] = $profile?->id;
                if ($profile && ! array_key_exists('status', $data) && $distribution->status === 'pending') {
                    $updates['status'] = 'assigned';
                    $updates['progress_percentage'] = 25;
                }
            }

            $previousStatus = $distribution->status;
            $previousDistributorId = $distribution->distributor_id;
            $distribution->update($updates);
            $distribution->load('distributor.user');
            if ($distribution->distributor_id && $distribution->distributor_id !== $previousDistributorId) {
                $this->notifyDistributor(
                    $distribution,
                    'deliveryAssignments',
                    'New distribution assignment',
                    "{$distribution->reference} {$distribution->title} was assigned to you.",
                    'info',
                );
            } elseif ($previousStatus === 'issue' && $distribution->status !== 'issue') {
                $this->notifyDistributor(
                    $distribution,
                    'issueResponses',
                    'Update on your delivery issue',
                    "The administrator updated {$distribution->reference}.",
                    'success',
                );
            }
            if ($distribution->status !== $previousStatus) {
                $distribution->statusHistories()->create([
                    'actor_id' => $admin->id,
                    'previous_status' => $previousStatus,
                    'new_status' => $distribution->status,
                    'note' => $data['note'] ?? null,
                ]);
                $this->beneficiaryNotifications->distributionUpdated(
                    $distribution,
                    'Your assistance was updated',
                    "{$distribution->reference} is now ".str_replace('_', ' ', $distribution->status).'.',
                    $distribution->status === 'verified' ? 'success' : 'info',
                );
            }
            if (($data['status'] ?? null) === 'issue' && ! empty($data['note'])) {
                $distribution->issues()->create([
                    'reported_by' => $admin->id,
                    'title' => 'Administrator reported delivery issue',
                    'description' => $data['note'],
                    'status' => 'open',
                ]);
            }

            return $distribution->refresh()->load([
                'items', 'statusHistories', 'proofs', 'issues', 'distributor.user',
                'city', 'region', 'beneficiaryProfile.user', 'aidRequest',
            ]);
        });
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

    public function updatePost(CommunityPost $post, array $data): CommunityPost
    {
        if (array_key_exists('city', $data)) {
            $data['city_id'] = ! empty($data['city'])
                ? City::firstOrCreate(['name' => $data['city']], ['region_id' => null])->id
                : null;
        }
        $updates = array_intersect_key($data, array_flip([
            'title', 'content', 'category_id', 'city_id', 'status', 'featured',
        ]));
        if (($data['status'] ?? $post->status) === 'published') {
            $updates['published_at'] = $post->published_at ?? now();
        }
        $post->update($updates);

        $this->syncCommunityMedia($post, $data);

        return $post->refresh()->load('media');
    }

    private function syncCommunityMedia(CommunityPost $post, array $data): void
    {
        $hasIncomingMedia = array_key_exists('media', $data) || array_key_exists('media_urls', $data);
        if (! ($data['clear_media'] ?? false) && ! $hasIncomingMedia) {
            return;
        }

        foreach ($post->media as $currentMedia) {
            if (! str_starts_with($currentMedia->stored_path, '/')) {
                Storage::disk('public')->delete($currentMedia->stored_path);
            }
        }
        $post->media()->delete();

        $sortOrder = 0;
        foreach ($data['media'] ?? [] as $file) {
            $post->media()->create([
                'type' => $data['media_type'] ?? 'image',
                'stored_path' => $file->storePublicly('community-media', 'public'),
                'alt_text' => null,
                'sort_order' => $sortOrder++,
            ]);
        }
        foreach ($data['media_urls'] ?? [] as $path) {
            $post->media()->create([
                'type' => $data['media_type'] ?? 'image',
                'stored_path' => $path,
                'alt_text' => null,
                'sort_order' => $sortOrder++,
            ]);
        }
    }

    public function moderateComment(CommunityComment $comment, User $admin, array $data): CommunityComment
    {
        $status = $data['status'] === 'removed' ? 'hidden' : 'published';
        $comment->update(['status' => $status]);
        $comment->reports()->where('status', 'open')->update([
            'status' => $data['status'] === 'removed' ? 'removed' : 'dismissed',
            'reviewed_by' => $admin->id,
            'updated_at' => now(),
        ]);

        return $comment->refresh();
    }

    public function refundDonation(Donation $donation, User $admin, array $data): Donation
    {
        $previous = $donation->status;
        $donation->update([
            'status' => 'refunded',
            'refunded_at' => now(),
        ]);
        $donation->statusHistories()->create([
            'actor_id' => $admin->id,
            'previous_status' => $previous,
            'new_status' => 'refunded',
            'reason' => $data['reason'] ?? null,
        ]);

        return $donation->refresh();
    }

    private function notifyDistributor(
        Distribution $distribution,
        string $preference,
        string $title,
        string $message,
        string $tone,
    ): void {
        $user = $distribution->distributor?->user;
        if (! $user) {
            return;
        }
        $preferences = $user->notification_preferences ?? [];
        if (($preferences[$preference] ?? true) !== true) {
            return;
        }

        $user->notify(new DistributionUpdateNotification($title, $message, $tone));
    }

    public function distributions(int $perPage = 50)
    {
        return Distribution::query()
            ->with([
                'items',
                'statusHistories',
                'proofs',
                'validation',
                'issues',
                'campaign',
                'distributor.user',
                'city',
                'region',
                'beneficiaryProfile.user',
                'aidRequest',
            ])
            ->latest()
            ->paginate($perPage);
    }
}
