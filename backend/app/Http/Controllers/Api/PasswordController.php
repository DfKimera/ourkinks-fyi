<?php

namespace App\Http\Controllers\Api;

use App\Actions\Profiles\SetPassword;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\SetPasswordRequest;
use Illuminate\Http\Response;

class PasswordController extends Controller
{
    public function profile(SetPasswordRequest $request, SetPassword $setPassword): Response
    {
        $setPassword->handle($request->attributes->get('profile'), $request->validated('password'));

        return response()->noContent();
    }

    public function share(SetPasswordRequest $request, SetPassword $setPassword, string $id, string $salt): Response
    {
        $share = $request->attributes->get('profile')->shares()->where('salt', $salt)->first()
            ?? throw ApiException::notFound();

        $setPassword->handle($share, $request->validated('password'));

        return response()->noContent();
    }
}
