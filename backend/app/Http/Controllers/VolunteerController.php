<?php

namespace App\Http\Controllers;

use App\Http\Requests\VolunteerApplicationRequest;
use App\Services\VolunteerService;
use Illuminate\Http\JsonResponse;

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
}
