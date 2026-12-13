<?php

namespace App\Models;

use Database\Factories\CommunityMediaFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CommunityMedia extends Model
{
    /** @use HasFactory<CommunityMediaFactory> */
    use HasFactory;

    protected $guarded = [];
}
