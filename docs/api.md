# API

The base path is `/api/v1`. All bodies are JSON with camelCase names.

## Headers

| Header | Content |
|---|---|
| `X-Access-Token` | `writeToken` or `readToken`, base64url (43 characters) |
| `X-Access-Password` | The password as base64url of its UTF-8 bytes, if there is one |

## Errors

Errors have the form `{ "code": "...", "message": "..." }`.

| Status | Code | Reason |
|---|---|---|
| 400 | `bad_request` | The request is not correct for a different reason. |
| 401 | `password_required` | The token is correct, but there is no password in the request. |
| 401 | `password_invalid` | The password is wrong. |
| 404 | `not_found` | The ID, the share or the token is wrong. The response does not say which. |
| 405 | `method_not_allowed` | The path does not support this method. |
| 409 | `revision_conflict` | `baseRevision` is not the current revision. The body also has `revision`. |
| 409 | `profile_exists` | The profile ID is in use. |
| 413 | `payload_too_large` | The body is too large. |
| 422 | `invalid` | The body is not valid. The body also has `errors`. |
| 429 | `rate_limited` | There are too many requests. See `Retry-After`. |
| 500 | `server_error` | The server had an error. |
| 503 | `unavailable` | The server is in maintenance. |

## `GET /catalogue`

Returns the published catalogue. It supports `ETag` and `If-None-Match`.

```json
{
  "version": 1,
  "publishedAt": "2026-12-23T00:00:00Z",
  "categories": [
    { "id": "sex", "label": "Sex", "description": null,
      "kinks": [{
        "id": "gags", "label": "Gags", "description": null, "aliases": ["Ball gag"], "archived": false,
        "group": "Head, mouth and senses", "explanation": "Something in or over the mouth...",
        "hasPosition": true, "sides": "both", "common": true, "variants": [{ "id": "ball", "label": "Ball" }],
        "image": { "src": "/kinks/gags.webp", "alt": "...", "credit": "...", "license": "CC BY-SA 4.0", "source": "https://..." }
      }] }
  ],
  "parameters": { "...": "see catalogue data" }
}
```

- `sides` tells which numbers the interest has: `both` (giving and receiving), `worn` (on the user and on a partner) or `one` (no sides).
- `common` tells that the kink is in the short list.
- `description` is a short text below the name. `explanation` is the text of the information button. It tells what the kink is. It does not judge the risk or give safety advice. The exceptions are the kinks in “Breath play”, which say that they can be fatal.
- `group` puts kinks together in a category. `variants` are the types that the user can select.
- `image` can be `null`. The file is in `frontend/public/kinks/`. The application does not load images from other sites. Always show the credit and the license.
- Photos must be real, free to use (CC0, CC BY, CC BY-SA or public domain) and have a known source. Show equipment or persons with clothes. Do not show nudity, sexual acts or a face that a person can recognize.

`backend/database/data/catalogue.json` and `frontend/src/domain/catalogue.snapshot.json` are the same. The seeder fills a new site from the first file. It does not change an existing site. For a large change, add a migration that calls `CatalogueSeeder::overwrite()`. It also replaces changes from the admin for the kinks in the file.

## `POST /profiles`

```json
{
  "id": "<UUIDv4>",
  "cryptoVersion": 1,
  "writeTokenHash": "<64 hex characters>",
  "ownerEnvelope": "<blob>",
  "sections": { "identity": "<blob>" },
  "shares": [{ "salt": "<22 characters>", "readTokenHash": "<64 hex characters>", "envelope": "<blob>" }]
}
```

The ID must be in lowercase, because it is part of the key derivation. Returns 201 and the owner response. The revision is 1.

## `GET /profiles/{id}`

Needs the write token. The owner response is:

```json
{
  "id": "<UUIDv4>",
  "cryptoVersion": 1,
  "revision": 1,
  "hasPassword": false,
  "updatedAt": "2026-12-23T00:00:00Z",
  "ownerEnvelope": "<blob>",
  "sections": { "identity": "<blob>" },
  "shares": [{ "salt": "<22 characters>", "hasPassword": false, "envelope": "<blob>" }]
}
```

## `PUT /profiles/{id}`

Needs the write token. The body is the same as for `POST`, without `id` and `writeTokenHash`, and with `baseRevision`.

- The server replaces all sections and envelopes in one transaction. The new revision is `baseRevision + 1`.
- `shares` is the full list. The server deletes a share that is not in the list, and makes a share that is new.
- A new share needs `readTokenHash`. For a share that exists, the server ignores it. The share password does not change.

Returns 200 and the owner response.

## `DELETE /profiles/{id}`

Needs the write token. Deletes the profile, its sections and its shares. Returns 204.

## `PUT /profiles/{id}/password` and `PUT /profiles/{id}/shares/{salt}/password`

Need the write token and the current management password. The body is `{ "password": "..." }`, or `null` to remove the password. A password has 8 to 200 characters. Returns 204.

## `GET /profiles/{id}/shares/{salt}`

Needs the read token of the share. Returns `id`, `cryptoVersion`, `revision`, `updatedAt`, `envelope` and `sections`.

## Limits

- A blob can have a maximum of 1,400,000 characters. A request can have a maximum of 32 sections and 50 shares.
- The PHP and web server limits also apply. See `deployment.md`.
- The server limits requests by IP address, and wrong passwords by profile or share.
