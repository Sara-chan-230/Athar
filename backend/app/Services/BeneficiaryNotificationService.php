<?php

namespace App\Services;

use App\Models\AidRequest;
use App\Models\Distribution;
use App\Models\User;
use App\Models\BeneficiaryProfile;
use App\Notifications\BeneficiaryUpdateNotification;

class BeneficiaryNotificationService
{
    public function aidRequestUpdated(AidRequest $aidRequest, string $title, string $message, string $tone = 'info'): void
    {
        $user = $aidRequest->loadMissing('beneficiaryProfile.user')->beneficiaryProfile?->user;
        $this->send($user, 'requestUpdates', 'aid_request_update', $title, $message, $tone, '/beneficiary/requests?request='.$aidRequest->id);
    }

    public function distributionUpdated(Distribution $distribution, string $title, string $message, string $tone = 'info'): void
    {
        $distribution->loadMissing([
            'beneficiaryProfile.user',
            'aidRequest.beneficiaryProfile.user',
        ]);
        $user = $distribution->beneficiaryProfile?->user
            ?? $distribution->aidRequest?->beneficiaryProfile?->user;
        $this->send($user, 'distributionUpdates', 'distribution_update', $title, $message, $tone, '/beneficiary/distributions?distribution='.$distribution->id);
    }

    public function verificationUpdated(BeneficiaryProfile $profile, string $status, ?string $note): void
    {
        $user = $profile->loadMissing('user')->user;
        $message = 'Your beneficiary verification is now '.str_replace('_', ' ', $status).'.';
        if ($note) {
            $message .= ' '.$note;
        }
        $this->send($user, 'requestUpdates', 'aid_request_update', 'Your account verification was updated', $message, 'info', '/beneficiary/profile');
    }

    private function send(
        ?User $user,
        string $preference,
        string $type,
        string $title,
        string $message,
        string $tone,
        string $route,
    ): void {
        if (! $user) {
            return;
        }

        $preferences = $user->notification_preferences ?? [];
        if (($preferences[$preference] ?? true) !== true) {
            return;
        }

        $user->notify(new BeneficiaryUpdateNotification($type, $title, $message, $tone, $route));
    }
}
