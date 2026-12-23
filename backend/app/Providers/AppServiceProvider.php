<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Stack traces must not contain argument values, such as tokens or passwords.
        ini_set('zend.exception_ignore_args', '1');
    }

    public function boot(): void
    {
        RateLimiter::for('api', fn (Request $request): Limit => Limit::perMinute(
            config('ourkinks.rate_limits.requests_per_minute'),
        )->by($request->ip()));

        RateLimiter::for('profile-create', fn (Request $request): Limit => Limit::perHour(
            config('ourkinks.rate_limits.creations_per_hour'),
        )->by($request->ip()));
    }
}
