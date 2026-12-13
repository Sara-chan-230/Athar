<?php

namespace App\Models;

use Database\Factories\HelperProfileFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class HelperProfile extends Model
{
    /** @use HasFactory<HelperProfileFactory> */
    use HasFactory;

    protected $fillable = ['user_id', 'helper_type', 'organization_name', 'bio'];
}
