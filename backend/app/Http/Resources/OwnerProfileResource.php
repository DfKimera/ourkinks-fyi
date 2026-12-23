<?php

namespace App\Http\Resources;

use App\Models\Profile;
use App\Models\Share;
use App\Support\Timestamp;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Profile
 */
class OwnerProfileResource extends JsonResource
{
    public static $wrap = null;

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'cryptoVersion' => $this->crypto_version,
            'revision' => $this->revision,
            'hasPassword' => $this->password_hash !== null,
            'updatedAt' => Timestamp::format($this->updated_at),
            'ownerEnvelope' => $this->owner_envelope,
            'sections' => (object) $this->sections->pluck('ciphertext', 'name')->all(),
            'shares' => $this->shares->map(fn (Share $share): array => [
                'salt' => $share->salt,
                'hasPassword' => $share->password_hash !== null,
                'envelope' => $share->envelope,
            ])->all(),
        ];
    }
}
