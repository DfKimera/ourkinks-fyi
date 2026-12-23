#!/usr/bin/env bash
# Installs, builds and migrates the application in this checkout. See docs/deployment.md.
set -euo pipefail
cd "$(dirname "$0")/.."

PHP="${FORGE_PHP:-php}"
COMPOSER="${FORGE_COMPOSER:-composer}"

# Forge writes .env in the root of the checkout, but Laravel is in backend/.
if [ -e .env ] && [ ! -f backend/.env ]; then
  ln -sfn ../.env backend/.env
fi
if [ ! -f backend/.env ]; then
  echo "There is no .env file. Set the environment in Forge first." >&2
  exit 1
fi

# FORGE_COMPOSER can contain a command with arguments.
(cd backend && $COMPOSER install --no-dev --no-interaction --prefer-dist --optimize-autoloader)

./scripts/build.sh

cd backend
$PHP artisan migrate --force
$PHP artisan db:seed --force
$PHP artisan optimize
$PHP artisan filament:optimize
