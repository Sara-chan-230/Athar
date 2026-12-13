<?php

namespace App\Services;

use App\Models\BeneficiaryProfile;
use App\Models\City;
use App\Models\DistributorProfile;
use App\Models\HelperProfile;
use App\Models\Language;
use App\Models\Skill;
use App\Models\User;
use App\Models\VolunteerCertificate;
use App\Models\VolunteerProfile;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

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
            'volunteer_profile' => $user->volunteerProfile?->load([
                'city',
                'skills',
                'languages',
                'certificates',
                'statusHistories' => fn ($query) => $query->latest(),
            ]),
            'beneficiary_profile' => $user->beneficiaryProfile?->load('city'),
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

    public function updateAvatar(User $user, UploadedFile $file): User
    {
        $path = $file->storePublicly('avatars', 'public');
        $previousPath = $user->avatar_path;
        $user->update(['avatar_path' => $path]);

        if ($previousPath && str_starts_with($previousPath, 'avatars/')) {
            Storage::disk('public')->delete($previousPath);
        }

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

    public function submitVolunteerProfile(User $user, array $data, bool $submit = true): VolunteerProfile
    {
        return DB::transaction(function () use ($user, $data, $submit): VolunteerProfile {
            $profile = $user->volunteerProfile()->firstOrCreate(
                ['user_id' => $user->id],
                ['status' => 'not_started'],
            );
            $fields = [
                'date_of_birth', 'gender', 'address', 'blood_type',
                'emergency_contact_name', 'emergency_contact_phone', 'emergency_contact_relationship',
                'medical_conditions', 'allergies', 'accessibility_needs', 'has_experience',
                'experience_description', 'availability', 'preferred_time_slots', 'preferred_locations',
                'preferred_categories', 'other_category', 'other_skill', 'other_language',
                'max_travel_distance_km', 'has_transportation',
            ];
            $updates = [];
            foreach ($fields as $field) {
                if (array_key_exists($field, $data)) {
                    $updates[$field] = $data[$field];
                }
            }
            $cityName = trim((string) ($data['city'] ?? ''));
            if ($cityName !== '') {
                $city = City::query()
                    ->whereRaw('LOWER(name) = ?', [mb_strtolower($cityName)])
                    ->first();
                $city ??= City::create(['name' => $cityName, 'region_id' => null]);
                $updates['city_id'] = $city->id;
            } elseif (! empty($data['city_id'])) {
                $updates['city_id'] = $data['city_id'];
            }
            if (array_key_exists('preferred_categories', $data)) {
                $updates['preferred_categories'] = array_values(array_filter(
                    $data['preferred_categories'],
                    fn (string $category) => $category !== 'Other',
                ));
            }
            $updates['language_preferences'] = array_key_exists('languages', $data)
                ? array_values(array_filter($data['languages'], fn (string $language) => $language !== 'Other'))
                : $profile->language_preferences;
            $updates['status'] = $submit ? 'pending_review' : 'in_progress';
            $profile->update($updates);

            if (array_key_exists('skills', $data)) {
                $skillIds = collect($data['skills'])
                    ->reject(fn (string $name) => $name === 'Other')
                    ->map(fn (string $name) => Skill::firstOrCreate(['name' => $name])->id)
                    ->all();
                $profile->skills()->sync($skillIds);
            }
            if (array_key_exists('languages', $data)) {
                $languageIds = collect($data['languages'])
                    ->reject(fn (string $name) => $name === 'Other')
                    ->map(fn (string $name) => Language::firstOrCreate(['name' => $name])->id)
                    ->all();
                $profile->languages()->sync($languageIds);
            }

            return $profile->refresh()->load(['city', 'skills', 'languages', 'certificates']);
        });
    }

    public function updateVolunteerPhoto(User $user, UploadedFile $file): VolunteerProfile
    {
        $profile = $user->volunteerProfile()->firstOrCreate(
            ['user_id' => $user->id],
            ['status' => 'not_started'],
        );
        $path = $file->storePublicly('volunteer-photos', 'public');
        $previousPath = $profile->photo_path;
        $profile->update(['photo_path' => $path]);

        if ($previousPath && str_starts_with($previousPath, 'volunteer-photos/')) {
            Storage::disk('public')->delete($previousPath);
        }

        return $profile->refresh();
    }

    public function deleteVolunteerCertificate(VolunteerCertificate $certificate): void
    {
        Storage::disk('local')->delete($certificate->stored_path);
        $certificate->delete();
    }

    public function updateBeneficiary(User $user, array $data): BeneficiaryProfile
    {
        return DB::transaction(function () use ($user, $data): BeneficiaryProfile {
            $user->update([
                'name' => $data['name'] ?? $user->name,
                'phone' => array_key_exists('phone', $data) ? $data['phone'] : $user->phone,
                'city_id' => array_key_exists('city_id', $data) ? $data['city_id'] : $user->city_id,
            ]);
            $profile = $user->beneficiaryProfile()->firstOrCreate(
                ['user_id' => $user->id],
                ['address' => '', 'household_size' => 1, 'situation' => '', 'verification_status' => 'pending'],
            );
            $profile->update([
                'city_id' => array_key_exists('city_id', $data) ? $data['city_id'] : $profile->city_id,
                'address' => $data['address'] ?? $profile->address,
                'household_size' => $data['household_size'] ?? $profile->household_size,
                'situation' => $data['situation'] ?? $profile->situation,
            ]);

            return $profile->refresh()->load('city');
        });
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

    public function updateHelperPreferences(User $user, array $data): array
    {
        $preferences = array_merge($user->notification_preferences ?? [], $data);
        $user->update(['notification_preferences' => $preferences]);

        return $user->refresh()->notification_preferences;
    }

    public function updateBeneficiaryPreferences(User $user, array $data): array
    {
        $preferences = array_merge($user->notification_preferences ?? [], $data);
        $user->update(['notification_preferences' => $preferences]);

        return $user->refresh()->notification_preferences;
    }

    public function updatePassword(User $user, string $password): void
    {
        $user->update(['password' => $password]);
    }
}
