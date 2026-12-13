<?php

namespace App\Models;

use Database\Factories\FinancialCampaignDetailFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FinancialCampaignDetail extends Model
{
    /** @use HasFactory<FinancialCampaignDetailFactory> */
    use HasFactory;

    protected $fillable = ['campaign_id', 'goal_amount', 'currency'];
}
