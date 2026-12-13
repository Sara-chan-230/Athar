<?php

namespace App\Models;

use Database\Factories\CommunityPostReportFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CommunityPostReport extends Model
{
    /** @use HasFactory<CommunityPostReportFactory> */
    use HasFactory;

    protected $guarded = [];
}
