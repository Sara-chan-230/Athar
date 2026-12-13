<?php

namespace App\Models;

use Database\Factories\VolunteerApplicationFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class VolunteerApplication extends Model
{
    /** @use HasFactory<VolunteerApplicationFactory> */
    use HasFactory;

    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'applied_at' => 'datetime',
            'reviewed_at' => 'datetime',
            'checked_in_at' => 'datetime',
        ];
    }

    public function profile(): BelongsTo
    {
        return $this->belongsTo(VolunteerProfile::class, 'volunteer_profile_id');
    }

    public function session(): BelongsTo
    {
        return $this->belongsTo(VolunteerSession::class, 'session_id');
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(VolunteerApplicationStatusHistory::class, 'volunteer_application_id');
    }
}
