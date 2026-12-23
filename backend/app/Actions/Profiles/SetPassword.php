<?php

namespace App\Actions\Profiles;

use App\Models\Profile;
use App\Models\Share;

class SetPassword
{
    /**
     * A null password removes the password. The change does not change the date of the profile.
     */
    public function handle(Profile|Share $target, #[\SensitiveParameter] ?string $password): void
    {
        $target->timestamps = false;
        $target->password_hash = $password === null ? null : password_hash($password, PASSWORD_ARGON2ID);
        $target->save();
    }
}
