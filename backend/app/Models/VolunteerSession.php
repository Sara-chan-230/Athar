<?php

namespace App\Models;

use Database\Factories\VolunteerSessionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VolunteerSession extends Model
{
    /** @use HasFactory<VolunteerSessionFactory> */
    use HasFactory;

    protected $guarded = [];
}
