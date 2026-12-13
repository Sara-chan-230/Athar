<?php

namespace App\Http\Controllers;

use App\Models\AidDocument;
use App\Models\AidRequest;
use App\Services\AidService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AidRequestController extends Controller
{
    public function __construct(private readonly AidService $aidService) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->aidService->forUser($request->user()));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:aid_categories,id'],
            'title' => ['required', 'string', 'max:255'],
            'assistance_type' => ['required', 'string', 'max:255'],
            'requested_quantity' => ['required', 'string', 'max:255'],
            'affected_people' => ['sometimes', 'integer', 'min:1'],
            'amount_requested' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'urgency' => ['sometimes', 'in:critical,high,standard'],
            'summary' => ['required', 'string'],
            'situation' => ['required', 'string'],
            'why_needed' => ['required', 'string'],
            'additional_information' => ['sometimes', 'nullable', 'string'],
            'documents' => ['sometimes', 'array'],
            'documents.*' => ['file', 'max:10240', 'mimetypes:application/pdf,image/jpeg,image/png'],
            'document_category_id' => ['required_with:documents', 'integer', 'exists:document_categories,id'],
        ]);

        $aidRequest = $this->aidService->submit($request->user(), $data);
        if (! empty($data['documents'])) {
            $this->aidService->uploadDocuments(
                $aidRequest,
                $request->user(),
                $data['documents'],
                (int) $data['document_category_id'],
            );
        }

        return response()->json($aidRequest->load(['category', 'documents.category', 'statusHistories']), 201);
    }

    public function respond(AidRequest $aidRequest, Request $request): JsonResponse
    {
        $data = $request->validate([
            'message' => ['sometimes', 'nullable', 'string'],
            'documents' => ['sometimes', 'array'],
            'documents.*' => ['file', 'max:10240'],
            'document_category_id' => ['required_with:documents', 'integer', 'exists:document_categories,id'],
        ]);

        $aidRequest = $this->aidService->respond($aidRequest, $request->user(), $data);
        if (! empty($data['documents'])) {
            $this->aidService->uploadDocuments(
                $aidRequest,
                $request->user(),
                $data['documents'],
                (int) $data['document_category_id'],
            );
        }

        return response()->json($aidRequest->load(['category', 'documents.category', 'responses', 'statusHistories']));
    }

    public function review(AidRequest $aidRequest, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:pending,in_review,need_info,approved,rejected,fulfilled'],
            'decision' => ['sometimes', 'nullable', 'string', 'max:100'],
            'note' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json($this->aidService->review($aidRequest, $request->user(), $data));
    }

    public function downloadDocument(AidDocument $document, Request $request): StreamedResponse
    {
        $user = $request->user();
        $isAdmin = $user->roles()->where('name', 'admin')->exists();
        $ownsRequest = $user->beneficiaryProfile
            && $document->aidRequest
            && $document->aidRequest->beneficiary_profile_id === $user->beneficiaryProfile->id;
        abort_unless($isAdmin || $ownsRequest, 403);
        abort_unless(Storage::disk('local')->exists($document->stored_path), 404);

        return Storage::disk('local')->download(
            $document->stored_path,
            $document->original_name,
        );
    }
}
