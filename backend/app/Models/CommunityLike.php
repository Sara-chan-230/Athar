<?php

namespace App\Models;

use Database\Factories\CommunityLikeFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CommunityLike extends Model
{
    /** @use HasFactory<CommunityLikeFactory> */
    use HasFactory;

    protected $fillable = ['post_id', 'user_id'];
}
