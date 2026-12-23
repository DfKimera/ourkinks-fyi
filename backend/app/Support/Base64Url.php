<?php

namespace App\Support;

final class Base64Url
{
    public const string PATTERN = '/^[A-Za-z0-9_-]++\z/';

    public static function decode(#[\SensitiveParameter] string $value): ?string
    {
        if (preg_match(self::PATTERN, $value) !== 1) {
            return null;
        }

        $decoded = base64_decode(strtr($value, '-_', '+/'), true);

        return $decoded === false ? null : $decoded;
    }
}
