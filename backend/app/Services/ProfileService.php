<?php

namespace App\Services;

use App\Models\BeneficiaryProfile;
use App\Models\DistributorProfile;
use App\Models\HelperProfile;
use App\Models\User;
use App\Models\VolunteerCertificate;
use App\Models\VolunteerProfile;
use Illuminate\Support\Facades\DB;

class ProfileService
{
    public function uploadVolunteerCertificate(User $user, array $data): VolunteerCertificate
    {
        $profile = $user->volunteerProfile()->firstOrFail();
        $file = $data['certificate'];
        $path = $file->store('volunteer-certificates', 'local');

        return $profile->certificates()->create([
            'verified_by' => null,
            'original_name' => $file->getClientOriginalName(),
            'stored_path' => $path,
            'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
            'file_size' => $file->getSize(),
            'notes' => $data['notes'] ?? null,
        ]);
    }

    public function dashboard(User $user): array
    {
        return [
            'user' => $user->load(['roles', 'city']),
            'helper_profile' => $user->helperProfile,
            'volunteer_profile' => $user->volunteerProfile?->load(['skills', 'languages', 'certificates']),
            'beneficiary_profile' => $user->beneficiaryProfile,
            'distributor_profile' => $user->distributorProfile?->load('city'),
        ];
    }

    public function updateCommon(User $user, array $data): User
    {
        $user->update([
            'name' => $data['name'] ?? $user->name,
            'email' => $data['email'] ?? $user->email,
            'phone' => $data['phone'] ?? $user->phone,
            'city_id' => array_key_exists('city_id', $data) ? $data['city_id'] : $user->city_id,
        ]);

        return $user->refresh();
    }

    public function updateHelper(User $user, array $data): HelperProfile
    {
        $profile = $user->helperProfile()->firstOrCreate(
            ['user_id' => $user->id],
            ['helper_type' => 'individual'],
        );
        $profile->update([
            'helper_type' => $data['helper_type'] ?? $profile->helper_type,
            'organization_name' => $data['organization_name'] ?? $profile->organization_name,
            'bio' => $data['bio'] ?? $profile->bio,
        ]);

        return $profile->refresh();
    }

    public function submitVolunteerProfile(User $user, array $data): VolunteerProfile
    {
        return DB::transaction(function () use ($user, $data): VolunteerProfile {
            $profile = $user->volunteerProfile()->firstOrCreate(
                ['user_id' => $user->id],
                ['status' => 'not_started'],
            );
            $profile->update([
                'date_of_birth' => $data['date_of_birth'] ?? $profile->date_of_birth,
                'gender' => $data['gender'] ?? $profile->gender,
                'city_id' => $data['city_id'] ?? $profile->city_id,
                'address' => $data['address'] ?? $profile->address,
                'blood_type' => $data['blood_type'] ?? $profile->blood_type,
                'emergency_contact_name' => $data['emergency_contact_name'] ?? null,
                'emergency_contact_phone' => $data['emergency_contact_phone'] ?? null,
                'emergency_contact_relationship' => $data['emergency_contact_relationship'] ?? null,
                'medical_conditions' => $data['medical_conditions'] ?? null,
                'allergies' => $data['allergies'] ?? null,
                'accessibility_needs' => $data['accessibility_needs'] ?? null,
                'has_experience' => $data['has_experience'] ?? false,
                'experience_description' => $data['experience_description'] ?? null,
                'availability' => $data['availability'] ?? null,
                'preferred_time_slots' => $data['preferred_time_slots'] ?? null,
                'preferred_locations' => $data['preferred_locations'] ?? null,
                'preferred_categories' => $data['preferred_categories'] ?? null,
                'other_category' => $data['other_category'] ?? null,
                'language_preferences' => $data['languages'] ?? null,
                'other_skill' => $data['other_skill'] ?? null,
                'other_language' => $data['other_language'] ?? null,
                'max_travel_distance_km' => $data['max_travel_distance_km'] ?? null,
                'has_transportation' => $data['has_transportation'] ?? false,
                'status' => 'pending_review',
            ]);

            return $profile->refresh();
        });
    }

    public function updateBeneficiary(User $user, array $data): BeneficiaryProfile
    {
        $profile = $user->beneficiaryProfile()->firstOrCreate(
            ['user_id' => $user->id],
            ['address' => '', 'household_size' => 1, 'situation' => '', 'verification_status' => 'pending'],
        );
        $profile->update([
            'city_id' => $data['city_id'] ?? $profile->city_id,
            'address' => $data['address'] ?? $profile->address,
            'household_size' => $data['household_size'] ?? $profile->household_size,
            'situation' => $data['situation'] ?? $profile->situation,
        ]);

        return $profile->refresh();
    }

    public function updateDistributor(User $user, array $data): DistributorProfile
    {
        return DB::transaction(function () use ($user, $data): DistributorProfile {
            $user->update([
                'name' => $data['name'] ?? $user->name,
                'email' => $data['email'] ?? $user->email,
                'phone' => $data['phone'] ?? $user->phone,
            ]);
            $profile = $user->distributorProfile()->firstOrCreate(
                ['user_id' => $user->id],
                ['employee_id' => 'ATH-DIS-'.str_pad((string) $user->id, 4, '0', STR_PAD_LEFT)],
            );
            $profile->update([
                'city_id' => array_key_exists('city_id', $data) ? $data['city_id'] : $profile->city_id,
                'vehicle' => $data['vehicle'] ?? $profile->vehicle,
                'address' => array_key_exists('address', $data) ? $data['address'] : $profile->address,
            ]);

            return $profile->refresh()->load('city');
        });
    }

    public function updateDistributorPreferences(User $user, array $data): array
    {
        $user->update(['notification_preferences' => $data]);

        return $user->refresh()->notification_preferences;
    }

    public function updatePassword(User $user, string $password): void
    {
        $user->update(['password' => $password]);
    }
}
