<?php

namespace App\Models;

use Database\Factories\BeneficiaryVerificationHistoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BeneficiaryVerificationHistory extends Model
{
    /** @use HasFactory<BeneficiaryVerificationHistoryFactory> */
    use HasFactory;

    protected $guarded = [];
}
