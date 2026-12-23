<?php

namespace App\Support;

use App\Exceptions\ApiException;
use Illuminate\Cache\RateLimiter;
use Illuminate\Http\Request;

/**
 * Checks a management password or a share password. It counts only the wrong passwords.
 */
class PasswordGate
{
    public function __construct(private RateLimiter $limiter) {}

    public function check(Request $request, #[\SensitiveParameter] ?string $hash, string $target): void
    {
        if ($hash === null) {
            return;
        }

        $header = (string) $request->header('X-Access-Password');

        if ($header === '') {
            throw ApiException::passwordRequired();
        }

        $keys = [
            'ip' => "password:{$target}:{$request->ip()}",
            'target' => "password:{$target}",
        ];

        // Count the attempt first, so that parallel requests cannot pass the limit.
        // The IP limit is first, so that a blocked address does not fill the limit of the target.
        foreach ($keys as $scope => $key) {
            $limit = config("ourkinks.rate_limits.password_{$scope}");

            if ($this->limiter->hit($key, $limit['decay_seconds']) > $limit['attempts']) {
                throw ApiException::rateLimited($this->limiter->availableIn($key));
            }
        }

        $password = Base64Url::decode($header);

        if ($password === null || ! password_verify($password, $hash)) {
            throw ApiException::passwordInvalid();
        }

        foreach ($keys as $key) {
            $this->limiter->clear($key);
        }
    }
}
