<?php

use App\Models\Profile;
use App\Models\ProfileSection;
use App\Models\Share;

function createProfile(array $overrides = []): void
{
    test()->postJson('/api/v1/profiles', profileBody($overrides))->assertCreated();
}

it('creates a profile', function (): void {
    $this->postJson('/api/v1/profiles', profileBody())
        ->assertCreated()
        ->assertHeader('Cache-Control', 'no-store, private')
        ->assertJson([
            'id' => profileBody()['id'],
            'cryptoVersion' => 1,
            'revision' => 1,
            'hasPassword' => false,
            'ownerEnvelope' => 'owner-blob',
            'sections' => ['identity' => 'identity-blob', 'kinks' => 'kinks-blob'],
            'shares' => [['salt' => str_repeat('a', 22), 'hasPassword' => false, 'envelope' => 'envelope-a']],
        ])
        ->assertJsonStructure(['updatedAt'])
        ->assertJsonMissingPath('writeTokenHash')
        ->assertJsonMissingPath('shares.0.readTokenHash');
});

it('gives empty sections as an object', function (): void {
    $response = $this->postJson('/api/v1/profiles', profileBody(['sections' => [], 'shares' => []]))->assertCreated();

    expect($response->getContent())->toContain('"sections":{}', '"shares":[]');
});

it('refuses an ID that is in use', function (): void {
    createProfile();

    $this->postJson('/api/v1/profiles', profileBody())->assertStatus(409)->assertJsonPath('code', 'profile_exists');
});

it('refuses a body that is not valid', function (array $overrides, string $error): void {
    $this->postJson('/api/v1/profiles', profileBody($overrides))
        ->assertUnprocessable()
        ->assertJsonPath('code', 'invalid')
        ->assertJsonStructure(['message', 'errors' => [$error]]);

    expect(Profile::count())->toBe(0);
})->with([
    'UUID that is not version 4' => [['id' => '3f0c7b52-9a1e-1d3b-8c6f-1a2b3c4d5e6f'], 'id'],
    'UUID in upper case' => [['id' => '3F0C7B52-9A1E-4D3B-8C6F-1A2B3C4D5E6F'], 'id'],
    'crypto version' => [['cryptoVersion' => 2], 'cryptoVersion'],
    'token hash in upper case' => [['writeTokenHash' => str_repeat('A', 64)], 'writeTokenHash'],
    'envelope that is not base64url' => [['ownerEnvelope' => 'a+b='], 'ownerEnvelope'],
    'envelope with a line end' => [['ownerEnvelope' => "abc\n"], 'ownerEnvelope'],
    'envelope with a space' => [['ownerEnvelope' => ' abc'], 'ownerEnvelope'],
    'envelope that is too long' => [['ownerEnvelope' => str_repeat('a', 1_400_001)], 'ownerEnvelope'],
    'section name' => [['sections' => ['bad-name' => 'abc']], 'sections'],
    'section name that is too long' => [['sections' => [str_repeat('a', 33) => 'abc']], 'sections'],
    'section blob' => [['sections' => ['identity' => '!!']], 'sections'],
    'too many sections' => [['sections' => array_combine(array_map(fn ($i) => 's'.chr(65 + intdiv($i, 26)).chr(65 + $i % 26), range(1, 33)), array_fill(0, 33, 'abc'))], 'sections'],
    'sections that are absent' => [['sections' => null], 'sections'],
    'sections as a blank string' => [['sections' => ''], 'sections'],
    'shares as a blank string' => [['shares' => ''], 'shares'],
    'short salt' => [['shares' => [['salt' => 'abc', 'readTokenHash' => tokenHash(), 'envelope' => 'abc']]], 'shares.0.salt'],
    'salt used two times' => [['shares' => [shareBody('a'), shareBody('a')]], 'shares.0.salt'],
    'share without a token hash' => [['shares' => [['salt' => str_repeat('a', 22), 'envelope' => 'abc']]], 'shares.0.readTokenHash'],
    'too many shares' => [['shares' => array_map(fn ($i) => [...shareBody('a'), 'salt' => sprintf('%022d', $i)], range(1, 51))], 'shares'],
]);

it('reads a profile with the write token', function (): void {
    createProfile();

    $this->getJson(profileUrl(), writeHeaders())
        ->assertOk()
        ->assertHeader('Cache-Control', 'no-store, private')
        ->assertJsonPath('sections.identity', 'identity-blob');
});

it('gives the same 404 for each wrong value', function (string $method, string $url, array $headers): void {
    createProfile();
    $expected = '{"code":"not_found","message":"Not found."}';

    $response = $this->json($method, $url, updateBody(), $headers)->assertNotFound();

    expect($response->getContent())->toBe($expected);
})->with(function (): array {
    $other = '/api/v1/profiles/11111111-1111-4111-8111-111111111111';
    $cases = [];

    foreach ([
        ['GET', ''], ['PUT', ''], ['DELETE', ''], ['PUT', '/password'],
        ['PUT', '/shares/aaaaaaaaaaaaaaaaaaaaaa/password'],
    ] as [$method, $path]) {
        $cases["{$method}{$path} unknown ID"] = [$method, $other.$path, writeHeaders()];
        $cases["{$method}{$path} wrong token"] = [$method, profileUrl($path), writeHeaders(seed: 'wrong')];
        $cases["{$method}{$path} no token"] = [$method, profileUrl($path), []];
        $cases["{$method}{$path} bad token"] = [$method, profileUrl($path), ['X-Access-Token' => '%%%']];
        $cases["{$method}{$path} bad ID"] = [$method, '/api/v1/profiles/nope'.$path, writeHeaders()];
    }

    return [
        ...$cases,
        'share with the write token' => ['GET', shareUrl(), writeHeaders()],
        'share with the token of another share' => ['GET', shareUrl(), writeHeaders(seed: 'read-b')],
        'unknown share' => ['GET', shareUrl('b'), writeHeaders(seed: 'read-a')],
        'bad salt' => ['GET', profileUrl('/shares/abc'), writeHeaders(seed: 'read-a')],
        'share of a bad ID' => ['GET', '/api/v1/profiles/nope/shares/aaaaaaaaaaaaaaaaaaaaaa', writeHeaders(seed: 'read-a')],
        'unknown route' => ['GET', '/api/v1/nothing', []],
    ];
});

it('saves a profile', function (): void {
    createProfile();
    $this->travel(1)->hour();

    $this->putJson(profileUrl(), updateBody([
        'ownerEnvelope' => 'new-owner',
        'sections' => ['identity' => 'new-identity'],
        'shares' => [shareBody('b')],
    ]), writeHeaders())
        ->assertOk()
        ->assertJsonPath('revision', 2)
        ->assertJsonPath('ownerEnvelope', 'new-owner')
        ->assertJsonPath('sections', ['identity' => 'new-identity'])
        ->assertJsonPath('shares.0.salt', str_repeat('b', 22))
        ->assertJsonCount(1, 'shares')
        ->assertJsonPath('updatedAt', now()->utc()->format('Y-m-d\TH:i:s\Z'));

    expect(ProfileSection::count())->toBe(1)->and(Share::count())->toBe(1);
    $this->getJson(shareUrl('a'), writeHeaders(seed: 'read-a'))->assertNotFound();
    $this->getJson(shareUrl('b'), writeHeaders(seed: 'read-b'))->assertOk();
});

it('keeps the read token of a share that exists', function (): void {
    createProfile();
    $share = ['salt' => str_repeat('a', 22), 'envelope' => 'new-envelope'];

    $this->putJson(profileUrl(), updateBody(['shares' => [$share]]), writeHeaders())->assertOk();
    $this->putJson(profileUrl(), updateBody([
        'baseRevision' => 2,
        'shares' => [[...$share, 'readTokenHash' => tokenHash('other')]],
    ]), writeHeaders())->assertOk();

    $this->getJson(shareUrl(), writeHeaders(seed: 'read-a'))->assertOk()->assertJsonPath('envelope', 'new-envelope');
});

it('needs a token hash for a new share and changes nothing', function (): void {
    createProfile();

    $this->putJson(profileUrl(), updateBody([
        'ownerEnvelope' => 'new-owner',
        'shares' => [['salt' => str_repeat('b', 22), 'envelope' => 'abc']],
    ]), writeHeaders())
        ->assertUnprocessable()
        ->assertJsonPath('code', 'invalid')
        ->assertJsonStructure(['errors' => ['shares.0.readTokenHash']]);

    expect(Profile::sole())->revision->toBe(1)->owner_envelope->toBe('owner-blob');
    expect(Share::sole()->salt)->toBe(str_repeat('a', 22));
});

it('refuses a stale revision', function (): void {
    createProfile();
    $this->putJson(profileUrl(), updateBody(), writeHeaders())->assertOk();

    $this->putJson(profileUrl(), updateBody(['ownerEnvelope' => 'stale']), writeHeaders())
        ->assertStatus(409)
        ->assertJsonPath('code', 'revision_conflict')
        ->assertJsonPath('revision', 2);

    expect(Profile::sole()->owner_envelope)->toBe('owner-blob');
});

it('refuses a save without a base revision', function (): void {
    createProfile();

    $this->putJson(profileUrl(), updateBody(['baseRevision' => null]), writeHeaders())
        ->assertUnprocessable()
        ->assertJsonStructure(['errors' => ['baseRevision']]);
});

it('reads a share', function (): void {
    createProfile(['shares' => [shareBody('a'), shareBody('b')]]);

    $this->getJson(shareUrl('b'), writeHeaders(seed: 'read-b'))
        ->assertOk()
        ->assertHeader('Cache-Control', 'no-store, private')
        ->assertJsonPath('envelope', 'envelope-b')
        ->assertJsonPath('sections.kinks', 'kinks-blob')
        ->assertJsonMissingPath('ownerEnvelope')
        ->assertJsonMissingPath('shares');
});

it('deletes a profile with its sections and shares', function (): void {
    createProfile();

    $this->deleteJson(profileUrl(), [], writeHeaders())->assertNoContent();

    expect(Profile::count() + ProfileSection::count() + Share::count())->toBe(0);
});

it('uses the JSON error format for other errors', function (): void {
    $this->patchJson(profileUrl())->assertStatus(405)->assertJsonPath('code', 'method_not_allowed');

    $this->call('POST', '/api/v1/profiles', server: ['CONTENT_LENGTH' => 10 ** 10, 'HTTP_ACCEPT' => 'application/json'])
        ->assertStatus(413)
        ->assertJsonPath('code', 'payload_too_large');
});

it('treats salts and section names with different letter cases as different', function (): void {
    $this->postJson('/api/v1/profiles', profileBody([
        'sections' => ['kinks' => 'lower-blob', 'Kinks' => 'upper-blob'],
        'shares' => [shareBody('a'), shareBody('A')],
    ]))->assertCreated();

    $this->getJson(shareUrl('A'), ['X-Access-Token' => accessToken('read-A')])
        ->assertOk()
        ->assertJsonPath('envelope', 'envelope-A');
    $this->getJson(shareUrl('b'), ['X-Access-Token' => accessToken('read-A')])->assertNotFound();
});
