<?php

namespace App\Http\Controllers;

use App\Models\AidRequest;
use App\Models\BeneficiaryProfile;
use App\Models\Campaign;
use App\Models\CommunityPost;
use App\Models\Distribution;
use App\Models\Donation;
use App\Models\User;
use App\Models\VolunteerApplication;
use App\Models\VolunteerProfile;
use App\Services\AdminService;
use App\Services\AidService;
use App\Services\DistributionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    public function __construct(
        private readonly AdminService $adminService,
        private readonly AidService $aidService,
        private readonly DistributionService $distributionService,
    ) {}

    public function dashboard(): JsonResponse
    {
        return response()->json($this->adminService->dashboard());
    }

    public function users(): JsonResponse
    {
        return response()->json($this->adminService->users());
    }

    public function updateUser(User $user, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:active,pending,suspended'],
        ]);

        return response()->json($this->adminService->updateUserStatus($user, $data));
    }

    public function campaigns(): JsonResponse
    {
        return response()->json(
            Campaign::query()->with(['category', 'city', 'financialDetails', 'volunteerDetails'])->latest()->paginate(25),
        );
    }

    public function createCampaign(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:campaign_categories,id'],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            'title' => ['required', 'string', 'max:255'],
            'summary' => ['required', 'string', 'max:500'],
            'description' => ['required', 'string'],
            'type' => ['required', 'in:financial,volunteer'],
            'status' => ['sometimes', 'in:draft,active,closed,cancelled,archived'],
            'cover_image_path' => ['sometimes', 'nullable', 'string'],
            'cover_alt' => ['sometimes', 'nullable', 'string'],
            'is_featured' => ['sometimes', 'boolean'],
            'starts_at' => ['sometimes', 'nullable', 'date'],
            'ends_at' => ['sometimes', 'nullable', 'date'],
            'goal_amount' => ['required_if:type,financial', 'nullable', 'numeric', 'min:0'],
            'currency' => ['sometimes', 'string', 'size:3'],
            'requirements' => ['sometimes', 'nullable', 'string'],
            'minimum_age' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'minimum_interval_days' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'requires_approval' => ['sometimes', 'boolean'],
        ]);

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

    public function donations(): JsonResponse
    {
        return response()->json(
            Donation::query()->with(['campaign', 'user'])->latest('submitted_at')->paginate(25),
        );
    }

    public function refundDonation(Donation $donation, Request $request): JsonResponse
    {
        $data = $request->validate(['reason' => ['sometimes', 'nullable', 'string']]);

        return response()->json($this->adminService->refundDonation($donation, $data));
    }

    public function beneficiaries(): JsonResponse
    {
        return response()->json(
            BeneficiaryProfile::query()->with(['user', 'city'])->latest()->paginate(25),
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

    public function volunteers(): JsonResponse
    {
        return response()->json(
            VolunteerProfile::query()->with(['user', 'skills', 'languages', 'certificates'])->latest()->paginate(25),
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

    public function applications(): JsonResponse
    {
        return response()->json(
            VolunteerApplication::query()->with(['profile.user', 'session.campaign'])->latest('applied_at')->paginate(25),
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

    public function aidRequests(): JsonResponse
    {
        return response()->json(
            AidRequest::query()->with(['beneficiaryProfile.user', 'category', 'documents', 'statusHistories'])->latest()->paginate(25),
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
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            'title' => ['required', 'string', 'max:255'],
            'location' => ['required', 'string'],
            'recipient_label' => ['required', 'string'],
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

    public function distributions(): JsonResponse
    {
        return response()->json($this->adminService->distributions());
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

    public function posts(): JsonResponse
    {
        return response()->json(
            CommunityPost::query()->with(['author', 'category'])->latest()->paginate(25),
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

    public function createPost(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:community_categories,id'],
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string'],
            'status' => ['sometimes', 'in:draft,pending,published,rejected,hidden'],
            'featured' => ['sometimes', 'boolean'],
        ]);

        return response()->json(
            $this->adminService->createPost($data, $request->user()),
            201,
        );
    }
}
