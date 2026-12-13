<?php

namespace App\Models;

use Database\Factories\VolunteerApplicationStatusHistoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VolunteerApplicationStatusHistory extends Model
{
    /** @use HasFactory<VolunteerApplicationStatusHistoryFactory> */
    use HasFactory;

    protected $fillable = [
        'volunteer_application_id',
        'actor_id',
        'previous_status',
        'new_status',
        'note',
    ];

    public function application(): BelongsTo
    {
        return $this->belongsTo(VolunteerApplication::class, 'volunteer_application_id');
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}
