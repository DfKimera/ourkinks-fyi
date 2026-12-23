<?php

namespace App\Support;

/**
 * The formats of the values in the API. All patterns are anchored at the true end of the text.
 */
final class Patterns
{
    public const string PROFILE_ID = '/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\z/';

    public const string SALT = '/^[A-Za-z0-9_-]{22}\z/';

    public const string TOKEN_HASH = '/^[0-9a-f]{64}\z/';

    public const string SECTION_NAME = '/^[a-zA-Z]{1,32}\z/';
}
