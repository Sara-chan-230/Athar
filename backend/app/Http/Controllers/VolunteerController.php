<?php

namespace App\Http\Controllers;

use App\Http\Requests\VolunteerApplicationRequest;
use App\Models\VolunteerApplication;
use App\Services\VolunteerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VolunteerController extends Controller
{
    public function __construct(private readonly VolunteerService $volunteerService) {}

    public function store(VolunteerApplicationRequest $request): JsonResponse
    {
        $application = $this->volunteerService->apply(
            $request->validated(),
            $request->user(),
        );

        return response()->json(['ok' => true, 'application' => $application], 201);
    }

    public function cancel(Request $request, VolunteerApplication $application): JsonResponse
    {
        return response()->json([
            'application' => $this->volunteerService->cancel($application, $request->user()),
        ]);
    }
}
