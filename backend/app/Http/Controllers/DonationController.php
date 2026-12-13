<?php

namespace App\Http\Controllers;

use App\Http\Requests\DonationRequest;
use App\Services\DonationService;
use Illuminate\Http\JsonResponse;

class DonationController extends Controller
{
    public function __construct(private readonly DonationService $donationService) {}

    public function store(DonationRequest $request): JsonResponse
    {
        $donation = $this->donationService->create(
            $request->validated(),
            $request->user(),
        );

        return response()->json(['ok' => true, 'donation' => $donation], 201);
    }
}
