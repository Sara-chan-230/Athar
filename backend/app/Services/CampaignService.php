<?php

namespace App\Services;

use App\Models\Campaign;
use Illuminate\Support\Collection;

class CampaignService
{
    public function activeCampaigns(): Collection
    {
        return Campaign::query()
            ->with(['category', 'city', 'financialDetails', 'volunteerDetails', 'sessions'])
            ->where('status', 'active')
            ->latest('published_at')
            ->get()
            ->map(fn (Campaign $campaign): array => $this->payload($campaign));
    }

    private function payload(Campaign $campaign): array
    {
        $financial = $campaign->financialDetails;
        $raised = $campaign->donations()
            ->whereIn('status', ['completed', 'demo', 'pending'])
            ->sum('amount');

        return [
            'id' => (string) $campaign->id,
            'type' => $campaign->type === 'financial' ? 'donation' : 'volunteer',
            'city' => $campaign->city?->name ?? '',
            'countryLabel' => 'MOROCCO',
            'category' => $campaign->category?->name ?? '',
            'title' => $campaign->title,
            'description' => $campaign->description,
            'progressPct' => $financial && (float) $financial->goal_amount > 0
                ? min(100, (int) round($raised / (float) $financial->goal_amount * 100))
                : 0,
            'raisedAmount' => (float) $raised,
            'goalAmount' => $financial ? (float) $financial->goal_amount : 0,
            'currency' => $financial?->currency ?? 'MAD',
            'schedule' => null,
            'volunteersJoined' => $campaign->sessions->count(),
            'volunteersNeeded' => $campaign->sessions->sum('capacity'),
            'imagePath' => $campaign->cover_image_path,
            'imageAlt' => $campaign->cover_alt,
            'showOnMap' => (bool) $campaign->city_id,
            'mapX' => 0,
            'mapZ' => 0,
            'elevationLabel' => $campaign->city?->name ?? '',
            'impactNote' => $campaign->summary,
        ];
    }
}
