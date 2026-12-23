<?php

use App\Http\Controllers\SpaController;
use Illuminate\Support\Facades\Route;

// The application handles its own paths. This route needs no session and no cookie.
Route::get('{path?}', SpaController::class)
    ->where('path', '^(?!(api|admin)(/|$)).*')
    ->withoutMiddleware('web');
