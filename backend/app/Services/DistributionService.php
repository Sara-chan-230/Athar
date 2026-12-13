<?php

namespace App\Services;

use App\Models\Distribution;
use App\Models\DistributionIssue;
use App\Models\DistributionStatusHistory;
use App\Models\DistributionProof;
use App\Models\User;
use App\Notifications\DistributionUpdateNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DistributionService
{
    public function __construct(private readonly BeneficiaryNotificationService $beneficiaryNotifications) {}

    public function forDistributor(User $user)
    {
        $profile = $user->distributorProfile;
        if (! $profile) {
            abort(403, 'A distributor profile is required.');
        }

        return Distribution::query()
            ->where('distributor_id', $profile->id)
            ->with([
                'items',
                'statusHistories',
                'proofs',
                'validation',
                'issues',
                'city',
                'region',
                'campaign',
                'aidRequest',
                'beneficiaryProfile.user',
                'distributor.user',
            ])
            ->latest('scheduled_at')
            ->get();
    }

    public function transition(Distribution $distribution, User $actor, array $data): Distribution
    {
        if (! $actor->distributorProfile ||
            $distribution->distributor_id !== $actor->distributorProfile->id) {
            abort(403, 'This distribution is not assigned to your account.');
        }
        $allowed = [
            'accepted',
            'picked_up',
            'in_progress',
            'delivered',
            'issue',
        ];
        if (! in_array($data['status'], $allowed, true)) {
            abort(403, 'Distributors cannot validate or complete final delivery.');
        }
        $previousStatus = $distribution->status;
        $validTransitions = [
            'assigned' => ['accepted'],
            'accepted' => ['picked_up'],
            'picked_up' => ['in_progress'],
            'in_progress' => ['delivered', 'issue'],
            'issue' => ['in_progress'],
        ];
        if (! in_array($data['status'], $validTransitions[$previousStatus] ?? [], true)) {
            abort(422, "Invalid delivery transition from {$previousStatus}.");
        }

        return DB::transaction(function () use ($distribution, $actor, $data): Distribution {
            $previous = $distribution->status;
            $distribution->update([
                'status' => $data['status'],
                'note' => $data['note'] ?? $distribution->note,
                'progress_percentage' => match ($data['status']) {
                    'accepted' => 25,
                    'picked_up' => 40,
                    'in_progress' => 65,
                    'delivered' => 90,
                    'issue' => $distribution->progress_percentage,
                },
            ]);
            DistributionStatusHistory::create([
                'distribution_id' => $distribution->id,
                'actor_id' => $actor->id,
                'previous_status' => $previous,
                'new_status' => $data['status'],
                'note' => $data['note'] ?? null,
            ]);
            $this->beneficiaryNotifications->distributionUpdated(
                $distribution,
                $data['status'] === 'issue' ? 'Your delivery needs attention' : 'Your assistance was updated',
                "{$distribution->reference} is now ".str_replace('_', ' ', $data['status']).'.',
                $data['status'] === 'issue' ? 'error' : 'info',
            );

            return $distribution->refresh();
        });
    }

    public function uploadProof(Distribution $distribution, User $actor, array $data): Distribution
    {
        $this->ensureAssignedTo($distribution, $actor);
        if (! in_array($distribution->status, ['in_progress', 'delivered'], true)) {
            abort(422, 'Proof can only be submitted after pickup and during or after delivery.');
        }
        $file = $data['proof'];
        $path = $file->store('distribution-proofs', 'local');
        return DB::transaction(function () use ($distribution, $actor, $data, $file, $path): Distribution {
            $previous = $distribution->status;
            $distribution->proofs()->create([
                'uploaded_by' => $actor->id,
                'original_name' => $file->getClientOriginalName(),
                'stored_path' => $path,
                'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
                'file_size' => $file->getSize(),
                'proof_type' => $data['proof_type'] ?? 'delivery',
            ]);
            $distribution->update([
                'status' => 'awaiting_validation',
                'progress_percentage' => 92,
                'note' => $data['note'] ?? $distribution->note,
            ]);
            DistributionStatusHistory::create([
                'distribution_id' => $distribution->id,
                'actor_id' => $actor->id,
                'previous_status' => $previous,
                'new_status' => 'awaiting_validation',
                'note' => $data['note'] ?? null,
            ]);
            $this->beneficiaryNotifications->distributionUpdated(
                $distribution,
                'Delivery proof submitted',
                "The delivery proof for {$distribution->reference} is awaiting Athar review.",
                'info',
            );

            return $distribution->refresh()->load(['items', 'proofs', 'statusHistories', 'validation', 'issues']);
        });
    }

    public function updateItems(Distribution $distribution, User $actor, array $data): Distribution
    {
        $this->ensureAssignedTo($distribution, $actor);
        if ($distribution->status !== 'in_progress') {
            abort(422, 'Delivered quantities can only be updated while a delivery is in progress.');
        }

        return DB::transaction(function () use ($distribution, $data): Distribution {
            foreach ($data['items'] as $itemData) {
                $item = $distribution->items()->whereKey($itemData['id'])->firstOrFail();
                if ($itemData['delivered_quantity'] > $item->expected_quantity) {
                    abort(422, "Delivered quantity for {$item->name} cannot exceed the expected quantity.");
                }
                $item->update(['delivered_quantity' => $itemData['delivered_quantity']]);
            }

            return $distribution->refresh()->load('items');
        });
    }

    public function downloadProof(
        Distribution $distribution,
        DistributionProof $proof,
        User $actor,
    ): StreamedResponse {
        $this->ensureAssignedTo($distribution, $actor);
        $proof = $distribution->proofs()->whereKey($proof->id)->firstOrFail();

        return Storage::disk('local')->download($proof->stored_path, $proof->original_name, [
            'Content-Type' => $proof->mime_type,
        ]);
    }

    public function reportIssue(Distribution $distribution, User $actor, array $data): DistributionIssue
    {
        $this->ensureAssignedTo($distribution, $actor);
        if (! in_array($distribution->status, ['assigned', 'accepted', 'picked_up', 'in_progress', 'issue'], true)) {
            abort(422, 'An issue cannot be reported for a completed or validating distribution.');
        }
        return DB::transaction(function () use ($distribution, $actor, $data): DistributionIssue {
            $previous = $distribution->status;
            $distribution->update([
                'status' => 'issue',
                'note' => $data['description'],
            ]);
            if ($previous !== 'issue') {
                DistributionStatusHistory::create([
                    'distribution_id' => $distribution->id,
                    'actor_id' => $actor->id,
                    'previous_status' => $previous,
                    'new_status' => 'issue',
                    'note' => $data['description'],
                ]);
            }

            $issue = $distribution->issues()->create([
                'reported_by' => $actor->id,
                'title' => $data['title'],
                'description' => $data['description'],
                'status' => 'open',
            ]);
            $this->beneficiaryNotifications->distributionUpdated(
                $distribution,
                'Your delivery needs attention',
                $data['description'],
                'error',
            );

            return $issue;
        });
    }

    private function ensureAssignedTo(Distribution $distribution, User $actor): void
    {
        if (! $actor->distributorProfile ||
            $distribution->distributor_id !== $actor->distributorProfile->id) {
            abort(403, 'This distribution is not assigned to your account.');
        }
    }

    private function notifyDistributor(
        Distribution $distribution,
        string $preference,
        string $title,
        string $message,
        string $tone,
    ): void {
        $user = $distribution->loadMissing('distributor.user')->distributor?->user;
        if (! $user) {
            return;
        }
        $preferences = $user->notification_preferences ?? [];
        if (($preferences[$preference] ?? true) !== true) {
            return;
        }

        $user->notify(new DistributionUpdateNotification($title, $message, $tone));
    }

    public function validate(Distribution $distribution, User $admin, array $data): Distribution
    {
        if ($distribution->status !== 'awaiting_validation' && $distribution->status !== 'delivered') {
            abort(422, 'This distribution is not awaiting validation.');
        }

        return DB::transaction(function () use ($distribution, $admin, $data): Distribution {
            $status = $data['status'];
            if (! in_array($status, ['validated', 'changes_requested', 'rejected'], true)) {
                abort(422, 'Invalid validation status.');
            }

            $distribution->validation()->updateOrCreate(
                ['distribution_id' => $distribution->id],
                [
                    'validated_by' => $admin->id,
                    'status' => $status,
                    'note' => $data['note'] ?? null,
                ],
            );

            $nextStatus = $status === 'validated' ? 'completed' : 'in_progress';
            $previous = $distribution->status;
            $distribution->update([
                'status' => $nextStatus,
                'progress_percentage' => $status === 'validated' ? 100 : 82,
            ]);
            DistributionStatusHistory::create([
                'distribution_id' => $distribution->id,
                'actor_id' => $admin->id,
                'previous_status' => $previous,
                'new_status' => $nextStatus,
                'note' => $data['note'] ?? null,
            ]);
            $this->beneficiaryNotifications->distributionUpdated(
                $distribution,
                $status === 'validated' ? 'Your assistance was confirmed' : 'Your assistance needs an update',
                $data['note'] ?? ($status === 'validated' ? 'The delivery has been confirmed.' : 'The Athar team is coordinating an update.'),
                $status === 'validated' ? 'success' : 'info',
            );
            $this->notifyDistributor(
                $distribution,
                'validationUpdates',
                $status === 'validated' ? 'Delivery validated' : 'Delivery needs an update',
                $status === 'validated'
                    ? "{$distribution->reference} was validated by the administration."
                    : "The administration requested changes to {$distribution->reference}.",
                $status === 'validated' ? 'success' : 'warning',
            );

            return $distribution->refresh();
        });
    }
}
