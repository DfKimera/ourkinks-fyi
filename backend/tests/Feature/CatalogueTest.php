<?php

use App\Actions\Catalogue\PublishCatalogue;
use App\Models\CatalogueVersion;
use App\Models\Category;
use App\Models\Kink;
use App\Models\Parameter;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

function snapshot(): array
{
    return File::json(database_path('data/catalogue.json'));
}

beforeEach(fn () => $this->seed(DatabaseSeeder::class));

it('seeds a version that is equal to the data file', function (): void {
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
    $archived = $category->kinks()->whereNotNull('archived_at')->count();
    $category->archive();

    $version = app(PublishCatalogue::class)->handle();
    $categories = collect($version->payload['categories']);

    expect($version->version)->toBe(snapshot()['version'] + 1)
        ->and($categories->flatMap->kinks->firstWhere('id', 'massage')['archived'])->toBeTrue()
        ->and(collect($categories->firstWhere('id', $category->slug)['kinks'])->every->archived)->toBeTrue()
        ->and($category->kinks()->whereNotNull('archived_at')->count())->toBe($archived);

    $this->getJson('/api/v1/catalogue')->assertJsonPath('version', snapshot()['version'] + 1);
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

it('changes a site with an old list to the data file', function (): void {
    CatalogueVersion::query()->update(['version' => 1]);
    Kink::where('slug', 'spanking')->firstOrFail()->update(['label' => 'Old', 'variants' => [], 'group' => null]);
    Kink::where('slug', 'padlocks')->firstOrFail()->restore();
    $own = Kink::create(['slug' => 'own-kink', 'label' => 'Own', 'category_id' => Category::firstOrFail()->id]);

    (require database_path('migrations/2026_12_24_000002_update_catalogue_to_version_2.php'))->up();

    $payload = CatalogueVersion::latestPublished()->payload;
    $kinks = collect($payload['categories'])->flatMap->kinks;
    expect($payload['version'])->toBe(snapshot()['version'])
        ->and($kinks->firstWhere('id', 'own-kink')['label'])->toBe($own->label)
        ->and($kinks->where('id', '!=', 'own-kink')->values()->all())
        ->toBe(collect(snapshot()['categories'])->flatMap->kinks->values()->all());
});

it('changes the willingness label on a site that has the old one', function (): void {
    $migration = require database_path('migrations/2026_12_24_000003_change_willingness_label.php');
    $label = fn (): string => CatalogueVersion::latestPublished()->payload['parameters']['scales']['willingness'][1]['label'];
    $scales = Parameter::firstWhere('key', 'scales');
    $value = $scales->value;
    $value['willingness'][1]['label'] = 'Maybe, as service';
    $scales->update(['value' => $value]);
    app(PublishCatalogue::class)->handle();
    expect($label())->toBe('Maybe, as service');

    $migration->up();
    expect($label())->toBe("Maybe, let's discuss");

    // An administrator can have a different label. The second run changes nothing.
    $versions = CatalogueVersion::count();
    $migration->up();
    expect(CatalogueVersion::count())->toBe($versions);
});

it('removes the safety advice and keeps the changes of an administrator', function (): void {
    $migration = require database_path('migrations/2026_12_24_000005_remove_safety_advice.php');
    $set = fn (string $slug, string $text) => Kink::firstWhere('slug', $slug)->update(['explanation' => $text]);
    $text = fn (string $slug): string => collect(CatalogueVersion::latestPublished()->payload['categories'])
        ->flatMap(fn (array $category): array => $category['kinks'])
        ->firstWhere('id', $slug)['explanation'];
    $expected = $text('anal-sex');
    $versions = CatalogueVersion::count();

    // The new texts need no change.
    $migration->up();
    expect(CatalogueVersion::count())->toBe($versions);

    $set('anal-sex', $expected.' Go slowly and use a lot of lubricant.');
    $set('latex', 'My own text. Avoid it if you have a latex allergy.');
    $set('gun-play', 'My own text.');
    $migration->up();

    expect($text('anal-sex'))->toBe($expected)
        ->and($text('latex'))->toBe('My own text.')
        ->and($text('gun-play'))->toBe('My own text.')
        ->and(CatalogueVersion::count())->toBe($versions + 1);
});

it('revises an existing catalogue and keeps the changes of an administrator', function (): void {
    $migration = require database_path('migrations/2026_12_25_000001_change_kink_and_role_names.php');
    $versions = CatalogueVersion::count();
    $migration->up();
    expect(CatalogueVersion::count())->toBe($versions);

    // Go back to the old catalogue, with one label that an administrator changed.
    DB::table('kinks')->where('slug', 'worship-whole-person')->delete();
    Kink::firstWhere('slug', 'brown-showers')->update(['label' => 'Brown Showers', 'explanation' => 'Play with feces.']);
    Kink::firstWhere('slug', 'other-animal-play')->update(['label' => 'My own label']);
    Category::firstWhere('slug', 'animal-play')->update(['label' => 'Furry / Animal play']);
    $roles = Parameter::firstWhere('key', 'positionRoles');
    $roles->update(['value' => array_map(fn (array $role): array => $role['id'] === 'switch' ? [...$role, 'label' => 'Switch'] : $role, $roles->value)]);

    $migration->up();
    // A later migration puts the new kink in the short list.
    (require database_path('migrations/2026_12_25_000004_set_short_list.php'))->up();
    $expected = snapshot();
    foreach ($expected['categories'] as &$category) {
        foreach ($category['kinks'] as &$kink) {
            $kink['label'] = $kink['id'] === 'other-animal-play' ? 'My own label' : $kink['label'];
        }
    }
    unset($category, $kink);
    $payload = CatalogueVersion::latestPublished()->payload;
    expect($payload['categories'])->toBe($expected['categories'])
        ->and($payload['parameters']['positionRoles'])->toBe($expected['parameters']['positionRoles'])
        ->and(CatalogueVersion::count())->toBe($versions + 2);
});
