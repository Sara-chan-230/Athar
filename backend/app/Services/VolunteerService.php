<?php

namespace App\Services;

use App\Models\User;
use App\Models\VolunteerApplication;
use App\Models\VolunteerSession;
use Illuminate\Support\Facades\DB;

class VolunteerService
{
    public function apply(array $data, User $user): VolunteerApplication
    {
        return DB::transaction(function () use ($data, $user): VolunteerApplication {
            $profile = $user->volunteerProfile;
            if (! $profile) {
                abort(422, 'A volunteer profile is required.');
            }

            $session = isset($data['sessionId'])
                ? VolunteerSession::whereKey($data['sessionId'])
                    ->where('campaign_id', (int) $data['campaignId'])
                    ->lockForUpdate()
                    ->first()
                : null;

            if (! $session) {
                $session = VolunteerSession::query()
                    ->where('campaign_id', (int) $data['campaignId'])
                    ->where('status', 'open')
                    ->where('starts_at', '>', now())
                    ->oldest('starts_at')
                    ->lockForUpdate()
                    ->first();
            }

            if (! $session) {
                abort(422, 'This campaign has no available session.');
            }

            $registeredCount = VolunteerApplication::where('session_id', $session->id)
                ->where('status', '!=', 'cancelled')
                ->count();
            if ($registeredCount >= $session->capacity) {
                abort(422, 'This session is full.');
            }

            return VolunteerApplication::updateOrCreate(
                [
                    'volunteer_profile_id' => $profile->id,
                    'session_id' => $session->id,
                ],
                [
                    'status' => 'pending',
                    'attendance_status' => 'pending',
                    'motivation' => $data['notes'] ?? null,
                    'applied_at' => now(),
                ],
            );
        });
    }
}
