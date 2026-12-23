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
                ]);

                foreach ($data['kinks'] as $kinkPosition => $kink) {
                    Kink::query()->firstOrCreate(['slug' => $kink['id']], [
                        'category_id' => $category->id,
                        'label' => $kink['label'],
                        'description' => $kink['description'],
                        'aliases' => $kink['aliases'],
                        'position' => $kinkPosition + 1,
                        'archived_at' => $kink['archived'] ? now() : null,
                    ]);
                }
            }

            foreach ($catalogue['parameters'] as $key => $value) {
                Parameter::query()->firstOrCreate(['key' => $key], ['value' => $value]);
            }

            if (CatalogueVersion::query()->doesntExist()) {
                $publish->handle(publishedAt: Carbon::parse($catalogue['publishedAt']));
            }
        });
    }
}
