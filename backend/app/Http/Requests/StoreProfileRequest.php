<?php

namespace App\Http\Requests;

use App\Support\Patterns;

class StoreProfileRequest extends ProfileRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'id' => ['required', 'string', 'regex:'.Patterns::PROFILE_ID],
            'writeTokenHash' => $this->tokenHashRules('required'),
            'shares.*.readTokenHash' => $this->tokenHashRules('required'),
        ];
    }
}
