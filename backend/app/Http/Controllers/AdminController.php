<?php

namespace App\Http\Controllers;

use App\Models\AidCategory;
use App\Models\AidDocument;
use App\Models\AidRequest;
use App\Models\BeneficiaryProfile;
use App\Models\Campaign;
use App\Models\CampaignCategory;
use App\Models\City;
use App\Models\CommunityCategory;
use App\Models\CommunityComment;
use App\Models\CommunityPost;
use App\Models\Distribution;
use App\Models\DistributionProof;
use App\Models\DocumentCategory;
use App\Models\Donation;
use App\Models\Region;
use App\Models\User;
use App\Models\VolunteerApplication;
use App\Models\VolunteerCertificate;
use App\Models\VolunteerProfile;
use App\Models\VolunteerSession;
use App\Services\AdminService;
use App\Services\AidService;
use App\Services\DistributionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminController extends Controller
{
    public function __construct(
        private readonly AdminService $adminService,
        private readonly AidService $aidService,
        private readonly DistributionService $distributionService,
    ) {}

    public function meta(): JsonResponse
    {
        return response()->json([
            'campaign_categories' => CampaignCategory::orderBy('id')->get(),
            'aid_categories' => AidCategory::orderBy('id')->get(),
            'document_categories' => DocumentCategory::orderBy('id')->get(),
            'community_categories' => CommunityCategory::orderBy('id')->get(),
            'cities' => City::orderBy('name')->get(),
            'regions' => Region::orderBy('name')->get(),
        ]);
    }

    public function dashboard(): JsonResponse
    {
        return response()->json($this->adminService->dashboard());
    }

    public function users(Request $request): JsonResponse
    {
        return response()->json($this->adminService->users($this->perPage($request, 50)));
    }

    public function createUser(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'city' => ['sometimes', 'nullable', 'string', 'max:255'],
            'role' => ['required', 'in:distributor,admin'],
            'password' => ['required', 'string', 'min:12'],
        ]);

        return response()->json($this->adminService->createStaffUser($data), 201);
    }

    public function updateUser(User $user, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:active,pending,suspended'],
        ]);

        return response()->json($this->adminService->updateUserStatus($user, $data));
    }

    public function settings(): JsonResponse
    {
        return response()->json($this->adminService->settings());
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $data = $request->validate([
            'platformName' => ['required', 'string', 'max:255'],
            'contactEmail' => ['required', 'email', 'max:255'],
            'contactPhone' => ['required', 'string', 'max:30'],
            'hqAddress' => ['required', 'string', 'max:500'],
            'receiptThankYou' => ['required', 'string', 'max:1000'],
            'notifyCriticalAid' => ['required', 'boolean'],
            'notifyModeration' => ['required', 'boolean'],
        ]);

        return response()->json($this->adminService->updateSettings($data));
    }

    public function campaigns(Request $request): JsonResponse
    {
        return response()->json(
            Campaign::query()
                ->with([
                    'category',
                    'city',
                    'financialDetails',
                    'volunteerDetails',
                    'sessions' => fn ($query) => $query->withCount([
                        'applications' => fn ($applications) => $applications->whereIn('status', ['pending', 'approved']),
                    ]),
                    'statusHistories',
                ])
                ->withCount(['donations', 'sessions'])
                ->withSum(['donations' => fn ($q) => $q->whereIn('status', ['completed', 'demo'])], 'amount')
                ->latest()
                ->paginate($this->perPage($request, 50)),
        );
    }

    public function updateCampaign(Campaign $campaign, Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'summary' => ['sometimes', 'string', 'max:500'],
            'description' => ['sometimes', 'string'],
            'category_id' => ['sometimes', 'integer', 'exists:campaign_categories,id'],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            'city' => ['sometimes', 'nullable', 'string', 'max:255'],
            'is_featured' => ['sometimes', 'boolean'],
            'goal_amount' => ['sometimes', 'numeric', 'min:0'],
            'cover_image_path' => ['sometimes', 'nullable', 'string'],
            'cover_alt' => ['sometimes', 'nullable', 'string'],
            'cover_video_path' => ['sometimes', 'nullable', 'string'],
            'requirements' => ['sometimes', 'nullable', 'string'],
            'volunteers_needed' => ['sometimes', 'integer', 'min:1', 'max:65535'],
            'minimum_age' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:120'],
            'minimum_interval_days' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:3650'],
            'requires_approval' => ['sometimes', 'boolean'],
            'cover_image' => ['sometimes', 'file', 'image', 'max:8192'],
            'cover_video' => ['sometimes', 'file', 'mimetypes:video/mp4,video/quicktime,video/webm', 'max:51200'],
        ]);
        if ($request->hasFile('cover_image')) {
            $data['cover_image_path'] = $request->file('cover_image')->storePublicly('campaign-covers', 'public');
        }
        if ($request->hasFile('cover_video')) {
            $data['cover_video_path'] = $request->file('cover_video')->storePublicly('campaign-videos', 'public');
        }

        return response()->json($this->adminService->updateCampaign($campaign, $data));
    }

    public function createCampaign(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:campaign_categories,id'],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            'city' => ['sometimes', 'nullable', 'string', 'max:255'],
            'title' => ['required', 'string', 'max:255'],
            'summary' => ['required', 'string', 'max:500'],
            'description' => ['required', 'string'],
            'type' => ['required', 'in:financial,volunteer'],
            'status' => ['sometimes', 'in:draft,active,closed,cancelled,archived'],
            'cover_image_path' => ['sometimes', 'nullable', 'string'],
            'cover_video_path' => ['sometimes', 'nullable', 'string'],
            'cover_image' => ['sometimes', 'file', 'image', 'max:8192'],
            'cover_video' => ['sometimes', 'file', 'mimetypes:video/mp4,video/quicktime,video/webm', 'max:51200'],
            'cover_alt' => ['sometimes', 'nullable', 'string'],
            'is_featured' => ['sometimes', 'boolean'],
            'starts_at' => ['sometimes', 'nullable', 'date'],
            'ends_at' => ['sometimes', 'nullable', 'date'],
            'goal_amount' => ['required_if:type,financial', 'nullable', 'numeric', 'min:0'],
            'currency' => ['sometimes', 'string', 'size:3'],
            'requirements' => ['required_if:type,volunteer', 'nullable', 'string', 'max:5000'],
            'volunteers_needed' => ['required_if:type,volunteer', 'nullable', 'integer', 'min:1', 'max:65535'],
            'minimum_age' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:120'],
            'minimum_interval_days' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:3650'],
            'requires_approval' => ['sometimes', 'boolean'],
        ]);
        if ($request->hasFile('cover_image')) {
            $data['cover_image_path'] = $request->file('cover_image')->storePublicly('campaign-covers', 'public');
        }
        if ($request->hasFile('cover_video')) {
            $data['cover_video_path'] = $request->file('cover_video')->storePublicly('campaign-videos', 'public');
        }

        return response()->json(
            $this->adminService->createCampaign($data, $request->user()),
            201,
        );
    }

    public function campaignAction(Campaign $campaign, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:draft,active,closed,cancelled,archived'],
            'reason' => ['sometimes', 'nullable', 'string'],
            'note' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json($this->adminService->campaignAction($campaign, $request->user(), $data));
    }

    public function deleteCampaign(Campaign $campaign): JsonResponse
    {
        $this->adminService->deleteEmptyCampaign($campaign);

        return response()->json(['ok' => true]);
    }

    public function donations(Request $request): JsonResponse
    {
        return response()->json(
            Donation::query()->with(['campaign', 'user'])->latest('submitted_at')->paginate($this->perPage($request, 25)),
        );
    }

    public function donationStats(): JsonResponse
    {
        return response()->json($this->adminService->donationStats());
    }

    public function refundDonation(Donation $donation, Request $request): JsonResponse
    {
        $data = $request->validate(['reason' => ['sometimes', 'nullable', 'string']]);

        return response()->json($this->adminService->refundDonation($donation, $request->user(), $data));
    }

    public function beneficiaries(Request $request): JsonResponse
    {
        return response()->json(
            BeneficiaryProfile::query()->with(['user', 'city'])->latest()->paginate($this->perPage($request, 25)),
        );
    }

    public function verifyBeneficiary(BeneficiaryProfile $profile, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:pending,approved,changes_requested,rejected'],
            'note' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json($this->adminService->verifyBeneficiary($profile, $request->user(), $data));
    }

    public function volunteers(Request $request): JsonResponse
    {
        return response()->json(
            VolunteerProfile::query()
                ->whereIn('status', ['pending_review', 'approved', 'changes_requested', 'rejected'])
                ->with(['user', 'city', 'skills', 'languages', 'certificates'])
                ->latest()
                ->paginate($this->perPage($request, 25)),
        );
    }

    public function reviewVolunteer(VolunteerProfile $profile, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:not_started,in_progress,pending_review,approved,changes_requested,rejected'],
            'note' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json($this->adminService->reviewVolunteer($profile, $request->user(), $data));
    }

    public function downloadVolunteerCertificate(VolunteerCertificate $certificate)
    {
        abort_unless(Storage::disk('local')->exists($certificate->stored_path), 404);

        return Storage::disk('local')->download(
            $certificate->stored_path,
            $certificate->original_name,
        );
    }

    public function applications(Request $request): JsonResponse
    {
        return response()->json(
            VolunteerApplication::query()->with(['profile.user', 'profile.skills', 'session.campaign.volunteerDetails', 'session.city', 'statusHistories'])->latest('applied_at')->paginate($this->perPage($request, 25)),
        );
    }

    public function reviewApplication(VolunteerApplication $application, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:pending,approved,rejected,cancelled'],
            'rejection_reason' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json($this->adminService->reviewApplication($application, $request->user(), $data));
    }

    public function attendance(VolunteerApplication $application, Request $request): JsonResponse
    {
        $data = $request->validate([
            'attendance_status' => ['required', 'in:pending,checked_in,attended,absent'],
        ]);

        return response()->json($this->adminService->markAttendance($application, $data));
    }

    public function updateSession(VolunteerSession $session, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:draft,open,closed,cancelled,completed'],
        ]);

        return response()->json($this->adminService->updateSession($session, $data));
    }

    public function verifyAidDocument(AidDocument $document, Request $request): JsonResponse
    {
        $data = $request->validate(['verified' => ['required', 'boolean']]);

        return response()->json(
            $this->adminService->verifyAidDocument($document, $request->user(), $data),
        );
    }

    public function aidRequests(Request $request): JsonResponse
    {
        return response()->json(
            AidRequest::query()
                ->with(['beneficiaryProfile.user', 'beneficiaryProfile.city', 'category', 'documents.category', 'statusHistories', 'responses', 'assignedAdmin'])
                ->latest()
                ->paginate($this->perPage($request, 50)),
        );
    }

    public function reviewAid(AidRequest $aidRequest, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:pending,in_review,need_info,approved,rejected,fulfilled'],
            'decision' => ['sometimes', 'nullable', 'string', 'max:100'],
            'note' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json($this->aidService->review($aidRequest, $request->user(), $data));
    }

    public function createSession(Request $request): JsonResponse
    {
        $data = $request->validate([
            'campaign_id' => ['required', 'integer', 'exists:campaigns,id'],
            'title' => ['required', 'string', 'max:255'],
            'location' => ['required', 'string', 'max:255'],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'capacity' => ['required', 'integer', 'min:1'],
            'status' => ['sometimes', 'in:draft,open,closed,cancelled,completed'],
        ]);

        return response()->json($this->adminService->createSession($data), 201);
    }

    public function createDistribution(Request $request): JsonResponse
    {
        $data = $request->validate([
            'distributor_id' => ['sometimes', 'nullable', 'integer', 'exists:distributor_profiles,id'],
            'beneficiary_profile_id' => ['sometimes', 'nullable', 'integer', 'exists:beneficiary_profiles,id'],
            'campaign_id' => ['sometimes', 'nullable', 'integer', 'exists:campaigns,id'],
            'aid_request_id' => ['sometimes', 'nullable', 'integer', 'exists:aid_requests,id'],
            'region_id' => ['sometimes', 'nullable', 'integer', 'exists:regions,id'],
            'region' => ['sometimes', 'nullable', 'string', 'max:255'],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            'title' => ['required', 'string', 'max:255'],
            'location' => ['required', 'string'],
            'recipient_label' => ['required', 'string'],
            'beneficiary_count' => ['sometimes', 'integer', 'min:1'],
            'scheduled_at' => ['required', 'date'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.name' => ['required', 'string', 'max:255'],
            'items.*.unit' => ['sometimes', 'string', 'max:30'],
            'items.*.expected_quantity' => ['required', 'integer', 'min:0'],
        ]);

        return response()->json(
            $this->adminService->createDistribution($data, $request->user()),
            201,
        );
    }

    public function distributions(Request $request): JsonResponse
    {
        return response()->json($this->adminService->distributions($this->perPage($request, 50)));
    }

    public function downloadDistributionProof(Distribution $distribution, DistributionProof $proof): StreamedResponse
    {
        $proof = $distribution->proofs()->whereKey($proof->id)->firstOrFail();

        return Storage::disk('local')->download($proof->stored_path, $proof->original_name, [
            'Content-Type' => $proof->mime_type,
        ]);
    }

    public function validateDistribution(Distribution $distribution, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:validated,changes_requested,rejected'],
            'note' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json(
            $this->distributionService->validate($distribution, $request->user(), $data),
        );
    }

    public function updateDistribution(Distribution $distribution, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['sometimes', 'in:pending,preparing,assigned,in_transit,in_progress,delivered,verified,issue,cancelled'],
            'note' => ['sometimes', 'nullable', 'string'],
            'distributor_user_id' => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
        ]);

        return response()->json(
            $this->adminService->updateDistribution($distribution, $request->user(), $data),
        );
    }

    public function posts(Request $request): JsonResponse
    {
        return response()->json(
            CommunityPost::query()
                ->with(['author.roles', 'author.city', 'category', 'city', 'media', 'reports', 'comments.author', 'comments.reports'])
                ->withCount(['likes', 'comments', 'reports'])
                ->latest()
                ->paginate($this->perPage($request, 50)),
        );
    }

    public function moderatePost(CommunityPost $post, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:draft,pending,published,rejected,hidden'],
            'featured' => ['sometimes', 'boolean'],
        ]);

        return response()->json($this->adminService->moderatePost($post, $data));
    }

    public function updatePost(CommunityPost $post, Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'content' => ['sometimes', 'string'],
            'category_id' => ['sometimes', 'integer', 'exists:community_categories,id'],
            'city' => ['sometimes', 'nullable', 'string', 'max:255'],
            'status' => ['sometimes', 'in:draft,pending,published,rejected,hidden'],
            'featured' => ['sometimes', 'boolean'],
            'media_type' => ['sometimes', 'in:text,image,gallery,video'],
            'media_urls' => ['sometimes', 'array', 'max:10'],
            'media_urls.*' => ['string', 'max:2048'],
            'media' => ['sometimes', 'array', 'max:10'],
            'media.*' => ['file', 'max:20480'],
            'clear_media' => ['sometimes', 'boolean'],
        ]);

        return response()->json($this->adminService->updatePost($post, $data));
    }

    public function moderateComment(CommunityComment $comment, Request $request): JsonResponse
    {
        $data = $request->validate(['status' => ['required', 'in:dismissed,removed']]);

        return response()->json(
            $this->adminService->moderateComment($comment, $request->user(), $data),
        );
    }

    public function deletePost(CommunityPost $post): JsonResponse
    {
        $post->delete();

        return response()->json(['ok' => true]);
    }

    public function createPost(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:community_categories,id'],
            'city' => ['sometimes', 'nullable', 'string', 'max:255'],
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string'],
            'status' => ['sometimes', 'in:draft,pending,published,rejected,hidden'],
            'featured' => ['sometimes', 'boolean'],
            'media_type' => ['sometimes', 'in:text,image,gallery,video'],
            'media_urls' => ['sometimes', 'array', 'max:10'],
            'media_urls.*' => ['string', 'max:2048'],
            'media' => ['sometimes', 'array', 'max:10'],
            'media.*' => ['file', 'max:20480'],
            'clear_media' => ['sometimes', 'boolean'],
        ]);

        return response()->json(
            $this->adminService->createPost($data, $request->user()),
            201,
        );
    }

    private function perPage(Request $request, int $default): int
    {
        return min(100, max(1, $request->integer('per_page', $default)));
    }
}
