<?php

use App\Actions\Catalogue\ReviseCatalogue;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Adds “Other” to the genders and orientations, removes the sizes of plugs, and joins two kinks.
     */
    public function up(): void
    {
        app(ReviseCatalogue::class)->handle(
            kinks: [
                'butt-plugs' => [
                    'variants' => [[['id' => 'small', 'label' => 'Small'], ['id' => 'medium', 'label' => 'Medium'], ['id' => 'large', 'label' => 'Large']], []],
                ],
                'swallowing-semen' => [
                    'label' => ['Swallowing Semen', 'Swallowing / Drinking Semen'],
                    'aliases' => [[], ['Cum drinking', 'Cum swallowing']],
                    'explanation' => ['Swallowing semen after oral sex.', 'Swallowing semen after oral sex, or drinking it, for example from a glass, a condom or the body.'],
                ],
            ],
            options: [
                'genders' => [['id' => 'other', 'label' => 'Other']],
                'orientations' => [['id' => 'other', 'label' => 'Other']],
            ],
            archive: [
                'cum-drinking',
            ],
        );
    }

    public function down(): void
    {
        // The earlier versions stay in the catalogue_versions table.
    }
};
