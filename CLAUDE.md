# OurKinks.fyi

A kink profile manager and comparison tool for adults. The browser encrypts all profile data. The server must never be able to read it.

- `backend/`: Laravel JSON API (`/api/v1`) and Filament admin (`/admin`).
- `frontend/`: Vue 3 and TypeScript application. It also works offline.
- `docs/`: the specification, `crypto.md`, `profile-format.md` and `api.md`.

## Rules

- Use the `ste100` skill for UI text, documentation, comments and commit messages.
- Make small atomic commits. Never add Claude as a co-author.
- Commit directly on `main` and push to `origin`. Use a squash merge for a branch.
- Never send, store or log a root secret, share key, token, password or plaintext profile.
- Keep `domain/`, `crypto/` and `compare/` free of Vue and network code.
- If you change the profile format, add a migration and update `docs/profile-format.md`.
- If you change the cryptography, make a new crypto version and update `docs/crypto.md`.
- Never delete a kink or change its ID. Archive it.
- Do not add third-party scripts, fonts or analytics.
- Body map drawings stay plain and neutral, with no anatomical detail.

## Commands

Use Node 24 (`nvm use` in `frontend/`).

| Task | Directory | Command |
|---|---|---|
| API server | `backend` | `php artisan serve` |
| Back-end tests | `backend` | `vendor/bin/pest --parallel` |
| Back-end format | `backend` | `vendor/bin/pint` |
| Application | `frontend` | `npm run dev` |
| Unit tests | `frontend` | `npm test` |
| Lint and types | `frontend` | `npm run lint`, `npm run typecheck` |
| End-to-end tests | `frontend` | `npm run e2e` |

## Dependencies

`openspout` is an alias to 5.16.2, because the 4.x releases that Filament asks for have a security advisory. Do not use the Filament spreadsheet import or export. Remove the alias when Filament supports a safe release.

## Deployment

Laravel Forge deploys the project as one site. The web directory is `/backend/public`. See `docs/deployment.md`.
