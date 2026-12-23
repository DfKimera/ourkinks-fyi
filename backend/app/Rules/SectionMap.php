<?php

namespace App\Rules;

use App\Support\Base64Url;
use App\Support\Patterns;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * An object that has a section name as each key and a blob as each value.
 */
class SectionMap implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_array($value)) {
            return;
        }

        foreach ($value as $name => $blob) {
            if (preg_match(Patterns::SECTION_NAME, (string) $name) !== 1) {
                $fail('A section name is not valid.');

                return;
            }

            if (! is_string($blob) || strlen($blob) > config('ourkinks.limits.blob_length') || preg_match(Base64Url::PATTERN, $blob) !== 1) {
                $fail("The section {$name} does not have a valid blob.");

                return;
            }
        }
    }
}
