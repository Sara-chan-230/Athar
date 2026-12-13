<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Services\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;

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

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            abort(401);
        }

        return response()->json([
            'user' => $this->authService->payload($user),
        ]);
    }

    public function passwordReset(Request $request): JsonResponse
    {
        $request->validate([
            'email' => ['required', 'email'],
        ]);

        Password::sendResetLink(['email' => $request->string('email')->toString()]);

        return response()->json([
            'message' => 'If an eligible account is registered, password recovery instructions have been sent.',
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'token' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $status = Password::reset(
            $credentials,
            function ($user) use ($credentials): void {
                $user->forceFill([
                    'password' => Hash::make($credentials['password']),
                    'remember_token' => null,
                ]);
                $user->save();
                DB::table('sessions')->where('user_id', $user->id)->delete();
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            abort(422, 'The password reset link is invalid or expired.');
        }

        return response()->json(['message' => 'Password reset successfully.']);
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
