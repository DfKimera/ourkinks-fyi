<?php

namespace Database\Seeders;

use App\Actions\Catalogue\PublishCatalogue;
use App\Models\CatalogueVersion;
use App\Models\Category;
use App\Models\Kink;
use App\Models\Parameter;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

/**
 * Adds the records that do not exist. It does not change the records that an administrator can edit.
 */
class CatalogueSeeder extends Seeder
{
    public function run(PublishCatalogue $publish): void
    {
        $catalogue = File::json(database_path('data/catalogue.json'), JSON_THROW_ON_ERROR);

        DB::transaction(function () use ($catalogue, $publish): void {
            foreach ($catalogue['categories'] as $position => $data) {
                $category = Category::query()->firstOrCreate(['slug' => $data['id']], [
                    'label' => $data['label'],
                    'description' => $data['description'],
                    'position' => $position + 1,
                    'archived_at' => self::isArchived($data) ? now() : null,
                ]);

                foreach ($data['kinks'] as $kinkPosition => $kink) {
                    Kink::query()->firstOrCreate(['slug' => $kink['id']], [
                        ...self::fields($kink),
                        'category_id' => $category->id,
                        'position' => $kinkPosition + 1,
                    ]);
                }
            }

            foreach ($catalogue['parameters'] as $key => $value) {
                Parameter::query()->firstOrCreate(['key' => $key], ['value' => $value]);
            }

            if (CatalogueVersion::query()->doesntExist()) {
                $publish->handle(publishedAt: Carbon::parse($catalogue['publishedAt']), minVersion: $catalogue['version']);
            }
        });
    }

    /**
     * Changes the records to the data file, and publishes the result. A migration uses this for a
     * large change of the catalogue. Records that are not in the data file stay the same.
     */
    public function overwrite(PublishCatalogue $publish): void
    {
        $catalogue = File::json(database_path('data/catalogue.json'), JSON_THROW_ON_ERROR);

        DB::transaction(function () use ($catalogue, $publish): void {
            foreach ($catalogue['categories'] as $position => $data) {
                $category = Category::query()->updateOrCreate(['slug' => $data['id']], [
                    'label' => $data['label'],
                    'description' => $data['description'],
                    'position' => $position + 1,
                    'archived_at' => self::isArchived($data) ? now() : null,
                ]);

                foreach ($data['kinks'] as $kinkPosition => $kink) {
                    Kink::query()->updateOrCreate(['slug' => $kink['id']], [
                        ...self::fields($kink),
                        'category_id' => $category->id,
                        'position' => $kinkPosition + 1,
                    ]);
                }
            }

            $publish->handle(minVersion: $catalogue['version']);
        });
    }

    /**
     * @param  array<string, mixed>  $kink
     * @return array<string, mixed>
     */
    private static function fields(array $kink): array
    {
        return [
            'label' => $kink['label'],
            'description' => $kink['description'],
            'aliases' => $kink['aliases'],
            'archived_at' => $kink['archived'] ? now() : null,
            'group' => $kink['group'],
            'explanation' => $kink['explanation'],
            'has_position' => $kink['hasPosition'],
            'sides' => $kink['sides'],
            'common' => $kink['common'],
            'variants' => $kink['variants'],
            'image' => $kink['image'],
        ];
    }

    /**
     * @param  array<string, mixed>  $category
     */
    private static function isArchived(array $category): bool
    {
        return collect($category['kinks'])->every(fn (array $kink): bool => $kink['archived']);
    }
}
