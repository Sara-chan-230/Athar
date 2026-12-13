<?php

namespace App\Models;

use Database\Factories\CampaignCategoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CampaignCategory extends Model
{
    /** @use HasFactory<CampaignCategoryFactory> */
    use HasFactory;
}
