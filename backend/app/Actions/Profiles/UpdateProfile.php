<?php

namespace App\Actions\Profiles;

use App\Exceptions\ApiException;
use App\Models\Profile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class UpdateProfile
{
    /**
     * @param  array<string, mixed>  $data  The validated body of the request.
     */
    public function handle(Profile $profile, #[\SensitiveParameter] array $data): Profile
    {
        return DB::transaction(function () use ($profile, $data): Profile {
            // The condition on the revision is also the lock. It must be the first statement.
            $updated = Profile::query()
                ->whereKey($profile->id)
                ->where('revision', $data['baseRevision'])
                ->update([
                    'revision' => $data['baseRevision'] + 1,
                    'crypto_version' => $data['cryptoVersion'],
                    'owner_envelope' => $data['ownerEnvelope'],
                ]);

            if ($updated === 0) {
                $revision = Profile::query()->whereKey($profile->id)->value('revision');

                throw $revision === null ? ApiException::notFound() : ApiException::revisionConflict((int) $revision);
            }

            $this->replaceSections($profile, $data['sections']);
            $this->syncShares($profile, $data['shares']);

            return $profile->refresh()->load('sections', 'shares');
        });
    }

    /**
     * @param  array<string, string>  $sections
     */
    private function replaceSections(Profile $profile, array $sections): void
    {
        $profile->sections()->delete();

        foreach ($sections as $name => $ciphertext) {
            $profile->sections()->create(['name' => $name, 'ciphertext' => $ciphertext]);
        }
    }

    /**
     * A share that exists keeps its read token and its password.
     *
     * @param  list<array<string, string|null>>  $shares
     */
    private function syncShares(Profile $profile, array $shares): void
    {
        $profile->shares()->whereNotIn('salt', array_column($shares, 'salt'))->delete();
        $existing = $profile->shares()->get()->keyBy('salt');

        foreach ($shares as $index => $share) {
            if ($current = $existing->get($share['salt'])) {
                $current->update(['envelope' => $share['envelope']]);

                continue;
            }

            if (empty($share['readTokenHash'])) {
                throw ValidationException::withMessages([
                    "shares.{$index}.readTokenHash" => 'A new share needs a read token hash.',
                ]);
            }

            $profile->shares()->create([
                'salt' => $share['salt'],
                'read_token_hash' => $share['readTokenHash'],
                'envelope' => $share['envelope'],
            ]);
        }
    }
}
