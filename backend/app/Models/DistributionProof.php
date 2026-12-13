<?php

namespace App\Models;

use Database\Factories\DistributionProofFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DistributionProof extends Model
{
    /** @use HasFactory<DistributionProofFactory> */
    use HasFactory;

    protected $guarded = [];
}
