<?php

namespace App\Models;

use Database\Factories\AidRequestFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class AidRequest extends Model
{
    /** @use HasFactory<AidRequestFactory> */
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'beneficiary_profile_id', 'category_id', 'assigned_admin_id', 'reference',
        'title', 'assistance_type', 'requested_quantity', 'affected_people',
        'amount_requested', 'urgency', 'status', 'summary', 'situation',
        'why_needed', 'additional_information',
    ];

    protected function casts(): array
    {
        return ['amount_requested' => 'decimal:2'];
    }

    public function beneficiaryProfile(): BelongsTo
    {
        return $this->belongsTo(BeneficiaryProfile::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(AidCategory::class, 'category_id');
    }

    public function assignedAdmin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_admin_id');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(AidDocument::class);
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(AidRequestStatusHistory::class);
    }

    public function distributions(): HasMany
    {
        return $this->hasMany(Distribution::class);
    }

    public function responses(): HasMany
    {
        return $this->hasMany(AidRequestResponse::class);
    }
}
