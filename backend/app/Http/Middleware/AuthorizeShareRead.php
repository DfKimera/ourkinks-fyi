<?php

namespace App\Http\Middleware;

use App\Exceptions\ApiException;
use App\Models\Share;
use App\Support\AccessToken;
use App\Support\PasswordGate;
use App\Support\Patterns;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Checks the read token, then the share password. Puts the share in the request attributes.
 */
class AuthorizeShareRead
{
    public function __construct(private PasswordGate $passwords) {}

    public function handle(Request $request, Closure $next): Response
    {
        $id = (string) $request->route('id');
        $salt = (string) $request->route('salt');

        $share = preg_match(Patterns::PROFILE_ID, $id) === 1 && preg_match(Patterns::SALT, $salt) === 1
            ? Share::query()->where('profile_id', $id)->where('salt', $salt)->first()
            : null;

        if ($share === null || ! AccessToken::matches($request->header('X-Access-Token'), $share->read_token_hash)) {
            throw ApiException::notFound();
        }

        $this->passwords->check($request, $share->password_hash, "{$id}:{$salt}");

        $request->attributes->set('share', $share);

        return $next($request);
    }
}
