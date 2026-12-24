<?php

use App\Actions\Catalogue\UpdateParameters;
use App\Filament\Pages\ManageParameters;
use App\Filament\Resources\Categories\Pages\ManageCategories;
use App\Filament\Resources\Kinks\Pages\ManageKinks;
use App\Models\CatalogueVersion;
use App\Models\Category;
use App\Models\Kink;
use App\Models\Parameter;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Filament\Actions\Testing\TestAction;
use Illuminate\Validation\ValidationException;
use Livewire\Livewire;

beforeEach(fn () => $this->seed(DatabaseSeeder::class));

function parameters(): array
{
    return Parameter::query()->orderBy('id')->get()->mapWithKeys(fn ($p) => [$p->key => $p->value])->all();
}

it('needs a login', function (string $url): void {
    $this->get($url)->assertRedirect('/admin/login');
})->with(['/admin', '/admin/kinks', '/admin/categories', '/admin/manage-parameters']);

it('has a login page and no registration', function (): void {
    $this->get('/admin/login')->assertOk();
    $this->get('/admin/register')->assertNotFound();
});

it('renders the pages for a user', function (string $url): void {
    $this->actingAs(User::factory()->create())->get($url)->assertOk()->assertDontSee('ui-avatars.com');
})->with(['/admin', '/admin/kinks', '/admin/categories', '/admin/manage-parameters']);

it('publishes from the admin', function (string $page): void {
    $this->actingAs($user = User::factory()->create());

    $version = CatalogueVersion::latestPublished()->version;

    Livewire::test($page)->callAction('publish')->assertNotified();

    expect(CatalogueVersion::latestPublished())->version->toBe($version + 1)->user_id->toBe($user->id);
})->with([ManageKinks::class, ManageCategories::class, ManageParameters::class]);

it('creates a kink and keeps its ID on edit', function (): void {
    $this->actingAs(User::factory()->create());
    $category = Category::firstOrFail();

    Livewire::test(ManageKinks::class)
        ->callAction('create', ['slug' => 'new-kink', 'category_id' => $category->id, 'label' => 'New', 'aliases' => ['Other']])
        ->assertHasNoActionErrors();

    $kink = Kink::where('slug', 'new-kink')->firstOrFail();

    Livewire::test(ManageKinks::class)
        ->searchTable('new-kink')
        ->callAction(TestAction::make('edit')->table($kink), ['slug' => 'changed', 'label' => 'Renamed'])
        ->assertHasNoActionErrors();

    expect($kink->refresh())->slug->toBe('new-kink')->label->toBe('Renamed')->aliases->toBe(['Other']);
});

it('archives, restores and cannot delete a kink', function (): void {
    $this->actingAs(User::factory()->create());
    $kink = Kink::ordered()->firstOrFail();

    $page = Livewire::test(ManageKinks::class)->searchTable($kink->slug);
    $page->callAction(TestAction::make('archive')->table($kink));
    expect($kink->refresh()->isArchived())->toBeTrue();

    $page->callAction(TestAction::make('restore')->table($kink));
    expect($kink->refresh()->isArchived())->toBeFalse();

    $page->assertActionDoesNotExist(TestAction::make('delete')->table($kink));
});

it('reorders kinks', function (): void {
    $this->actingAs(User::factory()->create());
    [$first, $second] = Kink::ordered()->limit(2)->get()->all();

    Livewire::test(ManageKinks::class)->call('reorderTable', [$second->id, $first->id]);

    expect($second->refresh()->position)->toBeLessThan($first->refresh()->position);
});

it('saves the parameters form without a change to the data', function (): void {
    $this->actingAs(User::factory()->create());
    $before = parameters();

    Livewire::test(ManageParameters::class)->call('save')->assertHasNoFormErrors()->assertNotified();

    expect(parameters())->toEqual($before);
});

it('saves a new label and a new threshold', function (): void {
    $this->actingAs(User::factory()->create());

    $page = Livewire::test(ManageParameters::class)->set('data.comparison.matchMin', '4');
    $key = array_key_first($page->get('data.scales.interest'));
    $page->set("data.scales.interest.{$key}.label", 'None')->call('save')->assertHasNoFormErrors();

    expect(parameters()['comparison']['matchMin'])->toBe(4)
        ->and(parameters()['scales']['interest'][0])->toBe(['value' => 0, 'label' => 'None', 'color' => '#8a8f98']);
});

it('does not let an ID go away', function (): void {
    $data = parameters();
    $data['genders'][0]['id'] = 'changed';

    app(UpdateParameters::class)->handle($data);
})->throws(ValidationException::class);

it('keeps six values in each scale', function (): void {
    $data = parameters();
    array_pop($data['scales']['interest']);

    app(UpdateParameters::class)->handle($data);
})->throws(ValidationException::class);
