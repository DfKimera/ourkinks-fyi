# OurKinks.fyi

[![License: CC0 1.0](https://licensebuttons.net/l/zero/1.0/80x15.png)](https://creativecommons.org/publicdomain/zero/1.0/)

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
- [AI usage disclaimer](AI-DISCLAIMER.md)

## Contact

[Open an issue](https://github.com/DfKimera/ourkinks-fyi/issues) for a question, an idea or a problem. Issues are public. Do not put a link, an answer or a security problem in an issue. For a security problem, [send a private report](https://github.com/DfKimera/ourkinks-fyi/security/advisories/new).

## License

[![CC0 1.0 Public domain](https://licensebuttons.net/p/zero/1.0/88x31.png)](https://creativecommons.org/publicdomain/zero/1.0/)

This work is in the public domain. To the extent possible under law, the author has waived all copyright and related rights to OurKinks.fyi with [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). You can copy, change and use it for all purposes, without permission. You do not need to give credit. The full text is in [LICENSE](LICENSE).

CC0 does not apply to the work of other people in this repository:

- **Photos** in `frontend/public/kinks/`. Each photo has its own license, such as CC BY-SA. `backend/database/data/catalogue.json` has the credit, the license and the source of each photo. If you use a photo, obey its license.
- **Dependencies**, such as the PHP and npm packages and the fonts. They keep their own licenses.
