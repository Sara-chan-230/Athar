<?php

namespace App\Services;

use App\Models\Distribution;
use App\Models\DistributionIssue;
use App\Models\DistributionStatusHistory;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class DistributionService
{
    public function forDistributor(User $user)
    {
        $profile = $user->distributorProfile;
        if (! $profile) {
            abort(403, 'A distributor profile is required.');
        }

        return Distribution::query()
            ->where('distributor_id', $profile->id)
            ->with(['items', 'statusHistories', 'proofs', 'validation', 'issues'])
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

            return $distribution->refresh();
        });
    }

    public function uploadProof(Distribution $distribution, User $actor, array $data): void
    {
        if (! $actor->distributorProfile ||
            $distribution->distributor_id !== $actor->distributorProfile->id) {
            abort(403, 'This distribution is not assigned to your account.');
        }
        if (! in_array($distribution->status, ['in_progress', 'delivered'], true)) {
            abort(422, 'Proof can only be submitted after pickup and during or after delivery.');
        }
        $file = $data['proof'];
        $path = $file->store('distribution-proofs', 'local');
        $distribution->proofs()->create([
            'uploaded_by' => $actor->id,
            'original_name' => $file->getClientOriginalName(),
            'stored_path' => $path,
            'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
            'file_size' => $file->getSize(),
            'proof_type' => $data['proof_type'] ?? 'delivery',
        ]);
        $distribution->update(['status' => 'awaiting_validation', 'progress_percentage' => 92]);
    }

    public function reportIssue(Distribution $distribution, User $actor, array $data): DistributionIssue
    {
        if (! $actor->distributorProfile ||
            $distribution->distributor_id !== $actor->distributorProfile->id) {
            abort(403, 'This distribution is not assigned to your account.');
        }
        $distribution->update(['status' => 'issue']);

        return $distribution->issues()->create([
            'reported_by' => $actor->id,
            'title' => $data['title'],
            'description' => $data['description'],
            'status' => 'open',
        ]);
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

            return $distribution->refresh();
        });
    }
}
