<?php

namespace App\Http\Controllers;

use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function __construct(private readonly NotificationService $notificationService) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'notifications' => $this->notificationService->all($request->user()),
            'unread_count' => $this->notificationService->unreadCount($request->user()),
        ]);
    }

    public function markRead(string $notification, Request $request): JsonResponse
    {
        $this->notificationService->markRead($request->user(), $notification);

        return response()->json(['ok' => true]);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $this->notificationService->markAllRead($request->user());

        return response()->json(['ok' => true]);
    }
}
