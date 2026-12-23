<?php

namespace App\Http\Controllers\Api;

use App\Actions\Profiles\LoadProfile;
use App\Http\Controllers\Controller;
use App\Http\Resources\SharedProfileResource;
use Illuminate\Http\Request;

class ShareController extends Controller
{
    public function show(Request $request, LoadProfile $load): SharedProfileResource
    {
        $share = $request->attributes->get('share');

        $profile = $load->handle($share->profile_id, [
            'sections',
            'shares' => fn ($query) => $query->whereKey($share->id),
        ]);

        // A save can remove the share between the token check and this read.
        abort_if($profile->shares->isEmpty(), 404);

        return SharedProfileResource::make($profile);
    }
}
