<?php

use App\Actions\Catalogue\ReviseCatalogue;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * The short list has the most common kinks.
     */
    public function up(): void
    {
        app(ReviseCatalogue::class)->handle(
            kinks: [
                'kissing' => [
                    'common' => [false, true],
                ],
                'massage' => [
                    'common' => [false, true],
                ],
                'nipple-play-sexual-only' => [
                    'common' => [false, true],
                ],
                'talking-dirty' => [
                    'common' => [false, true],
                ],
                'fellatio' => [
                    'common' => [false, true],
                ],
                'cunnilingus' => [
                    'common' => [false, true],
                ],
                'analingus-rimming' => [
                    'common' => [false, true],
                ],
                'anal-sex' => [
                    'common' => [false, true],
                ],
                'pegging' => [
                    'common' => [false, true],
                ],
                'public-discreet' => [
                    'common' => [false, true],
                ],
                'orgy-group-sex' => [
                    'common' => [false, true],
                ],
                'creampies' => [
                    'common' => [false, true],
                ],
                'swallowing-semen' => [
                    'common' => [false, true],
                ],
                'golden-showers-external' => [
                    'common' => [false, true],
                ],
                'golden-showers-drinking' => [
                    'common' => [false, true],
                ],
                'barosmia' => [
                    'common' => [false, true],
                ],
                'sweat-body-musk' => [
                    'common' => [false, true],
                ],
                'feet-musk' => [
                    'common' => [false, true],
                ],
                'ass-musk' => [
                    'common' => [false, true],
                ],
                'rope-bondage' => [
                    'common' => [false, true],
                ],
                'restraints' => [
                    'common' => [false, true],
                ],
                'blindfolds' => [
                    'common' => [false, true],
                ],
                'gags' => [
                    'common' => [false, true],
                ],
                'spanking' => [
                    'common' => [false, true],
                ],
                'flogging' => [
                    'common' => [false, true],
                ],
                'hair-pulling' => [
                    'common' => [false, true],
                ],
                'hot-waxing' => [
                    'common' => [false, true],
                ],
                'pain-mild' => [
                    'common' => [false, true],
                ],
                'pain-severe' => [
                    'common' => [false, true],
                ],
                'choking' => [
                    'common' => [false, true],
                ],
                'following-orders' => [
                    'common' => [false, true],
                ],
                'orgasm-denial-control' => [
                    'common' => [false, true],
                ],
                'collars-private' => [
                    'common' => [false, true],
                ],
                'worship-whole-person' => [
                    'common' => [false, true],
                ],
                'free-use' => [
                    'common' => [false, true],
                ],
                'humiliation-verbal' => [
                    'common' => [false, true],
                ],
                'fantasy-rape' => [
                    'common' => [false, true],
                ],
                'puppy-kitten-play' => [
                    'common' => [false, true],
                ],
                'primal-play' => [
                    'common' => [false, true],
                ],
                'foot-play-and-worship' => [
                    'common' => [false, true],
                ],
                'latex' => [
                    'common' => [false, true],
                ],
                'leather' => [
                    'common' => [false, true],
                ],
                'lingerie' => [
                    'common' => [false, true],
                ],
                'exhibitionism' => [
                    'common' => [false, true],
                ],
                'voyeurism' => [
                    'common' => [false, true],
                ],
            ],
        );
    }

    public function down(): void
    {
        // The earlier versions stay in the catalogue_versions table.
    }
};
