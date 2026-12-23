<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * A password of 8 to 200 characters, or null. Laravel does not apply `min` to a blank string.
 */
class NewPassword implements ValidationRule
{
    /** Run this rule for blank strings too. */
    public bool $implicit = true;

    public function validate(string $attribute, #[\SensitiveParameter] mixed $value, Closure $fail): void
    {
        if ($value !== null && (! is_string($value) || mb_strlen($value) < 8 || mb_strlen($value) > 200)) {
            $fail('A password has 8 to 200 characters.');
        }
    }
}
