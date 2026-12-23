<?php

use Illuminate\Support\Facades\File;

it('serves the built application for its paths', function (): void {
    $public = storage_path('framework/testing/public-'.getmypid());
    File::ensureDirectoryExists($public);
    $this->app->usePublicPath($public);

    $this->get('/manage')->assertNotFound();

    File::put("{$public}/index.html", '<!doctype html>');

    $this->get('/')->assertOk();
    $this->get('/manage')->assertOk()->assertCookieMissing(config('session.cookie'));
    $this->get('/api/nothing')->assertNotFound()->assertJsonPath('code', 'not_found');

    File::deleteDirectory($public);
});
