<?php

namespace App\Models;

use Database\Factories\DistributionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Distribution extends Model
{
    /** @use HasFactory<DistributionFactory> */
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'created_by', 'distributor_id', 'beneficiary_profile_id', 'campaign_id',
        'aid_request_id', 'region_id', 'city_id', 'reference', 'title', 'location',
        'recipient_label', 'beneficiary_count', 'scheduled_at', 'status', 'progress_percentage', 'note',
    ];

    protected function casts(): array
    {
        return ['scheduled_at' => 'datetime'];
    }

    public function distributor(): BelongsTo
    {
        return $this->belongsTo(DistributorProfile::class, 'distributor_id');
    }

    public function beneficiaryProfile(): BelongsTo
    {
        return $this->belongsTo(BeneficiaryProfile::class, 'beneficiary_profile_id');
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function region(): BelongsTo
    {
        return $this->belongsTo(Region::class);
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    public function aidRequest(): BelongsTo
    {
        return $this->belongsTo(AidRequest::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(DistributionItem::class);
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(DistributionStatusHistory::class);
    }

    public function proofs(): HasMany
    {
        return $this->hasMany(DistributionProof::class);
    }

    public function issues(): HasMany
    {
        return $this->hasMany(DistributionIssue::class);
    }

    public function validation(): HasOne
    {
        return $this->hasOne(DistributionValidation::class);
    }
}
