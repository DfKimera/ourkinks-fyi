<?php

it('limits all requests from one address', function (): void {
    config(['ourkinks.rate_limits.requests_per_minute' => 2]);

    $this->getJson(profileUrl())->assertNotFound();
    $this->getJson(profileUrl())->assertNotFound();
    $this->getJson(profileUrl())
        ->assertTooManyRequests()
        ->assertJsonPath('code', 'rate_limited')
        ->assertHeader('Retry-After')
        ->assertHeader('Cache-Control', 'no-store, private');
});

it('limits the creation of profiles more strictly', function (): void {
    config(['ourkinks.rate_limits.creations_per_hour' => 1]);

    $this->postJson('/api/v1/profiles', profileBody())->assertCreated();
    $this->postJson('/api/v1/profiles', profileBody())->assertTooManyRequests()->assertHeader('Retry-After');
    $this->getJson(profileUrl(), writeHeaders())->assertOk();
});
