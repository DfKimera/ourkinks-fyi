<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['salt', 'read_token_hash', 'password_hash', 'envelope'])]
#[Hidden(['read_token_hash', 'password_hash'])]
class Share extends Model
{
    public $timestamps = false;
}
