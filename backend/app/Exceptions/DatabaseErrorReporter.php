<?php

namespace App\Exceptions;

use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Log;
use PDOException;

/**
 * The message of a database exception can contain the values of a query or of a row.
 * Thus, the log gets only the query without values, the error code and the location.
 */
class DatabaseErrorReporter
{
    public function report(PDOException $e): void
    {
        Log::error('A database query failed.', [
            'exception' => $e::class,
            'code' => $e->getCode(),
            'sql' => $e instanceof QueryException ? $e->getSql() : null,
            'trace' => collect($e->getTrace())
                ->filter(fn (array $frame): bool => isset($frame['file']))
                ->map(fn (array $frame): string => $frame['file'].':'.($frame['line'] ?? 0))
                ->take(30)
                ->values()
                ->all(),
        ]);
    }
}
