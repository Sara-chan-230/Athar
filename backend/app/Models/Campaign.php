<?php

namespace App\Models;

use Database\Factories\CampaignFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Campaign extends Model
{
    /** @use HasFactory<CampaignFactory> */
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'created_by', 'category_id', 'city_id', 'title', 'slug', 'summary',
        'description', 'type', 'status', 'cover_image_path', 'cover_alt',
        'cover_video_path', 'is_featured', 'starts_at', 'ends_at',
        'published_at', 'ended_at',
    ];

    protected function casts(): array
    {
        return [
            'is_featured' => 'boolean',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'published_at' => 'datetime',
            'ended_at' => 'datetime',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(CampaignCategory::class, 'category_id');
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function financialDetails(): HasOne
    {
        return $this->hasOne(FinancialCampaignDetail::class);
    }

    public function volunteerDetails(): HasOne
    {
        return $this->hasOne(VolunteerCampaignDetail::class);
    }

    public function donations(): HasMany
    {
        return $this->hasMany(Donation::class);
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(VolunteerSession::class);
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(CampaignStatusHistory::class);
    }

    public function distributions(): HasMany
    {
        return $this->hasMany(Distribution::class);
    }
}
