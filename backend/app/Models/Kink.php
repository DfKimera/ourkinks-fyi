<?php

namespace App\Models;

use App\Models\Concerns\Archivable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['slug', 'category_id', 'label', 'description', 'aliases', 'position', 'archived_at', 'group', 'explanation', 'has_position', 'sides', 'common', 'variants', 'image'])]
class Kink extends Model
{
    use Archivable;

    protected $attributes = ['aliases' => '[]', 'variants' => '[]', 'has_position' => true, 'sides' => 'both', 'common' => false];

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return ['aliases' => 'array', 'variants' => 'array', 'image' => 'array', 'has_position' => 'boolean', 'common' => 'boolean'];
    }
}
