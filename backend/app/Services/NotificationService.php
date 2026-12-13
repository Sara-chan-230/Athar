<?php

namespace App\Services;

use App\Models\User;

class NotificationService
{
    public function all(User $user)
    {
        return $user->notifications()->latest()->get();
    }

    public function unreadCount(User $user): int
    {
        return $user->unreadNotifications()->count();
    }

    public function markRead(User $user, string $id): void
    {
        $notification = $user->notifications()->whereKey($id)->firstOrFail();
        $notification->markAsRead();
    }

    public function markAllRead(User $user): void
    {
        $user->unreadNotifications->markAsRead();
    }
}
