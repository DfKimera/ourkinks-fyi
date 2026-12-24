<?php

beforeEach(function (): void {
    $this->page = tempnam(sys_get_temp_dir(), 'spa');
    file_put_contents($this->page, '<!doctype html><title>OurKinks.fyi</title>');
    config(['ourkinks.spa_page' => $this->page]);
});

afterEach(fn () => @unlink($this->page));

it('serves the application with security headers and no cookie', function (string $path): void {
    $response = $this->get($path)->assertOk()
        ->assertHeader('Referrer-Policy', 'no-referrer')
        ->assertHeader('X-Content-Type-Options', 'nosniff');

    expect($response->headers->get('Content-Security-Policy'))
        ->toContain("default-src 'none'", "script-src 'self'")
        ->not->toContain('unsafe');
    expect($response->headers->getCookies())->toBe([]);
})->with(['/', '/private-manage', '/share', '/manage', '/s', '/compare', '/contact', '/administrator']);

it('gives 404 before the first build', function (): void {
    config(['ourkinks.spa_page' => '/does/not/exist']);

    $this->get('/')->assertNotFound();
});
