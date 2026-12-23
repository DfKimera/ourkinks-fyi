<?php

namespace App\Http\Resources;

use App\Models\Profile;
use App\Support\Timestamp;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A profile with only the one share that the reader opened.
 *
 * @mixin Profile
 */
class SharedProfileResource extends JsonResource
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
            'updatedAt' => Timestamp::format($this->updated_at),
            'envelope' => $this->shares->sole()->envelope,
            'sections' => (object) $this->sections->pluck('ciphertext', 'name')->all(),
        ];
    }
}
