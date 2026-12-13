<?php

namespace App\Services;

use App\Models\BeneficiaryProfile;
use App\Models\City;
use App\Models\HelperProfile;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthService
{
    public function register(array $data): User
    {
        return DB::transaction(function () use ($data): User {
            $city = ! empty($data['city'])
                ? City::firstOrCreate(['name' => $data['city']], ['region_id' => null])
                : null;
            $user = User::create([
                'name' => $data['full_name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'phone' => $data['phone'],
                'status' => 'active',
                'city_id' => $city?->id,
            ]);

            $role = Role::firstOrCreate(
                ['name' => $data['role']],
                ['label' => ucfirst($data['role'])],
            );
            $user->roles()->syncWithoutDetaching([$role->id]);

            if ($data['role'] === 'helper') {
                HelperProfile::create([
                    'user_id' => $user->id,
                    'helper_type' => $data['helper_type'] ?? 'individual',
                    'organization_name' => $data['organization_name'] ?? null,
                    'bio' => $data['bio'] ?? null,
                ]);
            } else {
                BeneficiaryProfile::create([
                    'user_id' => $user->id,
                    'address' => $data['address'] ?? '',
                    'household_size' => $data['household_size'] ?? 1,
                    'situation' => $data['situation'] ?? '',
                    'national_id_encrypted' => isset($data['national_id']) ? encrypt($data['national_id']) : null,
                    'national_id_masked' => isset($data['national_id']) ? '••••• '.substr($data['national_id'], -4) : null,
                    'verification_status' => 'pending',
                ]);
            }

            return $user;
        });
    }

    public function authenticate(array $credentials): User
    {
        $user = User::where('email', $credentials['email'])->first();
        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'Invalid email or password.']);
        }
        if ($user->status !== 'active') {
            throw ValidationException::withMessages([
                'email' => 'This account cannot access Athar right now.',
            ]);
        }

        return $user;
    }

    public function payload(User $user): array
    {
        $role = $user->roles()
            ->whereIn('name', ['admin', 'helper', 'beneficiary', 'distributor'])
            ->value('name');

        return [
            'id' => $user->id,
            'full_name' => $user->name,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'city' => $user->city?->name ?? '',
            'avatar_path' => $user->avatar_path,
            'role' => $role ?? 'helper',
            'status' => $user->status,
        ];
    }
}
