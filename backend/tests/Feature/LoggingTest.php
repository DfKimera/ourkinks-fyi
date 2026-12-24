<?php

use App\Models\Profile;
use App\Models\Share;
use Illuminate\Support\Facades\Log;

beforeEach(function (): void {
    $this->log = storage_path('framework/testing/log-'.getmypid().'.log');
    @unlink($this->log);
    config(['logging.default' => 'single', 'logging.channels.single.path' => $this->log]);
    Log::forgetChannel('single');
});

afterEach(fn () => @unlink($this->log));

function expectNoSecrets(string $log, array $secrets): void
{
    $content = file_get_contents($log);

    expect($content)->toContain('A database query failed.');

    foreach ($secrets as $secret) {
        expect($content)->not->toContain($secret);
    }
}

it('does not log blobs or hashes when a save fails', function (): void {
    // The column does not exist, so the save fails. Do not change the schema here: MySQL then commits the test data.
    Share::creating(function (Share $share): void {
        $share->setAttribute('missing_column', 1);
    });

    $this->postJson('/api/v1/profiles', profileBody())
        ->assertInternalServerError()
        ->assertExactJson(['code' => 'server_error', 'message' => 'The server had an error.']);

    expectNoSecrets($this->log, ['owner-blob', 'identity-blob', 'envelope-a', tokenHash(), tokenHash('read-a'), profileBody()['id']]);
});

it('does not log a token or a password when a password change fails', function (): void {
    $this->postJson('/api/v1/profiles', profileBody())->assertCreated();
    // The column does not exist, so the update fails on each database system.
    Profile::updating(function (Profile $profile): void {
        $profile->setAttribute('missing_column', 1);
    });

    $this->putJson(profileUrl('/password'), ['password' => 'secret password'], writeHeaders())
        ->assertInternalServerError();

    expectNoSecrets($this->log, ['secret password', '$argon2id', accessToken(), passwordHeader('secret password')]);
});
