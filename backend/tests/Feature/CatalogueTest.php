<?php

use App\Actions\Catalogue\PublishCatalogue;
use App\Models\CatalogueVersion;
use App\Models\Category;
use App\Models\Kink;
use App\Models\Parameter;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\File;

function snapshot(): array
{
    return File::json(database_path('data/catalogue.json'));
}

beforeEach(fn () => $this->seed(DatabaseSeeder::class));

it('seeds version 1 that is equal to the data file', function (): void {
    $this->getJson('/api/v1/catalogue')->assertOk()->assertExactJson(snapshot());

    expect(CatalogueVersion::count())->toBe(1);
});

it('does not overwrite changes when the seeder runs again', function (): void {
    Kink::where('slug', 'massage')->firstOrFail()->update(['label' => 'Changed']);
    Parameter::where('key', 'limits')->firstOrFail()->update(['value' => []]);
    $kinks = Kink::count();

    $this->seed(DatabaseSeeder::class);

    expect(Kink::where('slug', 'massage')->value('label'))->toBe('Changed')
        ->and(Kink::count())->toBe($kinks)
        ->and(Parameter::where('key', 'limits')->firstOrFail()->value)->toBe([])
        ->and(CatalogueVersion::count())->toBe(1);
});

it('publishes the next version with archived records', function (): void {
    $kink = Kink::where('slug', 'massage')->firstOrFail();
    $kink->archive();
    $category = Category::where('slug', '!=', $kink->category->slug)->firstOrFail();
    $category->archive();

    $version = app(PublishCatalogue::class)->handle();
    $categories = collect($version->payload['categories']);

    expect($version->version)->toBe(2)
        ->and($categories->flatMap->kinks->firstWhere('id', 'massage')['archived'])->toBeTrue()
        ->and(collect($categories->firstWhere('id', $category->slug)['kinks'])->every->archived)->toBeTrue()
        ->and($category->kinks()->whereNotNull('archived_at')->count())->toBe(0);

    $this->getJson('/api/v1/catalogue')->assertJsonPath('version', 2);
});

it('supports ETag and gives 304', function (): void {
    $response = $this->getJson('/api/v1/catalogue')->assertHeader('Cache-Control', 'no-cache, private');
    $etag = $response->headers->get('ETag');

    $this->getJson('/api/v1/catalogue', ['If-None-Match' => $etag])->assertStatus(304);
    $this->getJson('/api/v1/catalogue', ['If-None-Match' => "W/{$etag}"])->assertStatus(304);

    app(PublishCatalogue::class)->handle();

    $this->getJson('/api/v1/catalogue', ['If-None-Match' => $etag])->assertOk();
});

it('gives 404 before the first version', function (): void {
    CatalogueVersion::query()->delete();

    $this->getJson('/api/v1/catalogue')->assertNotFound()->assertJsonPath('code', 'not_found');
});

it('does not change an ID', function (string $model): void {
    $model::query()->firstOrFail()->update(['slug' => 'other']);
})->with([Category::class, Kink::class])->throws(LogicException::class);

it('does not delete a catalogue record', function (string $model): void {
    $model::query()->firstOrFail()->delete();
})->with([Category::class, Kink::class])->throws(LogicException::class);

it('exports the published catalogue in the format of the data file', function (): void {
    $path = storage_path('framework/testing/catalogue-'.getmypid().'.json');

    $this->artisan('catalogue:export', ['path' => $path])->assertSuccessful();

    expect(File::get($path))->toBe(File::get(database_path('data/catalogue.json')));

    File::delete($path);
});
