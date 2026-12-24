<?php

use App\Filament\Widgets\TotalsChart;
use App\Filament\Widgets\TotalsOverview;
use App\Models\User;
use App\Support\Totals;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Livewire\Livewire;

function recordedToday(): array
{
    return (array) DB::table('daily_totals')->where('date', today()->toDateString())->first(['profiles', 'shares']);
}

it('records the totals of the day when a profile changes', function (): void {
    expect(recordedToday())->toBe(['profiles' => 0, 'shares' => 0]);

    $this->postJson('/api/v1/profiles', profileBody())->assertCreated();
    expect(recordedToday())->toBe(['profiles' => 1, 'shares' => 1]);

    $this->putJson(profileUrl(), updateBody(['shares' => [shareBody('a'), shareBody('b')]]), writeHeaders())->assertOk();
    expect(recordedToday())->toBe(['profiles' => 1, 'shares' => 2]);

    $this->deleteJson(profileUrl(), [], writeHeaders())->assertNoContent();
    expect(recordedToday())->toBe(['profiles' => 0, 'shares' => 0])
        ->and(DB::table('daily_totals')->count())->toBe(1);
});

it('saves a profile if the statistics fail', function (): void {
    Schema::drop('daily_totals');

    $this->postJson('/api/v1/profiles', profileBody())->assertCreated();
});

it('repeats the totals on days without changes', function (): void {
    $this->travelTo('2027-01-10 12:00:00');
    DB::table('daily_totals')->delete();
    DB::table('daily_totals')->insert([
        ['date' => '2027-01-06', 'profiles' => 2, 'shares' => 3],
        ['date' => '2027-01-08', 'profiles' => 5, 'shares' => 4],
    ]);
    $this->postJson('/api/v1/profiles', profileBody())->assertCreated();

    expect(array_map(array_values(...), Totals::perDay()))->toBe([
        '2027-01-06' => [2, 3],
        '2027-01-07' => [2, 3],
        '2027-01-08' => [5, 4],
        '2027-01-09' => [5, 4],
        '2027-01-10' => [1, 1],
    ])->and(array_keys(Totals::perDay(2)))->toBe(['2027-01-09', '2027-01-10']);
});

it('shows the totals and the graph on the dashboard', function (): void {
    $this->postJson('/api/v1/profiles', profileBody(['shares' => [shareBody('a'), shareBody('b')]]))->assertCreated();

    $this->actingAs(User::factory()->create())->get('/admin')->assertOk()
        ->assertSeeLivewire(TotalsOverview::class)
        ->assertSeeLivewire(TotalsChart::class);

    Livewire::test(TotalsOverview::class)->assertSeeInOrder(['Profiles', '1', 'Share links', '2']);

    foreach (['30', 'all', 'not a filter'] as $filter) {
        Livewire::test(TotalsChart::class)->set('filter', $filter)->assertOk()->assertSee('Growth');
    }
});
