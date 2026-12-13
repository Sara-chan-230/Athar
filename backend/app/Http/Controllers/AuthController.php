<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function __construct(private readonly AuthService $authService) {}

    public function register(RegisterRequest $request): JsonResponse
    {
        $user = $this->authService->register($request->validated());
        Auth::login($user);
        $request->session()->regenerate();

        return response()->json([
            'message' => $request->validated('role') === 'helper'
                ? 'Your Helper account is ready.'
                : 'Your Beneficiary account has been submitted for verification.',
            'user' => $this->authService->payload($user),
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = $this->authService->authenticate($request->validated());
        Auth::login($user, $request->boolean('remember'));
        $request->session()->regenerate();

        return response()->json([
            'message' => 'Signed in successfully.',
            'user' => $this->authService->payload($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Signed out successfully.']);
    }

    public function passwordReset(Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'email']]);

        return response()->json([
            'message' => 'If an eligible account is registered, password recovery instructions have been sent.',
        ]);
    }

    public function internalLogin(LoginRequest $request): JsonResponse
    {
        $user = $this->authService->authenticate($request->validated());
        if (! $user->roles()->whereIn('name', ['admin', 'distributor'])->exists()) {
            abort(403, 'Internal access is restricted to administrators and distributors.');
        }
        Auth::login($user, $request->boolean('remember'));
        $request->session()->regenerate();

        return response()->json([
            'message' => 'Signed in to Athar internal operations.',
            'user' => $this->authService->payload($user),
        ]);
    }
}
