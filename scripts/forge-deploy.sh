#!/usr/bin/env bash
# Installs, builds and migrates the application in this checkout. See docs/deployment.md.
set -euo pipefail
cd "$(dirname "$0")/.."

PHP="${FORGE_PHP:-php}"
COMPOSER="${FORGE_COMPOSER:-composer}"

# Laravel reads backend/.env. Forge can put the file in a different directory.
env_files=(backend/.env .env)
case "$PWD" in
  */releases/*)
    # With zero-downtime deployments, the shared files are in the site directory.
    site_root="${PWD%/releases/*}"
    env_files+=("$site_root/backend/.env" "$site_root/.env")
    ;;
esac

env_file=""
for file in "${env_files[@]}"; do
  if [ -f "$file" ]; then
    env_file="$(readlink -f "$file")"
    break
  fi
done

if [ -z "$env_file" ]; then
  echo "There is no .env file. Set the environment in Forge first. The script looked here:" >&2
  for file in "${env_files[@]}"; do
    if [ -L "$file" ]; then
      echo "  $file (a link to $(readlink "$file"), which does not exist)" >&2
    else
      echo "  $file (not found)" >&2
    fi
  done
  exit 1
fi
if [ ! -f backend/.env ]; then
  ln -sfn "$env_file" backend/.env
fi
echo "Environment file: $env_file"

# A new shared storage directory is empty, but Laravel needs these directories.
mkdir -p backend/storage/logs backend/storage/framework/{cache/data,sessions,views}

# FORGE_COMPOSER can contain a command with arguments.
(cd backend && $COMPOSER install --no-dev --no-interaction --prefer-dist --optimize-autoloader)

./scripts/build.sh

cd backend
$PHP artisan migrate --force
$PHP artisan db:seed --force
$PHP artisan optimize
$PHP artisan filament:optimize
