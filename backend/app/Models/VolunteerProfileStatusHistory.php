<?php

namespace App\Models;

use Database\Factories\VolunteerProfileStatusHistoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VolunteerProfileStatusHistory extends Model
{
    /** @use HasFactory<VolunteerProfileStatusHistoryFactory> */
    use HasFactory;

    protected $guarded = [];
}
