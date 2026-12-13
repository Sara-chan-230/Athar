<?php

namespace App\Models;

use Database\Factories\DistributorProfileFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DistributorProfile extends Model
{
    /** @use HasFactory<DistributorProfileFactory> */
    use HasFactory;

    protected $guarded = [];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function distributions(): HasMany
    {
        return $this->hasMany(Distribution::class, 'distributor_id');
    }
}
