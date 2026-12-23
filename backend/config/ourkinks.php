<?php

return [
    // The build script puts the page of the front-end application here.
    'spa_page' => resource_path('spa/index.html'),

    // The limits of docs/api.md.
    'limits' => [
        'blob_length' => 1_400_000,
        'sections' => 32,
        'shares' => 50,
    ],

    'rate_limits' => [
        // All API requests from one IP address.
        'requests_per_minute' => (int) env('RATE_LIMIT_REQUESTS_PER_MINUTE', 120),

        // New profiles from one IP address.
        'creations_per_hour' => (int) env('RATE_LIMIT_CREATIONS_PER_HOUR', 20),

        // Wrong passwords for one profile or share from one IP address.
        'password_ip' => ['attempts' => 5, 'decay_seconds' => 900],

        // Wrong passwords for one profile or share from all addresses.
        'password_target' => ['attempts' => 30, 'decay_seconds' => 3600],
    ],

];
