<?php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

pest()->extend(TestCase::class)->use(RefreshDatabase::class)->in('Feature');

function accessToken(string $seed = 'write'): string
{
    return rtrim(strtr(base64_encode(hash('sha256', $seed, true)), '+/', '-_'), '=');
}

function tokenHash(string $seed = 'write'): string
{
    return hash('sha256', hash('sha256', $seed, true));
}

function passwordHeader(string $password): string
{
    return rtrim(strtr(base64_encode($password), '+/', '-_'), '=');
}

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function profileBody(array $overrides = []): array
{
    return [
        'id' => '3f0c7b52-9a1e-4d3b-8c6f-1a2b3c4d5e6f',
        'cryptoVersion' => 1,
        'writeTokenHash' => tokenHash(),
        'ownerEnvelope' => 'owner-blob',
        'sections' => ['identity' => 'identity-blob', 'kinks' => 'kinks-blob'],
        'shares' => [shareBody('a')],
        ...$overrides,
    ];
}

/**
 * @return array<string, string>
 */
function shareBody(string $letter): array
{
    return [
        'salt' => str_repeat($letter, 22),
        'readTokenHash' => tokenHash("read-{$letter}"),
        'envelope' => "envelope-{$letter}",
    ];
}

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function updateBody(array $overrides = []): array
{
    $body = profileBody(['baseRevision' => 1, ...$overrides]);
    unset($body['id'], $body['writeTokenHash']);

    return $body;
}

/**
 * @return array<string, string>
 */
function writeHeaders(?string $password = null, string $seed = 'write'): array
{
    return array_filter([
        'X-Access-Token' => accessToken($seed),
        'X-Access-Password' => $password === null ? null : passwordHeader($password),
    ]);
}

function profileUrl(string $path = ''): string
{
    return '/api/v1/profiles/3f0c7b52-9a1e-4d3b-8c6f-1a2b3c4d5e6f'.$path;
}

function shareUrl(string $letter = 'a', string $path = ''): string
{
    return profileUrl('/shares/'.str_repeat($letter, 22).$path);
}
