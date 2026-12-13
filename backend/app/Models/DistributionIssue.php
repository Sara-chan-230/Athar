<?php

namespace App\Models;

use Database\Factories\DistributionIssueFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DistributionIssue extends Model
{
    /** @use HasFactory<DistributionIssueFactory> */
    use HasFactory;

    protected $guarded = [];
}
