<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['version', 'payload', 'published_at', 'user_id'])]
class CatalogueVersion extends Model
{
    public $timestamps = false;

    public static function latestPublished(): ?self
    {
        return static::query()->orderByDesc('version')->first();
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['version' => 'integer', 'payload' => 'array', 'published_at' => 'datetime'];
    }
}
