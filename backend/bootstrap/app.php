<?php

use App\Exceptions\ApiErrorRenderer;
use App\Exceptions\ApiException;
use App\Exceptions\DatabaseErrorReporter;
use App\Http\Middleware\AuthorizeProfileWrite;
use App\Http\Middleware\AuthorizeShareRead;
use App\Http\Middleware\NoStore;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        apiPrefix: 'api/v1',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'no-store' => NoStore::class,
            'profile.write' => AuthorizeProfileWrite::class,
            'share.read' => AuthorizeShareRead::class,
        ]);

        // The API must get passwords and blobs exactly as the client sends them.
        $isApi = fn (Request $request): bool => $request->is('api/*');
        $middleware->trimStrings(except: [$isApi]);
        $middleware->convertEmptyStringsToNull(except: [$isApi]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->dontReport(ApiException::class);
        $exceptions->dontFlash(['ownerEnvelope', 'sections', 'shares', 'writeTokenHash']);

        $exceptions->report(function (PDOException $e): void {
            app(DatabaseErrorReporter::class)->report($e);
        })->stop();

        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->render(
            fn (Throwable $e, Request $request) => $request->is('api/*') ? app(ApiErrorRenderer::class)->render($e) : null,
        );
    })->create();
