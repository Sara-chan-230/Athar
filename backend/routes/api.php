<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AidRequestController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CampaignController;
use App\Http\Controllers\CommunityController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\DistributionController;
use App\Http\Controllers\DonationController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\VolunteerController;
use App\Models\Distribution;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
Route::post('/internal/login', [AuthController::class, 'internalLogin'])->middleware('throttle:5,1');
Route::post('/password/forgot', [AuthController::class, 'passwordReset'])->middleware('throttle:3,1');
Route::post('/password/reset', [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');
Route::post('/contact', [ContactController::class, 'store']);
Route::get('/meta', [AdminController::class, 'meta']);

Route::middleware('auth')->group(function (): void {
    Route::get('/user', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/profile', [ProfileController::class, 'show']);
    Route::patch('/profile', [ProfileController::class, 'update']);
    Route::post('/profile/avatar', [ProfileController::class, 'uploadAvatar']);
    Route::patch('/profile/password', [ProfileController::class, 'updatePassword']);

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::get('/aid-documents/{document}/download', [AidRequestController::class, 'downloadDocument']);
});

Route::middleware(['auth', 'role:helper'])->group(function (): void {
    Route::put('/profile/helper', [ProfileController::class, 'updateHelper']);
    Route::put('/profile/helper/preferences', [ProfileController::class, 'updateHelperPreferences']);
    Route::put('/profile/volunteer', [ProfileController::class, 'submitVolunteer']);
    Route::post('/profile/volunteer/photo', [ProfileController::class, 'uploadVolunteerPhoto']);
    Route::post('/profile/volunteer/certificates', [ProfileController::class, 'uploadVolunteerCertificate']);
    Route::get('/profile/volunteer/certificates/{certificate}/download', [ProfileController::class, 'downloadVolunteerCertificate']);
    Route::delete('/profile/volunteer/certificates/{certificate}', [ProfileController::class, 'deleteVolunteerCertificate']);
    Route::delete('/helper/participations/{application}', [VolunteerController::class, 'cancel']);
});

Route::middleware(['auth', 'role:beneficiary'])->group(function (): void {
    Route::put('/profile/beneficiary', [ProfileController::class, 'updateBeneficiary']);
    Route::put('/profile/beneficiary/preferences', [ProfileController::class, 'updateBeneficiaryPreferences']);
});

Route::middleware(['auth', 'role:distributor'])->group(function (): void {
    Route::put('/profile/distributor', [ProfileController::class, 'updateDistributor']);
    Route::put('/profile/distributor/preferences', [ProfileController::class, 'updateDistributorPreferences']);
});

Route::get('/campaigns', [CampaignController::class, 'index']);
Route::post('/donations', [DonationController::class, 'store']);
Route::post('/volunteers', [VolunteerController::class, 'store'])->middleware('auth');

Route::get('/community/posts', [CommunityController::class, 'index']);
Route::get('/community/posts/{post}', [CommunityController::class, 'show']);
Route::middleware('auth')->group(function (): void {
    Route::post('/community/posts/{post}/like', [CommunityController::class, 'like']);
    Route::delete('/community/posts/{post}/like', [CommunityController::class, 'unlike']);
    Route::post('/community/posts/{post}/comments', [CommunityController::class, 'comment']);
    Route::post('/community/posts/{post}/reports', [CommunityController::class, 'reportPost']);
    Route::post('/community/comments/{comment}/reports', [CommunityController::class, 'reportComment']);
});
Route::get('/community/posts/{post}/likes', [CommunityController::class, 'likes']);

Route::middleware(['auth', 'role:helper'])->group(function (): void {
    Route::get('/helper/donations', fn () => response()->json(
        auth()->user()->donations()->with('campaign')->latest('submitted_at')->get(),
    ));
    Route::get('/helper/participations', function () {
        $profile = auth()->user()->volunteerProfile;

        return response()->json(
            $profile ? $profile->applications()->with(['session.city', 'session.campaign'])->latest('applied_at')->get() : [],
        );
    });
});

Route::middleware(['auth', 'role:beneficiary'])->prefix('/beneficiary')->group(function (): void {
    Route::get('/aid-requests', [AidRequestController::class, 'index']);
    Route::post('/aid-requests', [AidRequestController::class, 'store']);
    Route::post('/aid-requests/{aidRequest}/respond', [AidRequestController::class, 'respond']);
    Route::get('/distributions', function () {
        $profile = auth()->user()->beneficiaryProfile;
        if (! $profile) {
            return response()->json([]);
        }

        return response()->json(Distribution::where(function ($query) use ($profile): void {
            $query->where('beneficiary_profile_id', $profile->id)
                ->orWhereHas('aidRequest', fn ($aidRequestQuery) => $aidRequestQuery
                    ->where('beneficiary_profile_id', $profile->id));
        })->with([
                'items',
                'statusHistories',
                'proofs',
                'validation',
                'issues',
                'city',
                'region',
                'campaign',
                'aidRequest',
                'beneficiaryProfile.user',
                'aidRequest.beneficiaryProfile.user',
            ])->latest()->get());
    });
});

Route::middleware(['auth', 'role:distributor'])->prefix('/distributor')->group(function (): void {
    Route::get('/distributions', [DistributionController::class, 'index']);
    Route::patch('/distributions/{distribution}/status', [DistributionController::class, 'transition']);
    Route::patch('/distributions/{distribution}/items', [DistributionController::class, 'updateItems']);
    Route::post('/distributions/{distribution}/proof', [DistributionController::class, 'proof']);
    Route::get('/distributions/{distribution}/proofs/{proof}', [DistributionController::class, 'downloadProof']);
    Route::post('/distributions/{distribution}/issues', [DistributionController::class, 'issue']);
});

Route::middleware(['auth', 'role:admin'])->prefix('/admin')->group(function (): void {
    Route::get('/dashboard', [AdminController::class, 'dashboard']);
    Route::get('/settings', [AdminController::class, 'settings']);
    Route::put('/settings', [AdminController::class, 'updateSettings']);
    Route::get('/users', [AdminController::class, 'users']);
    Route::post('/users', [AdminController::class, 'createUser']);
    Route::patch('/users/{user}/status', [AdminController::class, 'updateUser']);

    Route::get('/campaigns', [AdminController::class, 'campaigns']);
    Route::post('/campaigns', [AdminController::class, 'createCampaign']);
    Route::patch('/campaigns/{campaign}', [AdminController::class, 'updateCampaign']);
    Route::patch('/campaigns/{campaign}/status', [AdminController::class, 'campaignAction']);
    Route::delete('/campaigns/{campaign}', [AdminController::class, 'deleteCampaign']);

    Route::get('/donations', [AdminController::class, 'donations']);
    Route::get('/donations/stats', [AdminController::class, 'donationStats']);
    Route::post('/donations/{donation}/refund', [AdminController::class, 'refundDonation']);

    Route::get('/beneficiaries', [AdminController::class, 'beneficiaries']);
    Route::patch('/beneficiaries/{profile}/verification', [AdminController::class, 'verifyBeneficiary']);

    Route::get('/volunteers', [AdminController::class, 'volunteers']);
    Route::get('/volunteer-certificates/{certificate}/download', [AdminController::class, 'downloadVolunteerCertificate']);
    Route::patch('/volunteers/{profile}/review', [AdminController::class, 'reviewVolunteer']);
    Route::get('/volunteer-applications', [AdminController::class, 'applications']);
    Route::post('/volunteer-sessions', [AdminController::class, 'createSession']);
    Route::patch('/volunteer-sessions/{session}', [AdminController::class, 'updateSession']);
    Route::patch('/volunteer-applications/{application}/review', [AdminController::class, 'reviewApplication']);
    Route::patch('/volunteer-applications/{application}/attendance', [AdminController::class, 'attendance']);

    Route::get('/aid-requests', [AdminController::class, 'aidRequests']);
    Route::patch('/aid-requests/{aidRequest}/review', [AdminController::class, 'reviewAid']);
    Route::patch('/aid-documents/{document}/verification', [AdminController::class, 'verifyAidDocument']);

    Route::get('/distributions', [AdminController::class, 'distributions']);
    Route::post('/distributions', [AdminController::class, 'createDistribution']);
    Route::get('/distributions/{distribution}/proofs/{proof}', [AdminController::class, 'downloadDistributionProof']);
    Route::post('/distributions/{distribution}/validate', [AdminController::class, 'validateDistribution']);
    Route::patch('/distributions/{distribution}', [AdminController::class, 'updateDistribution']);

    Route::get('/community/posts', [AdminController::class, 'posts']);
    Route::post('/community/posts', [AdminController::class, 'createPost']);
    Route::patch('/community/posts/{post}', [AdminController::class, 'updatePost']);
    Route::patch('/community/posts/{post}/moderate', [AdminController::class, 'moderatePost']);
    Route::delete('/community/posts/{post}', [AdminController::class, 'deletePost']);
    Route::patch('/community/comments/{comment}/moderate', [AdminController::class, 'moderateComment']);
});
