<?php

namespace App\Actions\Profiles;

use App\Exceptions\ApiException;
use App\Models\Profile;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;

class CreateProfile
{
    /**
     * @param  array<string, mixed>  $data  The validated body of the request.
     */
    public function handle(#[\SensitiveParameter] array $data): Profile
    {
        return DB::transaction(function () use ($data): Profile {
            if (Profile::query()->whereKey($data['id'])->exists()) {
                throw ApiException::profileExists();
            }

            try {
                $profile = Profile::create([
                    'id' => $data['id'],
                    'write_token_hash' => $data['writeTokenHash'],
                    'crypto_version' => $data['cryptoVersion'],
                    'revision' => 1,
                    'owner_envelope' => $data['ownerEnvelope'],
                ]);
            } catch (UniqueConstraintViolationException) {
                throw ApiException::profileExists();
            }

            foreach ($data['sections'] as $name => $ciphertext) {
                $profile->sections()->create(['name' => $name, 'ciphertext' => $ciphertext]);
            }

            foreach ($data['shares'] as $share) {
                $profile->shares()->create([
                    'salt' => $share['salt'],
                    'read_token_hash' => $share['readTokenHash'],
                    'envelope' => $share['envelope'],
                ]);
            }

            return $profile->load('sections', 'shares');
        });
    }
}
