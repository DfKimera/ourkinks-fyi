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
    public function handle(?User $user = null, ?CarbonInterface $publishedAt = null): CatalogueVersion
    {
        return DB::transaction(function () use ($user, $publishedAt): CatalogueVersion {
            $version = (int) CatalogueVersion::query()->max('version') + 1;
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
                ])->all(),
            ])
            ->all();
    }
}
