<?php

namespace App\Exceptions;

use Exception;

class ApiException extends Exception
{
    /**
     * @param  array<string, mixed>  $extra
     * @param  array<string, string|int>  $headers
     */
    public function __construct(
        public readonly int $status,
        public readonly string $errorCode,
        string $message,
        public readonly array $extra = [],
        public readonly array $headers = [],
    ) {
        parent::__construct($message);
    }

    public static function notFound(): self
    {
        return new self(404, 'not_found', 'Not found.');
    }

    public static function passwordRequired(): self
    {
        return new self(401, 'password_required', 'A password is necessary.');
    }

    public static function passwordInvalid(): self
    {
        return new self(401, 'password_invalid', 'The password is wrong.');
    }

    public static function revisionConflict(int $revision): self
    {
        return new self(409, 'revision_conflict', 'The profile has a newer revision.', ['revision' => $revision]);
    }

    public static function profileExists(): self
    {
        return new self(409, 'profile_exists', 'The profile ID is in use.');
    }

    public static function rateLimited(int $retryAfter): self
    {
        return new self(429, 'rate_limited', 'There are too many requests.', headers: ['Retry-After' => $retryAfter]);
    }
}
