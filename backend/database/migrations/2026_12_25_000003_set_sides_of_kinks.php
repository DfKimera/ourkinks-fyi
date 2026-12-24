<?php

use App\Actions\Catalogue\ReviseCatalogue;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Some kinks have only one side, and some are about what a person wears.
     */
    public function up(): void
    {
        app(ReviseCatalogue::class)->handle(
            kinks: [
                'kissing' => [
                    'sides' => ['both', 'one'],
                ],
                'outside-outdoor-sex' => [
                    'sides' => ['both', 'one'],
                ],
                'public-discreet' => [
                    'sides' => ['both', 'one'],
                ],
                'public-overt' => [
                    'sides' => ['both', 'one'],
                ],
                'dirty-sex' => [
                    'sides' => ['both', 'one'],
                ],
                'threesome' => [
                    'sides' => ['both', 'one'],
                ],
                'orgy-group-sex' => [
                    'sides' => ['both', 'one'],
                ],
                'restraint-in-public-under-clothes' => [
                    'sides' => ['both', 'worn'],
                ],
                'harnesses' => [
                    'sides' => ['both', 'worn'],
                ],
                'gas-masks' => [
                    'sides' => ['both', 'worn'],
                ],
                'drone-masks-hoods' => [
                    'sides' => ['both', 'worn'],
                ],
                'diapers' => [
                    'sides' => ['both', 'worn'],
                ],
                'primal-play' => [
                    'sides' => ['both', 'one'],
                ],
                'wrestling' => [
                    'sides' => ['both', 'one'],
                ],
                'pup-hood' => [
                    'sides' => ['both', 'worn'],
                ],
                'fursuit-heads' => [
                    'sides' => ['both', 'worn'],
                ],
                'fursuit-body' => [
                    'sides' => ['both', 'worn'],
                ],
                'paw-gloves' => [
                    'sides' => ['both', 'worn'],
                ],
                'tail-plugs' => [
                    'sides' => ['both', 'worn'],
                ],
                'latex' => [
                    'sides' => ['both', 'worn'],
                ],
                'leather' => [
                    'sides' => ['both', 'worn'],
                ],
                'pvc' => [
                    'sides' => ['both', 'worn'],
                ],
                'spandex' => [
                    'sides' => ['both', 'worn'],
                ],
                'corsets' => [
                    'sides' => ['both', 'worn'],
                ],
                'lingerie' => [
                    'sides' => ['both', 'worn'],
                ],
                'feathers-fur-wearing' => [
                    'sides' => ['both', 'worn'],
                ],
                'uniforms' => [
                    'sides' => ['both', 'worn'],
                ],
                'cross-dressing' => [
                    'sides' => ['both', 'worn'],
                ],
                'exhibitionism' => [
                    'sides' => ['both', 'one'],
                ],
                'voyeurism' => [
                    'sides' => ['both', 'one'],
                ],
                'video-watching-general' => [
                    'sides' => ['both', 'one'],
                ],
                'tattoos' => [
                    'sides' => ['both', 'worn'],
                ],
                'piercing-permanent' => [
                    'sides' => ['both', 'worn'],
                ],
            ],
        );
    }

    public function down(): void
    {
        // The earlier versions stay in the catalogue_versions table.
    }
};
