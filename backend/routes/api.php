<?php

use App\Http\Controllers\Api\CatalogueController;
use App\Http\Controllers\Api\PasswordController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ShareController;
use Illuminate\Support\Facades\Route;

Route::middleware('throttle:api')->group(function (): void {
    Route::get('catalogue', CatalogueController::class);

    Route::middleware('no-store')->group(function (): void {
        Route::post('profiles', [ProfileController::class, 'store'])->middleware('throttle:profile-create');

        Route::middleware('profile.write')->group(function (): void {
            Route::get('profiles/{id}', [ProfileController::class, 'show']);
            Route::put('profiles/{id}', [ProfileController::class, 'update']);
            Route::delete('profiles/{id}', [ProfileController::class, 'destroy']);
            Route::put('profiles/{id}/password', [PasswordController::class, 'profile']);
            Route::put('profiles/{id}/shares/{salt}/password', [PasswordController::class, 'share']);
        });

        Route::get('profiles/{id}/shares/{salt}', [ShareController::class, 'show'])->middleware('share.read');
    });
});
