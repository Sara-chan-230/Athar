<?php

namespace App\Models;

use Database\Factories\DistributionStatusHistoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DistributionStatusHistory extends Model
{
    /** @use HasFactory<DistributionStatusHistoryFactory> */
    use HasFactory;

    protected $guarded = [];
}
