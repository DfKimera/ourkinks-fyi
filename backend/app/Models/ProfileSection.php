<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['name', 'ciphertext'])]
class ProfileSection extends Model
{
    public $timestamps = false;
}
