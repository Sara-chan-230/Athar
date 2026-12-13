<?php

namespace App\Http\Controllers;

use App\Services\ProfileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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
        ]);

        return response()->json($this->profileService->updateCommon($request->user(), $data));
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

    public function submitVolunteer(Request $request): JsonResponse
    {
        $data = $request->validate([
            'date_of_birth' => ['sometimes', 'nullable', 'date'],
            'gender' => ['sometimes', 'nullable', 'string', 'max:30'],
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            'address' => ['sometimes', 'nullable', 'string'],
            'blood_type' => ['sometimes', 'nullable', 'string', 'max:10'],
            'emergency_contact_name' => ['sometimes', 'nullable', 'string'],
            'emergency_contact_phone' => ['sometimes', 'nullable', 'string'],
            'emergency_contact_relationship' => ['sometimes', 'nullable', 'string'],
            'medical_conditions' => ['sometimes', 'nullable', 'string'],
            'allergies' => ['sometimes', 'nullable', 'string'],
            'accessibility_needs' => ['sometimes', 'nullable', 'string'],
            'has_experience' => ['sometimes', 'boolean'],
            'experience_description' => ['sometimes', 'nullable', 'string'],
            'availability' => ['sometimes', 'nullable', 'in:weekdays,weekends,both'],
            'preferred_time_slots' => ['sometimes', 'nullable', 'array'],
            'preferred_locations' => ['sometimes', 'nullable', 'string'],
            'preferred_categories' => ['sometimes', 'nullable', 'array'],
            'other_category' => ['sometimes', 'nullable', 'string'],
            'languages' => ['sometimes', 'nullable', 'array'],
            'other_skill' => ['sometimes', 'nullable', 'string'],
            'other_language' => ['sometimes', 'nullable', 'string'],
            'max_travel_distance_km' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'has_transportation' => ['sometimes', 'boolean'],
        ]);

        return response()->json(
            $this->profileService->submitVolunteerProfile($request->user(), $data),
            201,
        );
    }

    public function updateBeneficiary(Request $request): JsonResponse
    {
        $data = $request->validate([
            'city_id' => ['sometimes', 'nullable', 'integer', 'exists:cities,id'],
            'address' => ['sometimes', 'string', 'max:255'],
            'household_size' => ['sometimes', 'integer', 'min:1'],
            'situation' => ['sometimes', 'string'],
        ]);

        return response()->json($this->profileService->updateBeneficiary($request->user(), $data));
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
