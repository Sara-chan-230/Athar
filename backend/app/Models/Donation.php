<?php

namespace App\Models;

use Database\Factories\DonationFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Donation extends Model
{
    /** @use HasFactory<DonationFactory> */
    use HasFactory;

    protected $fillable = [
        'campaign_id', 'user_id', 'reference', 'transaction_reference',
        'receipt_number', 'donor_name', 'donor_email', 'donor_phone',
        'donor_city', 'amount', 'currency', 'method', 'status',
        'is_anonymous', 'message', 'submitted_at', 'refunded_at', 'receipt_issued_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'is_anonymous' => 'boolean',
            'submitted_at' => 'datetime',
            'refunded_at' => 'datetime',
            'receipt_issued_at' => 'datetime',
        ];
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(DonationStatusHistory::class);
    }
}
