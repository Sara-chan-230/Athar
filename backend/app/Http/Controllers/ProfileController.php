<?php

namespace App\Http\Controllers;

use App\Services\ProfileService;
use App\Models\VolunteerCertificate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    public function __construct(private readonly ProfileService $profileService) {}

    public function show(Request $request): JsonResponse
    {
        return response()->json($this->profileService->dashboard($request->user()));
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($request->user()->id)],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
        ]);

        return response()->json($this->profileService->updateCommon($request->user(), $data));
    }

    public function uploadAvatar(Request $request): JsonResponse
    {
        $data = $request->validate([
            'avatar' => ['required', 'image', 'max:2048'],
        ]);

        return response()->json($this->profileService->updateAvatar($request->user(), $data['avatar']));
    }

    public function updateHelper(Request $request): JsonResponse
    {
        $data = $request->validate([
            'helper_type' => ['sometimes', 'in:individual,organization'],
            'organization_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'bio' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json($this->profileService->updateHelper($request->user(), $data));
    }

    public function updateHelperPreferences(Request $request): JsonResponse
    {
        $data = $request->validate([
            'campaignUpdates' => ['required', 'boolean'],
            'volunteerReminders' => ['required', 'boolean'],
            'monthlySummary' => ['required', 'boolean'],
            'language' => ['required', 'in:English,Français,العربية'],
        ]);

        return response()->json($this->profileService->updateHelperPreferences($request->user(), $data));
    }

    public function submitVolunteer(Request $request): JsonResponse
    {
        $isSubmitting = $request->boolean('submit', true);
        $request->merge(['submit' => $isSubmitting]);
        $requiredListRules = $isSubmitting
            ? ['required', 'array', 'min:1']
            : ['sometimes', 'array'];
        $data = $request->validate([
            'submit' => ['required', 'boolean'],
            'date_of_birth' => ['required_if:submit,true', 'nullable', 'date', 'before_or_equal:18 years ago'],
            'gender' => ['sometimes', 'nullable', 'string', 'max:30'],
            'city' => [$isSubmitting ? 'required' : 'sometimes', 'nullable', 'string', 'max:100'],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            'address' => ['sometimes', 'nullable', 'string'],
            'blood_type' => ['sometimes', 'nullable', 'string', 'max:10'],
            'emergency_contact_name' => ['required_if:submit,true', 'nullable', 'string', 'max:255'],
            'emergency_contact_phone' => ['required_if:submit,true', 'nullable', 'string', 'max:30'],
            'emergency_contact_relationship' => ['required_if:submit,true', 'nullable', 'string', 'max:255'],
            'medical_conditions' => ['sometimes', 'nullable', 'string'],
            'allergies' => ['sometimes', 'nullable', 'string'],
            'accessibility_needs' => ['sometimes', 'nullable', 'string'],
            'has_experience' => ['required_if:submit,true', 'boolean'],
            'experience_description' => ['sometimes', 'nullable', 'string'],
            'availability' => ['required_if:submit,true', 'nullable', 'in:weekdays,weekends,both'],
            'preferred_time_slots' => $requiredListRules,
            'preferred_time_slots.*' => ['string', 'max:40'],
            'preferred_locations' => ['sometimes', 'nullable', 'string'],
            'preferred_categories' => $requiredListRules,
            'preferred_categories.*' => ['string', 'max:100'],
            'other_category' => ['sometimes', 'nullable', 'string'],
            'languages' => $requiredListRules,
            'languages.*' => ['string', 'max:100'],
            'skills' => $requiredListRules,
            'skills.*' => ['string', 'max:100'],
            'other_skill' => ['sometimes', 'nullable', 'string'],
            'other_language' => ['sometimes', 'nullable', 'string'],
            'max_travel_distance_km' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'has_transportation' => ['sometimes', 'boolean'],
        ]);
        if ($data['submit']) {
            $extraRules = [];
            foreach ([
                ['skills', 'Other', 'other_skill'],
                ['languages', 'Other', 'other_language'],
                ['preferred_categories', 'Other', 'other_category'],
            ] as [$list, $option, $field]) {
                if (in_array($option, $data[$list] ?? [], true)) {
                    $extraRules[$field] = ['required', 'string', 'max:255'];
                }
            }
            if ($extraRules) {
                $request->validate($extraRules);
            }
        }

        $profile = $this->profileService->submitVolunteerProfile(
            $request->user(),
            $data,
            $data['submit'],
        );

        return response()->json($profile, $data['submit'] ? 201 : 200);
    }

    public function uploadVolunteerPhoto(Request $request): JsonResponse
    {
        $data = $request->validate([
            'photo' => ['required', 'image', 'max:512'],
        ]);

        return response()->json($this->profileService->updateVolunteerPhoto($request->user(), $data['photo']));
    }

    public function deleteVolunteerCertificate(Request $request, VolunteerCertificate $certificate): JsonResponse
    {
        abort_unless($request->user()->volunteerProfile?->id === $certificate->volunteer_profile_id, 404);
        $this->profileService->deleteVolunteerCertificate($certificate);

        return response()->json(['message' => 'Certificate deleted.']);
    }

    public function downloadVolunteerCertificate(Request $request, VolunteerCertificate $certificate)
    {
        abort_unless($request->user()->volunteerProfile?->id === $certificate->volunteer_profile_id, 404);

        return Storage::disk('local')->download($certificate->stored_path, $certificate->original_name);
    }

    public function updateBeneficiary(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            'address' => ['sometimes', 'string', 'max:255'],
            'household_size' => ['sometimes', 'integer', 'min:1'],
            'situation' => ['sometimes', 'string'],
        ]);

        return response()->json($this->profileService->updateBeneficiary($request->user(), $data));
    }

    public function updateBeneficiaryPreferences(Request $request): JsonResponse
    {
        $data = $request->validate([
            'requestUpdates' => ['required', 'boolean'],
            'distributionUpdates' => ['required', 'boolean'],
            'communityUpdates' => ['required', 'boolean'],
        ]);

        return response()->json($this->profileService->updateBeneficiaryPreferences($request->user(), $data));
    }

    public function updateDistributor(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($request->user()->id)],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            'vehicle' => ['sometimes', 'nullable', 'string'],
            'address' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json($this->profileService->updateDistributor($request->user(), $data));
    }

    public function updateDistributorPreferences(Request $request): JsonResponse
    {
        $data = $request->validate([
            'deliveryAssignments' => ['required', 'boolean'],
            'scheduleChanges' => ['required', 'boolean'],
            'issueResponses' => ['required', 'boolean'],
            'validationUpdates' => ['required', 'boolean'],
        ]);

        return response()->json($this->profileService->updateDistributorPreferences($request->user(), $data));
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'string', 'min:12', 'confirmed'],
        ]);

        $this->profileService->updatePassword($request->user(), $data['password']);

        return response()->json(['message' => 'Password updated successfully.']);
    }

    public function uploadVolunteerCertificate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'certificate' => ['required', 'file', 'max:10240', 'mimetypes:application/pdf,image/jpeg,image/png'],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json(
            $this->profileService->uploadVolunteerCertificate($request->user(), $data),
            201,
        );
    }
}
