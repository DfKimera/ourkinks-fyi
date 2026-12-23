<?php

namespace App\Actions\Profiles;

use App\Exceptions\ApiException;
use App\Models\Profile;
use Illuminate\Support\Facades\DB;

class LoadProfile
{
    /**
     * Read a profile and its related rows from one revision. The shared lock stops a save during the read.
     *
     * @param  array<int|string, mixed>  $relations
     */
    public function handle(string $id, array $relations): Profile
    {
        return DB::transaction(function () use ($id, $relations): Profile {
            $profile = Profile::query()->sharedLock()->find($id) ?? throw ApiException::notFound();

            return $profile->load($relations);
        });
    }
}
