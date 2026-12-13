<?php

namespace App\Models;

use Database\Factories\DonationStatusHistoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DonationStatusHistory extends Model
{
    /** @use HasFactory<DonationStatusHistoryFactory> */
    use HasFactory;

    protected $guarded = [];
}
