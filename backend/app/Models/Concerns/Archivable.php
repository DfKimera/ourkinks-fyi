<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;
use LogicException;

/**
 * A catalogue record. Profiles refer to its slug, so the slug never changes and the record is never deleted.
 */
trait Archivable
{
    public static function bootArchivable(): void
    {
        static::creating(function (self $record): void {
            $record->position ??= (int) static::query()->max('position') + 1;
        });

        static::updating(function (self $record): void {
            if ($record->isDirty('slug')) {
                throw new LogicException('A catalogue ID cannot change.');
            }
        });

        static::deleting(function (): never {
            throw new LogicException('A catalogue record cannot be deleted. Archive it.');
        });
    }

    public function initializeArchivable(): void
    {
        $this->mergeCasts(['archived_at' => 'datetime', 'position' => 'integer']);
    }

    public function isArchived(): bool
    {
        return $this->archived_at !== null;
    }

    public function archive(): void
    {
        $this->update(['archived_at' => now()]);
    }

    public function restore(): void
    {
        $this->update(['archived_at' => null]);
    }

    /**
     * @param  Builder<static>  $query
     */
    public function scopeOrdered(Builder $query): void
    {
        $query->orderBy('position')->orderBy('id');
    }
}
