# Deployment with Laravel Forge

One Forge site serves the application, the API and the admin panel. They must have the same origin.

## Server

- PHP 8.5 with `intl`, `sodium` and `pdo_mysql`
- MySQL 8
- Node 24. If the site user has NVM, run `nvm install 24` as that user. The build script then selects the version from `frontend/.nvmrc`. Without NVM, `node` must be version 22.12 or later.
- A minimum of 2 GB of memory for the front-end build

## Site

1. Make a site from the repository `DfKimera/ourkinks-fyi`, branch `main`.
2. Set the web directory to `/backend/public`.
3. Turn off the automatic Composer install, because `composer.json` is in `backend/`.
4. If you want zero-downtime deployments, select them now. You cannot add them later.
5. Get an SSL certificate. WebCrypto and the service worker only work with HTTPS.

## Environment

Start from `backend/.env.example` and set these values:

```
APP_ENV=production
APP_DEBUG=false
APP_URL=https://ourkinks.fyi
APP_KEY=                      # php artisan key:generate --show
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=
DB_USERNAME=
DB_PASSWORD=
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
LOG_LEVEL=warning
```

## Deploy script

`scripts/forge-deploy.sh` does all steps in the current checkout.

With zero-downtime deployments:

```
$CREATE_RELEASE()

cd $FORGE_RELEASE_DIRECTORY
bash scripts/forge-deploy.sh

$ACTIVATE_RELEASE()
$RESTART_QUEUES()
```

Do not call `scripts/build.sh` directly in Forge. It only builds the front-end. It does not install the Composer packages or migrate the database.

Without zero-downtime deployments:

```
cd $FORGE_SITE_PATH
git pull origin $FORGE_SITE_BRANCH
bash scripts/forge-deploy.sh
( flock -w 10 9 || exit 1; sudo -S service $FORGE_PHP_FPM reload ) 9>/tmp/fpmlock
```

Laravel reads `backend/.env`. The script looks for `.env` in the checkout and, with zero-downtime deployments, in the site directory. It then links the file to `backend/.env`. If it finds no file, it shows the paths that it looked at.

With zero-downtime deployments, the script links `backend/storage` to the `storage` directory of the site. All releases then use the same logs and files. Do not add a shared path for `backend/storage` in Forge. The script also links `backend/public/storage` to `storage/app/public`. Files in that directory are public.

The script caches the environment. If you change `.env`, deploy again.

## First deployment

1. Deploy the site. The script also adds the first catalogue.
2. In `backend/`, run `php artisan make:filament-user` to make an administrator. Use a long random password.
3. Open `/admin` and log in.

## Contact for security

`frontend/public/.well-known/security.txt` has a date in `Expires`. Before that date, check the text and set a new date, not more than one year later.

## Statistics

The dashboard at `/admin` shows the number of profiles and share links, and a graph of the totals for each day. The API records the totals in `daily_totals` after each change to a profile. You do not need the Laravel scheduler. The table contains only a date (UTC) and two counts.

## Web server

- Set the maximum upload size to 16 MB in Forge (PHP `post_max_size` and nginx `client_max_body_size`). With a lower limit, very large profiles do not save.
- Keep the default rule that sends unknown paths to `index.php`. Laravel sends the application page with its security headers.
- The keys are in the URL fragment, so access logs do not contain them. They do contain IP addresses and profile IDs. Keep them for a short time, or turn them off.
- If you put a proxy such as Cloudflare in front, set the trusted proxies in `bootstrap/app.php`. If you do not, all users share one rate limit. Turn off all features that change or add JavaScript.

## Backups

Backups contain only encrypted profiles, but they also contain deleted profiles. Set a short retention time.
