<?php

use App\Actions\Catalogue\PublishCatalogue;
use App\Models\Category;
use Database\Seeders\CatalogueSeeder;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Applies the reviewed kink list to a site that has the first list. The seeder fills a new site.
     */
    public function up(): void
    {
        if (Category::query()->exists()) {
            app(CatalogueSeeder::class)->overwrite(app(PublishCatalogue::class));
        }
    }

    public function down(): void
    {
        // The earlier versions stay in the catalogue_versions table.
    }
};
