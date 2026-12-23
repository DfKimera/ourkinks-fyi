<?php

namespace App\Models;

use App\Models\Concerns\Archivable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['slug', 'label', 'description', 'position', 'archived_at'])]
class Category extends Model
{
    use Archivable;

    /**
     * @return HasMany<Kink, $this>
     */
    public function kinks(): HasMany
    {
        return $this->hasMany(Kink::class);
    }
}
