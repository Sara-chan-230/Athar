<?php

namespace App\Models;

use Database\Factories\DistributionItemFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DistributionItem extends Model
{
    /** @use HasFactory<DistributionItemFactory> */
    use HasFactory;

    protected $guarded = [];
}
