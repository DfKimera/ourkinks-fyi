<?php

namespace App\Actions\Catalogue;

use App\Models\Parameter;
use App\Support\ParameterSchema;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class UpdateParameters
{
    /**
     * Save the parameters. An ID that exists must stay, because profiles refer to it.
     *
     * @param  array<string, mixed>  $data  Each top-level key of the parameters and its new value.
     */
    public function handle(array $data): void
    {
        DB::transaction(function () use ($data): void {
            foreach (ParameterSchema::OPTION_LISTS as $key) {
                $this->save($key, $this->options($key, $data[$key], ['label']));
            }

            foreach (ParameterSchema::ROLE_LISTS as $key) {
                $this->save($key, $this->options($key, $data[$key], ['label', 'value']));
            }

            $this->save('bodyLevels', $this->options('bodyLevels', $data['bodyLevels'], ['label', 'painLabel', 'color']));
            $this->save('scales', $this->scales($data['scales']));
            $this->save('comparison', collect(ParameterSchema::COMPARISON)
                ->mapWithKeys(fn (string $name): array => [$name => (int) $data['comparison'][$name]])
                ->all());
        });
    }

    private function save(string $key, mixed $value): void
    {
        Parameter::query()->updateOrCreate(['key' => $key], ['value' => $value]);
    }

    /**
     * @param  array<array<string, mixed>>  $items
     * @param  list<string>  $fields
     * @return list<array<string, mixed>>
     */
    private function options(string $key, array $items, array $fields): array
    {
        $options = [];

        foreach ($items as $item) {
            $option = ['id' => (string) $item['id']];

            foreach ($fields as $field) {
                $option[$field] = $field === 'value' ? (int) $item[$field] : (string) $item[$field];
            }

            $options[] = $option;
        }

        $ids = array_column($options, 'id');
        $existing = array_column(Parameter::query()->where('key', $key)->first()?->value ?? [], 'id');

        if (count($ids) !== count(array_unique($ids))) {
            throw ValidationException::withMessages(["data.{$key}" => 'Each ID must be different.']);
        }

        if (array_diff($existing, $ids) !== []) {
            throw ValidationException::withMessages(["data.{$key}" => 'You cannot remove or change an ID that exists.']);
        }

        return $options;
    }

    /**
     * @param  array<string, array<array<string, mixed>>>  $scales
     * @return array<string, list<array{value: int, label: string, color: string}>>
     */
    private function scales(array $scales): array
    {
        $result = [];

        foreach (ParameterSchema::SCALES as $name) {
            $items = array_values($scales[$name]);

            if (count($items) !== ParameterSchema::SCALE_MAX + 1) {
                throw ValidationException::withMessages(["data.scales.{$name}" => 'A scale has the values 0 to 5.']);
            }

            // The position gives the value, so the values cannot change.
            $result[$name] = array_map(fn (int $value, array $item): array => [
                'value' => $value,
                'label' => (string) $item['label'],
                'color' => (string) $item['color'],
            ], array_keys($items), $items);
        }

        return $result;
    }
}
