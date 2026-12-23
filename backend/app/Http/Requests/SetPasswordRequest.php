<?php

namespace App\Http\Requests;

use App\Rules\NewPassword;
use Illuminate\Foundation\Http\FormRequest;

class SetPasswordRequest extends FormRequest
{
    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return ['password' => ['present', new NewPassword]];
    }
}
