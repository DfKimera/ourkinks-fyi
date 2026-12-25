<?php

namespace App\Actions\Catalogue;

use App\Models\CatalogueVersion;
use App\Models\Category;
use App\Models\Kink;
use App\Models\Parameter;
use App\Models\User;
use App\Support\Timestamp;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class PublishCatalogue
{
    public function handle(?User $user = null, ?CarbonInterface $publishedAt = null, int $minVersion = 1): CatalogueVersion
    {
        return DB::transaction(function () use ($user, $publishedAt, $minVersion): CatalogueVersion {
            $version = max((int) CatalogueVersion::query()->max('version') + 1, $minVersion);
            $publishedAt ??= now();

            return CatalogueVersion::create([
                'version' => $version,
                'payload' => [
                    'version' => $version,
                    'publishedAt' => Timestamp::format($publishedAt),
                    'categories' => $this->categories(),
                    'parameters' => Parameter::query()->orderBy('id')->get()
                        ->mapWithKeys(fn (Parameter $parameter): array => [$parameter->key => $parameter->value])
                        ->all(),
                ],
                'published_at' => $publishedAt,
                'user_id' => $user?->id,
            ]);
        });
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function categories(): array
    {
        return Category::query()
            ->ordered()
            ->with(['kinks' => fn ($query) => $query->ordered()])
            ->get()
            ->map(fn (Category $category): array => [
                'id' => $category->slug,
                'label' => $category->label,
                'description' => $category->description,
                'kinks' => $category->kinks->map(fn (Kink $kink): array => [
                    'id' => $kink->slug,
                    'label' => $kink->label,
                    'description' => $kink->description,
                    'aliases' => array_values($kink->aliases),
                    'archived' => $category->isArchived() || $kink->isArchived(),
                    'group' => $kink->group,
                    'explanation' => $kink->explanation,
                    'hasPosition' => $kink->has_position,
                    'sides' => $kink->sides,
                    'common' => (bool) $kink->common,
                    'variants' => array_map(fn (array $variant): array => ['id' => $variant['id'], 'label' => $variant['label']], array_values($kink->variants)),
                    'image' => $kink->image,
                ])->all(),
            ])
            ->all();
    }
}
