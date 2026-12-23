# OurKinks.fyi

A tool for adults to write down their kinks, limits and preferences, share them with a private link, and compare two profiles.

The browser encrypts each profile. The server stores only encrypted data and never gets the keys.

## Start

You need PHP 8.5, Composer and Node 24.

```
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

In a second terminal:

```
cd frontend
npm install
npm run dev
```

Open the address that Vite shows. To use the admin panel, run `php artisan make:filament-user` and open `http://localhost:8000/admin`.

## Documents

- [Specification](docs/initial-spec.md)
- [Cryptography](docs/crypto.md)
- [Profile format](docs/profile-format.md)
- [API](docs/api.md)
- [Deployment](docs/deployment.md)
