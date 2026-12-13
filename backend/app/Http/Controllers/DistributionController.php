<?php

namespace App\Http\Controllers;

use App\Models\Distribution;
use App\Services\DistributionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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
            'status' => ['required', 'string'],
            'note' => ['sometimes', 'nullable', 'string'],
        ]);

        return response()->json(
            $this->distributionService->transition($distribution, $request->user(), $data),
        );
    }

    public function proof(Distribution $distribution, Request $request): JsonResponse
    {
        $data = $request->validate([
            'proof' => ['required', 'file', 'max:10240'],
            'proof_type' => ['sometimes', 'string', 'max:30'],
        ]);

        $this->distributionService->uploadProof($distribution, $request->user(), $data);

        return response()->json($distribution->refresh()->load('proofs'));
    }

    public function issue(Distribution $distribution, Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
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
