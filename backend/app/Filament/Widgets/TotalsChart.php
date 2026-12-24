<?php

namespace App\Filament\Widgets;

use App\Support\Totals;
use Carbon\CarbonImmutable;
use Filament\Widgets\ChartWidget;

class TotalsChart extends ChartWidget
{
    protected static ?int $sort = 2;

    protected int|string|array $columnSpan = 'full';

    protected ?string $heading = 'Growth';

    protected ?string $description = 'Total profiles and share links at the end of each day (UTC). Deleted profiles and links are not in the totals.';

    protected ?string $maxHeight = '320px';

    public ?string $filter = '30';

    protected function getType(): string
    {
        return 'line';
    }

    /**
     * @return array<string, string>
     */
    protected function getFilters(): array
    {
        return ['30' => 'Last 30 days', '90' => 'Last 90 days', '365' => 'Last year', 'all' => 'All days'];
    }

    protected function getData(): array
    {
        // The browser can send any text as the filter.
        $days = array_key_exists((string) $this->filter, $this->getFilters()) ? $this->filter : '30';
        $totals = Totals::perDay($days === 'all' ? null : (int) $days);

        return [
            'datasets' => [
                $this->line('Profiles', '#2a78d6', array_column($totals, 'profiles')),
                $this->line('Share links', '#eb6834', array_column($totals, 'shares')),
            ],
            'labels' => array_map(
                fn (string $date): string => CarbonImmutable::parse($date)->format('j M Y'),
                array_keys($totals),
            ),
        ];
    }

    /**
     * @param  list<int>  $values
     * @return array<string, mixed>
     */
    private function line(string $label, string $color, array $values): array
    {
        return [
            'label' => $label,
            'data' => $values,
            'borderColor' => $color,
            'backgroundColor' => $color,
            'pointBackgroundColor' => $color,
            'borderWidth' => 2,
            // With few days, a line without points is hard to see.
            'pointRadius' => count($values) > 31 ? 0 : 4,
            'pointHoverRadius' => 5,
        ];
    }

    protected function getOptions(): array
    {
        return [
            'interaction' => ['mode' => 'index', 'intersect' => false],
            'scales' => [
                'x' => ['grid' => ['display' => false], 'ticks' => ['maxTicksLimit' => 8, 'maxRotation' => 0]],
                'y' => ['beginAtZero' => true, 'ticks' => ['precision' => 0]],
            ],
        ];
    }
}
