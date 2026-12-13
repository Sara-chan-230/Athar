<?php

namespace App\Services;

use App\Models\Campaign;
use App\Models\VolunteerSession;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;

class CampaignService
{
    public function activeCampaigns(): Collection
    {
        return Campaign::query()
            ->with([
                'creator',
                'category',
                'city',
                'financialDetails',
                'volunteerDetails',
                'sessions.city',
                'sessions.applications',
            ])
            ->where('status', 'active')
            ->latest('published_at')
            ->get()
            ->map(fn (Campaign $campaign): array => $this->payload($campaign));
    }

    private function payload(Campaign $campaign): array
    {
        $financial = $campaign->financialDetails;
        $volunteer = $campaign->volunteerDetails;
        $completedDonations = $campaign->donations()->whereIn('status', ['completed', 'demo']);
        $raised = (float) (clone $completedDonations)->sum('amount');
        $donationCount = (clone $completedDonations)->count();

        $sessions = $campaign->sessions->map(fn (VolunteerSession $s): array => [
            'id' => $s->id,
            'campaign_id' => $s->campaign_id,
            'title' => $s->title,
            'location' => $s->location,
            'city' => $s->city?->name ?? $campaign->city?->name ?? 'Morocco',
            'starts_at' => $s->starts_at?->toIso8601String(),
            'ends_at' => $s->ends_at?->toIso8601String(),
            'capacity' => $s->capacity,
            'status' => $s->status,
            'participations_count' => $s->applications->where('status', '!=', 'cancelled')->count(),
        ])->values()->all();

        $totalSpots = $campaign->sessions->sum('capacity');
        $joinedSpots = collect($sessions)->sum('participations_count');
        $volunteersNeeded = $volunteer?->volunteers_needed ?? $totalSpots;

        return [
            'id' => (string) $campaign->id,
            'slug' => $campaign->slug,
            'type' => $campaign->type === 'financial' ? 'donation' : 'volunteer',
            'city' => $campaign->city?->name ?? 'Morocco',
            'countryLabel' => 'MOROCCO',
            'category' => $campaign->category?->name ?? 'Community',
            'category_id' => $campaign->category_id,
            'organizer_name' => $campaign->creator?->name ?? 'Athar Community Team',
            'title' => $campaign->title,
            'summary' => $campaign->summary,
            'description' => $campaign->description,
            'progressPct' => $financial && (float) $financial->goal_amount > 0
                ? min(100, (int) round($raised / (float) $financial->goal_amount * 100))
                : ($volunteersNeeded > 0 ? min(100, (int) round($joinedSpots / $volunteersNeeded * 100)) : 0),
            'raisedAmount' => $raised,
            'demoDonationCount' => $donationCount,
            'goalAmount' => $financial ? (float) $financial->goal_amount : 0,
            'currency' => $financial?->currency ?? 'MAD',
            'schedule' => $sessions[0]['starts_at'] ?? null,
            'volunteersJoined' => $joinedSpots,
            'volunteersNeeded' => $volunteersNeeded,
            'imagePath' => $this->mediaUrl($campaign->cover_image_path) ?? '/images/volunteering.jpg',
            'videoPath' => $this->mediaUrl($campaign->cover_video_path),
            'imageAlt' => $campaign->cover_alt ?: $campaign->title,
            'showOnMap' => (bool) $campaign->city_id,
            'mapX' => 0,
            'mapZ' => 0,
            'elevationLabel' => $campaign->city?->name ?? 'MOROCCO',
            'impactNote' => $campaign->summary,
            'is_featured' => (bool) $campaign->is_featured,
            'starts_at' => $campaign->starts_at?->toIso8601String(),
            'ends_at' => $campaign->ends_at?->toIso8601String(),
            'created_at' => $campaign->created_at?->toIso8601String(),
            'updated_at' => $campaign->updated_at?->toIso8601String(),
            'requirements' => $volunteer?->requirements,
            'min_age' => $volunteer?->minimum_age ?? 18,
            'min_interval_days' => $volunteer?->minimum_interval_days ?? 7,
            'requires_approval' => (bool) ($volunteer?->requires_approval ?? true),
            'sessions' => $sessions,
        ];
    }

    private function mediaUrl(?string $path): ?string
    {
        if (! $path) {
            return null;
        }
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://') || str_starts_with($path, '/images/')) {
            return $path;
        }

        return url(Storage::disk('public')->url($path));
    }
}
