<?php

namespace App\Support;

use Carbon\CarbonInterface;

final class Timestamp
{
    public static function format(CarbonInterface $time): string
    {
        return $time->toImmutable()->utc()->format('Y-m-d\TH:i:s\Z');
    }
}
