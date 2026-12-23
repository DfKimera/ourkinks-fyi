<?php

namespace App\Http\Requests;

class UpdateProfileRequest extends ProfileRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'baseRevision' => ['required', 'integer:strict', 'min:1'],
            // Only a new share needs the hash. The action checks that, because it knows which shares exist.
            'shares.*.readTokenHash' => $this->tokenHashRules('nullable'),
        ];
    }
}
