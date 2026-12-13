<?php

namespace App\Services;

use App\Models\AidDocument;
use App\Models\AidRequest;
use App\Models\AidRequestStatusHistory;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AidService
{
    public function __construct(private readonly BeneficiaryNotificationService $beneficiaryNotifications) {}

    public function forUser(User $user)
    {
        return AidRequest::query()
            ->where('beneficiary_profile_id', $user->beneficiaryProfile?->id)
            ->with(['category', 'documents.category', 'statusHistories'])
            ->latest()
            ->get();
    }

    public function submit(User $user, array $data)
    {
        return DB::transaction(function () use ($user, $data): AidRequest {
            $profile = $user->beneficiaryProfile;
            if (! $profile || $profile->verification_status !== 'approved') {
                abort(403, 'Beneficiary verification is required.');
            }

            $request = AidRequest::create([
                'beneficiary_profile_id' => $profile->id,
                'category_id' => $data['category_id'],
                'assigned_admin_id' => null,
                'reference' => 'REQ-'.now()->format('y').'-'.strtoupper(Str::random(6)),
                'title' => $data['title'],
                'assistance_type' => $data['assistance_type'],
                'requested_quantity' => $data['requested_quantity'],
                'affected_people' => $data['affected_people'] ?? $profile->household_size,
                'amount_requested' => $data['amount_requested'] ?? null,
                'urgency' => $data['urgency'] ?? 'standard',
                'status' => 'pending',
                'summary' => $data['summary'],
                'situation' => $data['situation'],
                'why_needed' => $data['why_needed'],
                'additional_information' => $data['additional_information'] ?? null,
            ]);

            AidRequestStatusHistory::create([
                'aid_request_id' => $request->id,
                'actor_id' => $user->id,
                'previous_status' => null,
                'new_status' => 'pending',
                'decision' => 'Submitted',
                'note' => 'Aid request submitted.',
            ]);
            $this->beneficiaryNotifications->aidRequestUpdated(
                $request,
                'Your request has been received',
                "{$request->reference} is now in the submitted queue.",
                'success',
            );

            return $request->load(['documents', 'statusHistories']);
        });
    }

    public function respond(AidRequest $aidRequest, User $user, array $data)
    {
        if (! $user->beneficiaryProfile ||
            $aidRequest->beneficiary_profile_id !== $user->beneficiaryProfile->id) {
            abort(403, 'This aid request does not belong to your account.');
        }
        if ($aidRequest->status !== 'need_info') {
            abort(422, 'This request is not waiting for additional information.');
        }

        if (! empty($data['message'])) {
            $aidRequest->responses()->create([
                'beneficiary_profile_id' => $user->beneficiaryProfile->id,
                'message' => $data['message'],
            ]);
        }

        return $aidRequest->refresh();
    }

    public function uploadDocuments(AidRequest $aidRequest, User $user, array $files, int $categoryId): void
    {
        foreach ($files as $file) {
            $path = $file->store('aid-documents', 'local');
            AidDocument::create([
                'aid_request_id' => $aidRequest->id,
                'category_id' => $categoryId,
                'verified_by' => null,
                'original_name' => $file->getClientOriginalName(),
                'stored_path' => $path,
                'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
                'file_size' => $file->getSize(),
                'uploaded_at' => now(),
            ]);
        }
    }

    public function review(AidRequest $aidRequest, User $admin, array $data): AidRequest
    {
        $previous = $aidRequest->status;
        $validTransitions = [
            'pending' => ['in_review', 'need_info', 'approved', 'rejected'],
            'in_review' => ['need_info', 'approved', 'rejected'],
            'need_info' => ['in_review', 'approved', 'rejected'],
            'approved' => ['fulfilled'],
            'rejected' => [],
            'fulfilled' => [],
        ];
        if (! in_array($data['status'], $validTransitions[$previous] ?? [], true)) {
            abort(422, "Invalid aid request transition from {$previous}.");
        }
        $aidRequest->update([
            'status' => $data['status'],
            'assigned_admin_id' => $admin->id,
        ]);
        AidRequestStatusHistory::create([
            'aid_request_id' => $aidRequest->id,
            'actor_id' => $admin->id,
            'previous_status' => $previous,
            'new_status' => $data['status'],
            'decision' => $data['decision'] ?? 'Administrative review',
            'note' => $data['note'] ?? null,
        ]);
        $statusLabel = str_replace('_', ' ', $data['status']);
        $message = "{$aidRequest->reference} is now {$statusLabel}.";
        if (! empty($data['note'])) {
            $message .= ' '.$data['note'];
        }
        $this->beneficiaryNotifications->aidRequestUpdated(
            $aidRequest,
            'Your aid request was updated',
            $message,
            $data['status'] === 'approved' || $data['status'] === 'fulfilled' ? 'success' : 'info',
        );

        return $aidRequest->refresh();
    }
}
