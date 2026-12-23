<?php

namespace App\Http\Requests;

use App\Rules\SectionMap;
use App\Support\Base64Url;
use App\Support\Patterns;
use Illuminate\Foundation\Http\FormRequest;

/**
 * The fields that are the same when the client makes a profile and when it saves a profile.
 */
abstract class ProfileRequest extends FormRequest
{
    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        $blob = ['required', 'string', 'max:'.config('ourkinks.limits.blob_length'), 'regex:'.Base64Url::PATTERN];

        return [
            'cryptoVersion' => ['required', 'integer:strict', 'in:1'],
            'ownerEnvelope' => $blob,
            'sections' => ['present', 'array', 'max:'.config('ourkinks.limits.sections'), new SectionMap],
            'shares' => ['present', 'array', 'list', 'max:'.config('ourkinks.limits.shares')],
            'shares.*' => ['array'],
            'shares.*.salt' => ['required', 'string', 'regex:'.Patterns::SALT, 'distinct:strict'],
            'shares.*.envelope' => $blob,
        ];
    }

    /**
     * Laravel skips most rules for a blank string. A null value makes the `array` rule fail.
     */
    protected function prepareForValidation(): void
    {
        foreach (['sections', 'shares'] as $key) {
            if (is_string($this->input($key))) {
                $this->merge([$key => null]);
            }
        }
    }

    /**
     * @return list<mixed>
     */
    protected function tokenHashRules(string $presence): array
    {
        return [$presence, 'string', 'regex:'.Patterns::TOKEN_HASH];
    }
}
