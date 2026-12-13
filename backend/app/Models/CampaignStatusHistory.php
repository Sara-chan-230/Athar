<?php

namespace App\Models;

use Database\Factories\CampaignStatusHistoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CampaignStatusHistory extends Model
{
    /** @use HasFactory<CampaignStatusHistoryFactory> */
    use HasFactory;

    protected $guarded = [];
}
