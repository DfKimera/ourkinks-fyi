<?php

namespace App\Http\Controllers\Api;

use App\Actions\Profiles\CreateProfile;
use App\Actions\Profiles\LoadProfile;
use App\Actions\Profiles\UpdateProfile;
use App\Actions\Statistics\RecordDailyTotals;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProfileRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\OwnerProfileResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class ProfileController extends Controller
{
    public function store(StoreProfileRequest $request, CreateProfile $create): JsonResponse
    {
        $profile = $create->handle($request->validated());
        RecordDailyTotals::afterResponse();

        return OwnerProfileResource::make($profile)
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, LoadProfile $load): OwnerProfileResource
    {
        $profile = $request->attributes->get('profile');

        return OwnerProfileResource::make($load->handle($profile->id, ['sections', 'shares']));
    }

    public function update(UpdateProfileRequest $request, UpdateProfile $update): OwnerProfileResource
    {
        $profile = $update->handle($request->attributes->get('profile'), $request->validated());
        RecordDailyTotals::afterResponse();

        return OwnerProfileResource::make($profile);
    }

    public function destroy(Request $request): Response
    {
        $request->attributes->get('profile')->delete();
        RecordDailyTotals::afterResponse();

        return response()->noContent();
    }
}
