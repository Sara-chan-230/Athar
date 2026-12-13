<?php

namespace App\Models;

use Database\Factories\AidRequestStatusHistoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AidRequestStatusHistory extends Model
{
    /** @use HasFactory<AidRequestStatusHistoryFactory> */
    use HasFactory;

    protected $guarded = [];
}
