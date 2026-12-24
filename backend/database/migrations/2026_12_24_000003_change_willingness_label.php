<?php

use App\Actions\Catalogue\PublishCatalogue;
use App\Models\Parameter;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Changes the label for willingness 1 on a site that has the old label. The seeder fills a new site.
     */
    public function up(): void
    {
        $parameter = Parameter::query()->firstWhere('key', 'scales');
        $scales = $parameter?->value;

        foreach ($scales['willingness'] ?? [] as $index => $step) {
            if ($step['value'] === 1 && $step['label'] === 'Maybe, as service') {
                $scales['willingness'][$index]['label'] = "Maybe, let's discuss";
                $parameter->update(['value' => $scales]);
                app(PublishCatalogue::class)->handle();
            }
        }
    }

    public function down(): void
    {
        // The earlier versions stay in the catalogue_versions table.
    }
};
