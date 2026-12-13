<?php

namespace App\Models;

use Database\Factories\CommunityCommentReportFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CommunityCommentReport extends Model
{
    /** @use HasFactory<CommunityCommentReportFactory> */
    use HasFactory;

    protected $guarded = [];
}
