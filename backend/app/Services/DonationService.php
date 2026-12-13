<?php

namespace App\Services;

use App\Models\Donation;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DonationService
{
    public function create(array $data, ?User $user = null): Donation
    {
        return DB::transaction(function () use ($data, $user): Donation {
            $reference = 'ATH-DEMO-'.strtoupper(Str::random(10));

            return Donation::create([
                'campaign_id' => (int) $data['campaignId'],
                'user_id' => $user?->id,
                'reference' => $reference,
                'receipt_number' => 'RCP-'.$reference,
                'donor_name' => $data['donorName'] ?? $user?->name ?? 'Demo Donor',
                'donor_email' => $data['donorEmail'] ?? $user?->email ?? 'demo@athar.test',
                'donor_phone' => $data['donorPhone'] ?? null,
                'donor_city' => $data['donorCity'] ?? $data['campaignCity'] ?? null,
                'amount' => $data['amount'],
                'currency' => 'MAD',
                'method' => 'demo',
                'status' => 'demo',
                'is_anonymous' => $data['isAnonymous'] ?? false,
                'message' => $data['message'] ?? null,
                'submitted_at' => now(),
                'receipt_issued_at' => now(),
            ]);
        });
    }
}
