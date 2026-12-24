<?php

namespace App\Support;

use App\Models\Profile;
use App\Models\Share;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Counts of profiles and share links. They contain no data about one profile.
 */
final class Totals
{
    /**
     * @return array{profiles: int, shares: int}
     */
    public static function current(): array
    {
        return ['profiles' => Profile::query()->count(), 'shares' => Share::query()->count()];
    }

    /**
     * The totals for each day, up to today. A day without a record had no changes, so it repeats the day before it.
     *
     * @param  int|null  $days  The number of days, or null for all days.
     * @return array<string, array{profiles: int, shares: int}>
     */
    public static function perDay(?int $days = null): array
    {
        $records = DB::table('daily_totals')->orderBy('date')->get()
            ->mapWithKeys(fn (object $row): array => [
                substr($row->date, 0, 10) => ['profiles' => (int) $row->profiles, 'shares' => (int) $row->shares],
            ])
            ->all();

        $today = CarbonImmutable::today();
        $records[$today->toDateString()] = self::current();

        $totals = [];
        $last = null;

        for ($day = CarbonImmutable::parse(array_key_first($records)); $day <= $today; $day = $day->addDay()) {
            $date = $day->toDateString();
            $totals[$date] = $last = $records[$date] ?? $last;
        }

        return $days === null ? $totals : array_slice($totals, -$days, preserve_keys: true);
    }
}
