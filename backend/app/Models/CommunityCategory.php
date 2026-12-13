<?php

namespace App\Models;

use Database\Factories\CommunityCategoryFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CommunityCategory extends Model
{
    /** @use HasFactory<CommunityCategoryFactory> */
    use HasFactory;

    protected $fillable = ['name', 'slug'];
}
