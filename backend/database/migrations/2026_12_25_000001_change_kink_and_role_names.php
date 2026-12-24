<?php

use App\Actions\Catalogue\ReviseCatalogue;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Uses more common names for some kinks and positions, and adds the worship of a whole person.
     */
    public function up(): void
    {
        app(ReviseCatalogue::class)->handle(
            kinks: [
                'golden-showers-external' => [
                    'label' => ['Golden Showers - On the body', 'Peeing / Golden Showers - On the body'],
                ],
                'golden-showers-drinking' => [
                    'label' => ['Golden Showers - Drinking', 'Peeing / Golden Showers - Drinking'],
                ],
                'brown-showers' => [
                    'label' => ['Brown Showers', 'Scat / Brown Showers'],
                    'explanation' => ['Play with feces.', 'Play with feces, also called scat.'],
                ],
                'muzzles' => [
                    'explanation' => ['A cover over the mouth and jaw, often used in animal play.', 'A cover over the mouth and jaw, often used in pet play.'],
                ],
                'other-animal-play' => [
                    'label' => ['Other Animal Play', 'Other Pet Play'],
                    'aliases' => [[], ['Animal play']],
                ],
            ],
            categories: [
                'animal-play' => [
                    'label' => ['Furry / Animal play', 'Furry / Pet Play'],
                ],
            ],
            labels: [
                'positionRoles' => [
                    'switchy-top' => ['Switchy Top', 'Vers Top'],
                    'switch' => ['Switch', 'Vers'],
                    'switchy-bottom' => ['Switchy Bottom', 'Vers Bottom'],
                ],
            ],
            newKinks: [
                'worship-whole-person' => [
                    'after' => 'serving-orally',
                    'label' => 'Worship - Whole person',
                    'description' => null,
                    'aliases' => ['Body worship', 'Devotion'],
                    'group' => 'Service',
                    'explanation' => 'Showing devotion to all of a person, for example with words, touch, gifts or acts of service.',
                    'has_position' => true,
                    'variants' => [],
                    'image' => null,
                ],
            ],
        );
    }

    public function down(): void
    {
        // The earlier versions stay in the catalogue_versions table.
    }
};
