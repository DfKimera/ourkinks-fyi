<?php

namespace App\Actions\Catalogue;

use App\Models\Category;
use App\Models\Kink;
use App\Models\Parameter;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

/**
 * Changes the catalogue of an existing site from a migration, and publishes the result. A value
 * changes only if it still has the old content, so the changes of an administrator stay.
 * A new site has no records yet, so nothing changes. The seeder fills it.
 */
class ReviseCatalogue
{
    public function __construct(private readonly PublishCatalogue $publish) {}

    /**
     * @param  array<string, array<string, array{mixed, mixed}>>  $kinks  slug, field, old and new value
     * @param  array<string, array<string, array{mixed, mixed}>>  $categories  slug, field, old and new value
     * @param  array<string, array<string, array{string, string}>>  $labels  parameter, option ID, old and new label
     * @param  array<string, list<array<string, mixed>>>  $options  parameter, options to add at the end
     * @param  array<string, array<string, mixed>>  $newKinks  slug, fields. `after` is the kink before it.
     * @param  list<string>  $archive  slugs of kinks
     */
    public function handle(array $kinks = [], array $categories = [], array $labels = [], array $options = [], array $newKinks = [], array $archive = []): void
    {
        DB::transaction(function () use ($kinks, $categories, $labels, $options, $newKinks, $archive): void {
            $changed = false;

            foreach ([[Kink::class, $kinks], [Category::class, $categories]] as [$model, $changes]) {
                foreach ($model::query()->whereIn('slug', array_keys($changes))->get() as $record) {
                    $changed = $this->replace($record, $changes[$record->slug]) || $changed;
                }
            }
            foreach (Parameter::query()->get() as $parameter) {
                $changed = $this->revise($parameter, $labels[$parameter->key] ?? [], $options[$parameter->key] ?? []) || $changed;
            }
            foreach ($newKinks as $slug => $fields) {
                $changed = $this->add($slug, $fields) || $changed;
            }
            foreach (Kink::query()->whereIn('slug', $archive)->whereNull('archived_at')->get() as $kink) {
                $kink->archive();
                $changed = true;
            }

            if ($changed) {
                $this->publish->handle();
            }
        });
    }

    /**
     * @param  array<string, array{mixed, mixed}>  $fields
     */
    private function replace(Model $record, array $fields): bool
    {
        foreach ($fields as $field => [$old, $new]) {
            if ($record->getAttribute($field) === $old) {
                $record->setAttribute($field, $new);
            }
        }

        return $record->isDirty() && $record->save();
    }

    /**
     * @param  array<string, array{string, string}>  $labels
     * @param  list<array<string, mixed>>  $options
     */
    private function revise(Parameter $parameter, array $labels, array $options): bool
    {
        if ($labels === [] && $options === []) {
            return false;
        }
        $value = $parameter->value;

        foreach ($value as $index => $option) {
            [$old, $new] = $labels[$option['id']] ?? [null, null];
            if ($old !== null && $option['label'] === $old) {
                $value[$index]['label'] = $new;
            }
        }
        foreach ($options as $option) {
            if (! in_array($option['id'], array_column($value, 'id'), true)) {
                $value[] = $option;
            }
        }
        if ($value === $parameter->value) {
            return false;
        }

        return $parameter->update(['value' => $value]);
    }

    /**
     * @param  array<string, mixed>  $fields
     */
    private function add(string $slug, array $fields): bool
    {
        $previous = Kink::query()->firstWhere('slug', $fields['after']);
        unset($fields['after']);

        if ($previous === null || Kink::query()->where('slug', $slug)->exists()) {
            return false;
        }
        Kink::query()
            ->where('category_id', $previous->category_id)
            ->where('position', '>', $previous->position)
            ->increment('position');
        Kink::create([...$fields, 'slug' => $slug, 'category_id' => $previous->category_id, 'position' => $previous->position + 1]);

        return true;
    }
}
