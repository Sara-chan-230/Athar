<?php

namespace App\Services;

use App\Models\User;
use App\Models\VolunteerApplication;
use App\Models\VolunteerSession;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VolunteerService
{
    public function apply(array $data, User $user): VolunteerApplication
    {
        return DB::transaction(function () use ($data, $user): VolunteerApplication {
            $profile = $user->volunteerProfile;
            if (! $profile) {
                abort(422, 'A volunteer profile is required.');
            }
            if ($profile->status !== 'approved') {
                abort(422, 'An approved volunteer profile is required to request a session.');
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

            if (! $session || $session->status !== 'open' || $session->starts_at->isPast()) {
                abort(422, 'This campaign has no available session.');
            }

            $existing = VolunteerApplication::where('volunteer_profile_id', $profile->id)
                ->where('session_id', $session->id)
                ->first();
            if ($existing && $existing->status !== 'cancelled') {
                throw ValidationException::withMessages([
                    'sessionId' => 'You already have an active request for this session.',
                ]);
            }

            $registeredCount = VolunteerApplication::where('session_id', $session->id)
                ->whereIn('status', ['pending', 'approved'])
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

    public function cancel(VolunteerApplication $application, User $user): VolunteerApplication
    {
        return DB::transaction(function () use ($application, $user): VolunteerApplication {
            $application = VolunteerApplication::query()
                ->whereKey($application->id)
                ->with('session')
                ->lockForUpdate()
                ->firstOrFail();
            abort_unless($application->profile()->where('user_id', $user->id)->exists(), 404);

            if (! in_array($application->status, ['pending', 'approved'], true)
                || $application->attendance_status === 'attended'
                || ! $application->session
                || $application->session->starts_at->isPast()) {
                abort(422, 'Only upcoming pending or approved participation can be cancelled.');
            }

            $previousStatus = $application->status;
            $application->update(['status' => 'cancelled']);
            $application->statusHistories()->create([
                'actor_id' => $user->id,
                'previous_status' => $previousStatus,
                'new_status' => 'cancelled',
                'note' => 'Cancelled by volunteer.',
            ]);

            return $application->refresh()->load(['session.city', 'session.campaign']);
        });
    }
}
