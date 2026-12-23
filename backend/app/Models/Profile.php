<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['id', 'write_token_hash', 'password_hash', 'crypto_version', 'revision', 'owner_envelope'])]
#[Hidden(['write_token_hash', 'password_hash'])]
class Profile extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    /**
     * @return HasMany<ProfileSection, $this>
     */
    public function sections(): HasMany
    {
        return $this->hasMany(ProfileSection::class)->orderBy('id');
    }

    /**
     * @return HasMany<Share, $this>
     */
    public function shares(): HasMany
    {
        return $this->hasMany(Share::class)->orderBy('id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['crypto_version' => 'integer', 'revision' => 'integer'];
    }
}
