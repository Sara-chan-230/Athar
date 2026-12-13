<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class DistributionUpdateNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly string $title,
        private readonly string $message,
        private readonly string $tone = 'info',
    ) {}

    public function via($notifiable): array
    {
        return ['database'];
    }

    public function toDatabase($notifiable): array
    {
        return [
            'type' => 'distribution_update',
            'title' => $this->title,
            'message' => $this->message,
            'tone' => $this->tone,
            'route' => '/distributor/distributions',
        ];
    }
}
