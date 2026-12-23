<?php

namespace App\Http\Controllers;

use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Serves the page of the front-end application. The page is not in the public directory,
 * because the web server would then send it without the security headers.
 */
class SpaController extends Controller
{
    private const array HEADERS = [
        'Cache-Control' => 'no-cache',
        'Content-Type' => 'text/html; charset=UTF-8',
        'Content-Security-Policy' => "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; "
            ."img-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; "
            ."base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        'Cross-Origin-Opener-Policy' => 'same-origin',
        'Permissions-Policy' => 'camera=(), geolocation=(), microphone=()',
        'Referrer-Policy' => 'no-referrer',
        'X-Content-Type-Options' => 'nosniff',
        'X-Robots-Tag' => 'noindex',
    ];

    public function __invoke(): BinaryFileResponse
    {
        $page = config('ourkinks.spa_page');

        abort_unless(is_file($page), 404);

        return response()->file($page, self::HEADERS);
    }
}
