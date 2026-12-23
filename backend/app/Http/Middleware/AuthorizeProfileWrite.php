<?php

namespace App\Http\Middleware;

use App\Exceptions\ApiException;
use App\Models\Profile;
use App\Support\AccessToken;
use App\Support\PasswordGate;
use App\Support\Patterns;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Checks the write token, then the management password. Puts the profile in the request attributes.
 */
class AuthorizeProfileWrite
{
    public function __construct(private PasswordGate $passwords) {}

    public function handle(Request $request, Closure $next): Response
    {
        $id = (string) $request->route('id');
        $profile = preg_match(Patterns::PROFILE_ID, $id) === 1 ? Profile::query()->find($id) : null;

        if ($profile === null || ! AccessToken::matches($request->header('X-Access-Token'), $profile->write_token_hash)) {
            throw ApiException::notFound();
        }

        $this->passwords->check($request, $profile->password_hash, $profile->id);

        $request->attributes->set('profile', $profile);

        return $next($request);
    }
}
