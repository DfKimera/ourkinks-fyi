<?php

use App\Models\Profile;
use App\Models\Share;

beforeEach(function (): void {
    $this->postJson('/api/v1/profiles', profileBody())->assertCreated();
});

function setOwnerPassword(?string $password, ?string $current = null): void
{
    test()->putJson(profileUrl('/password'), ['password' => $password], writeHeaders($current))->assertNoContent();
}

function setSharePassword(?string $password): void
{
    test()->putJson(shareUrl('a', '/password'), ['password' => $password], writeHeaders())->assertNoContent();
}

it('protects the profile with the management password', function (): void {
    setOwnerPassword('secret password');

    expect(Profile::sole()->password_hash)->toStartWith('$argon2id$');

    $this->getJson(profileUrl(), writeHeaders())->assertUnauthorized()->assertJsonPath('code', 'password_required');
    $this->getJson(profileUrl(), writeHeaders('wrong password'))->assertUnauthorized()->assertJsonPath('code', 'password_invalid');
    $this->getJson(profileUrl(), [...writeHeaders(), 'X-Access-Password' => '***'])->assertJsonPath('code', 'password_invalid');
    $this->getJson(profileUrl(), writeHeaders('secret password'))->assertOk()->assertJsonPath('hasPassword', true);
    $this->putJson(profileUrl(), updateBody(), writeHeaders())->assertUnauthorized();
    $this->deleteJson(profileUrl(), [], writeHeaders())->assertUnauthorized();
    $this->putJson(profileUrl('/password'), ['password' => null], writeHeaders())->assertUnauthorized();
    $this->putJson(shareUrl('a', '/password'), ['password' => null], writeHeaders())->assertUnauthorized();
});

it('checks the token before the password', function (): void {
    setOwnerPassword('secret password');

    $this->getJson(profileUrl(), writeHeaders(seed: 'wrong'))->assertNotFound();
});

it('keeps spaces and characters that are not ASCII', function (): void {
    setOwnerPassword('  sénha secreta  ');

    $this->getJson(profileUrl(), writeHeaders('  sénha secreta  '))->assertOk();
    $this->getJson(profileUrl(), writeHeaders('sénha secreta'))->assertUnauthorized();
});

it('removes the management password', function (): void {
    setOwnerPassword('secret password');
    setOwnerPassword(null, 'secret password');

    $this->getJson(profileUrl(), writeHeaders())->assertOk()->assertJsonPath('hasPassword', false);
});

it('refuses a password with a length that is not valid', function (mixed $password): void {
    $this->putJson(profileUrl('/password'), ['password' => $password], writeHeaders())
        ->assertUnprocessable()
        ->assertJsonStructure(['errors' => ['password']]);
})->with(['short' => 'seven77', 'long' => str_repeat('a', 201), 'empty' => '', 'blank' => '   ', 'number' => 12345678]);

it('does not remove a password if the field is absent', function (): void {
    $this->putJson(profileUrl('/password'), [], writeHeaders())->assertUnprocessable();
});

it('protects a share, and the password stays after a save', function (): void {
    setSharePassword('share password');
    $reader = writeHeaders(seed: 'read-a');

    $this->getJson(shareUrl(), $reader)->assertUnauthorized()->assertJsonPath('code', 'password_required');
    $this->getJson(shareUrl(), writeHeaders('wrong password', 'read-a'))->assertJsonPath('code', 'password_invalid');

    $this->putJson(profileUrl(), updateBody(), writeHeaders())->assertOk()->assertJsonPath('shares.0.hasPassword', true);
    $this->getJson(shareUrl(), writeHeaders('share password', 'read-a'))->assertOk();

    setSharePassword(null);
    $this->getJson(shareUrl(), $reader)->assertOk();
});

it('gives 404 for the password of an unknown share', function (): void {
    $this->putJson(shareUrl('b', '/password'), ['password' => 'share password'], writeHeaders())
        ->assertNotFound()
        ->assertJsonPath('code', 'not_found');

    expect(Share::sole()->password_hash)->toBeNull();
});

it('limits wrong passwords from one address', function (): void {
    setSharePassword('share password');
    $wrong = writeHeaders('wrong password', 'read-a');

    foreach (range(1, 5) as $attempt) {
        $this->getJson(shareUrl(), $wrong)->assertUnauthorized();
    }

    $this->getJson(shareUrl(), $wrong)
        ->assertTooManyRequests()
        ->assertJsonPath('code', 'rate_limited')
        ->assertHeader('Retry-After');
    $this->getJson(shareUrl(), writeHeaders('share password', 'read-a'))->assertTooManyRequests();
    $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.2'])
        ->getJson(shareUrl(), writeHeaders('share password', 'read-a'))->assertOk();
});

it('clears the count after the correct password and does not count a request without one', function (): void {
    setOwnerPassword('secret password');

    foreach (range(1, 3) as $round) {
        foreach (range(1, 4) as $attempt) {
            $this->getJson(profileUrl(), writeHeaders('wrong password'))->assertUnauthorized();
            $this->getJson(profileUrl(), writeHeaders())->assertUnauthorized();
        }

        $this->getJson(profileUrl(), writeHeaders('secret password'))->assertOk();
    }
});

it('limits wrong passwords for one target from all addresses', function (): void {
    config(['ourkinks.rate_limits.password_target.attempts' => 3]);
    setOwnerPassword('secret password');

    foreach (range(1, 3) as $address) {
        $this->withServerVariables(['REMOTE_ADDR' => "10.0.0.{$address}"])
            ->getJson(profileUrl(), writeHeaders('wrong password'))->assertUnauthorized();
    }

    $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.9'])
        ->getJson(profileUrl(), writeHeaders('secret password'))->assertTooManyRequests();
});
