<?php

namespace App\Models;

use Database\Factories\VolunteerProfileFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class VolunteerProfile extends Model
{
    /** @use HasFactory<VolunteerProfileFactory> */
    use HasFactory, SoftDeletes;

    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
            'preferred_time_slots' => 'array',
            'preferred_categories' => 'array',
            'language_preferences' => 'array',
            'has_experience' => 'boolean',
            'has_transportation' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(Skill::class, 'volunteer_skill')->withTimestamps();
    }

    public function languages(): BelongsToMany
    {
        return $this->belongsToMany(Language::class, 'volunteer_language')->withTimestamps();
    }

    public function certificates(): HasMany
    {
        return $this->hasMany(VolunteerCertificate::class);
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(VolunteerProfileStatusHistory::class);
    }

    public function applications(): HasMany
    {
        return $this->hasMany(VolunteerApplication::class);
    }
}
