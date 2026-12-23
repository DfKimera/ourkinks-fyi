<?php

namespace App\Support;

final class AccessToken
{
    /**
     * Compare a token from a request with the stored SHA-256 hash of its 32 bytes.
     */
    public static function matches(#[\SensitiveParameter] ?string $token, #[\SensitiveParameter] string $hash): bool
    {
        if ($token === null || strlen($token) !== 43) {
            return false;
        }

        $bytes = Base64Url::decode($token);

        return $bytes !== null && strlen($bytes) === 32 && hash_equals($hash, hash('sha256', $bytes));
    }
}
