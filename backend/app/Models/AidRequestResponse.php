<?php

namespace App\Models;

use Database\Factories\AidRequestResponseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AidRequestResponse extends Model
{
    /** @use HasFactory<AidRequestResponseFactory> */
    use HasFactory;

    protected $guarded = [];
}
