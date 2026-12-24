<?php

namespace App\Actions\Statistics;

use App\Support\Totals;
use Illuminate\Support\Facades\DB;

/**
 * Records the totals of today (UTC). The last change of a day sets the value for that day.
 */
class RecordDailyTotals
{
    public function handle(): void
    {
        DB::table('daily_totals')->upsert(
            [['date' => today()->toDateString(), ...Totals::current()]],
            ['date'],
            ['profiles', 'shares'],
        );
    }

    /**
     * Records the totals after the response, so that a save does not wait or fail because of the statistics.
     */
    public static function afterResponse(): void
    {
        defer(fn () => app(self::class)->handle(), self::class);
    }
}
