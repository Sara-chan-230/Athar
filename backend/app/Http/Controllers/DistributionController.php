<?php

namespace App\Http\Controllers;

use App\Models\Distribution;
use App\Models\DistributionProof;
use App\Services\DistributionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DistributionController extends Controller
{
    public function __construct(private readonly DistributionService $distributionService) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->distributionService->forDistributor($request->user()));
    }

    public function transition(Distribution $distribution, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'string', 'in:accepted,picked_up,in_progress,delivered,issue'],
            'note' => ['sometimes', 'nullable', 'string', 'max:5000'],
        ]);

        return response()->json(
            $this->distributionService->transition($distribution, $request->user(), $data),
        );
    }

    public function proof(Distribution $distribution, Request $request): JsonResponse
    {
        $data = $request->validate([
            'proof' => ['required', 'file', 'max:10240', 'mimetypes:application/pdf,image/jpeg,image/png,image/webp'],
            'proof_type' => ['sometimes', 'string', 'max:30'],
            'note' => ['sometimes', 'nullable', 'string', 'max:5000'],
        ]);

        return response()->json(
            $this->distributionService->uploadProof($distribution, $request->user(), $data),
        );
    }

    public function updateItems(Distribution $distribution, Request $request): JsonResponse
    {
        $data = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer', 'distinct'],
            'items.*.delivered_quantity' => ['required', 'integer', 'min:0'],
        ]);

        return response()->json(
            $this->distributionService->updateItems($distribution, $request->user(), $data),
        );
    }

    public function downloadProof(
        Distribution $distribution,
        DistributionProof $proof,
        Request $request,
    ): StreamedResponse {
        return $this->distributionService->downloadProof($distribution, $proof, $request->user());
    }

    public function issue(Distribution $distribution, Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string', 'max:5000'],
        ]);

        return response()->json(
            $this->distributionService->reportIssue($distribution, $request->user(), $data),
            201,
        );
    }

    public function validateDelivery(Distribution $distribution, Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:validated,changes_requested,rejected'],
            'note' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json(
            $this->distributionService->validate($distribution, $request->user(), $data),
        );
    }
}
