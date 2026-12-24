<?php

namespace App\Filament\Widgets;

use App\Support\Totals;
use Filament\Widgets\StatsOverviewWidget;
use Filament\Widgets\StatsOverviewWidget\Stat;

class TotalsOverview extends StatsOverviewWidget
{
    protected static ?int $sort = 1;

    protected int|array|null $columns = 2;

    protected function getStats(): array
    {
        $totals = Totals::current();

        return [
            Stat::make('Profiles', number_format($totals['profiles'])),
            Stat::make('Share links', number_format($totals['shares'])),
        ];
    }
}
