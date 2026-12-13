<?php

namespace App\Models;

use Database\Factories\DistributionValidationFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DistributionValidation extends Model
{
    /** @use HasFactory<DistributionValidationFactory> */
    use HasFactory;

    protected $guarded = [];
}
