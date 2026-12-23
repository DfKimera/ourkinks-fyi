#!/usr/bin/env bash
# Starts the built application with its own empty database, for the end-to-end tests.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -n "${SKIP_BUILD:-}" ] || ./scripts/build.sh

cd backend
export DB_CONNECTION=sqlite DB_DATABASE="$PWD/database/e2e.sqlite"
export APP_ENV=local APP_DEBUG=false CACHE_STORE=file LOG_CHANNEL=stderr
export RATE_LIMIT_REQUESTS_PER_MINUTE=5000 RATE_LIMIT_CREATIONS_PER_HOUR=5000
export PHP_CLI_SERVER_WORKERS=4
rm -f "$DB_DATABASE" && touch "$DB_DATABASE"
php artisan migrate --seed --force --quiet
php artisan make:filament-user --name=Admin --email=admin@example.test --password=e2e-password --quiet
# `artisan serve` does not stop its workers when a test runner kills it.
cd public
exec php -S "localhost:${E2E_PORT:-8123}" \
  ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php \
  > ../storage/logs/e2e-server.log 2>&1
