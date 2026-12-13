<?php

namespace App\Models;

use Database\Factories\VolunteerCampaignDetailFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VolunteerCampaignDetail extends Model
{
    /** @use HasFactory<VolunteerCampaignDetailFactory> */
    use HasFactory;

    protected $fillable = [
        'campaign_id',
        'requirements',
        'minimum_age',
        'minimum_interval_days',
        'requires_approval',
    ];
}
