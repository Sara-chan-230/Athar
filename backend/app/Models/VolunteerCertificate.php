<?php

namespace App\Models;

use Database\Factories\VolunteerCertificateFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VolunteerCertificate extends Model
{
    /** @use HasFactory<VolunteerCertificateFactory> */
    use HasFactory;

    protected $guarded = [];
}
