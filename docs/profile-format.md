# Profile format

This document describes schema version 1. The code is in `frontend/src/domain/`.

```json
{
  "format": "ourkinks-profile",
  "schemaVersion": 1,
  "sections": { "identity": { "alias": "Fox" } }
}
```

## Rules

- A missing value means "not answered". It is not the same as `0` or `"na"`.
- A missing section means that the user did not answer it. In a share, it can also mean that it is hidden. The share view knows the difference from the envelope.
- Readers keep fields that they do not know.
- Option and kink IDs come from the catalogue. Readers keep IDs that they do not know.
- If you only add an optional field or section, do not increase the version. For all other changes, increase it and add a migration.
- A profile with a newer version is read-only.

## Sections

| Section | Content |
|---|---|
| `identity` | `alias`, `genders` (IDs), `presentations` (numbers), `comments` |
| `orientation` | `orientations` (IDs), `comments` |
| `genitals` | `parts`: `{ "<partId>": { origin, comfort } }` |
| `presentationPreference` | `preferred`, `accepted`, `willing`, `notAccepted` (lists of `{ from, to }`), `comments` |
| `dominance` | `roles`: `{ "<roleId>": { "appliesTo": [presentation IDs] } }`, `comments` |
| `position` | The same as `dominance` |
| `kinks` | `answers`: `{ "<kinkId>": answer }` |
| `touchMap`, `painMap` | `segments`: `{ "<segmentId>": level }`, `strokes`, `comments` |
| `safety` | `checks` (IDs from `domain/health.ts`), `stiTesting` (text), `text` |
| `medical` | `checks` (IDs from `domain/health.ts`), `text` |
| `aftercare`, `triggers` | `text` |
| `socials` | `fetlife`, `bluesky`, `barq`, `telegram`, `signal`, `discord`, `website` (text). A comparison does not show them. |

Presentation numbers go from 0 (hyper masculine) to 100 (hyper feminine). 50 is androgynous. An empty `appliesTo` list means all presentations.

### Genitals

The part IDs are `penis`, `vagina` and `anus`. `origin` is `born` or `surgery`. `comfort` is `comfortable`, `uncomfortable` or `unsure`. A part without details is an answer.

This section is discreet. A share view does not say that it is hidden. A comparison shows it only if both users answered and shared it.

### Kink answer

| Field | Values |
|---|---|
| `label` | A copy of the kink name at the time of the answer |
| `interest`, `experience`, `willingness` | 0 to 5. `interest` can also be `"na"`. |
| `limit` | `"soft"` or `"hard"` |
| `position` | `top`, `bottom`, `both`, `unsure`, `neither`, `na` |
| `presentations` | `masculine`, `feminine`, `androgynous` |
| `notes` | Text |

### Body maps

Levels are `avoid`, `ask`, `ok` and `please`. A stroke is `{ view, level, width, points }`. `view` is `front`, `back` or `soles`. `points` is a flat list `[x1, y1, x2, y2, ...]`. Coordinates and width are fractions of the view width and height, from 0 to 1.

## Files

- **Readable file:** the JSON above. Anyone with the file can read it.
- **Encrypted file:** `format` is `ourkinks-encrypted`. It contains the encrypted sections and envelopes. A management link or a share link opens it.

```json
{
  "format": "ourkinks-encrypted",
  "fileVersion": 1,
  "id": "<profileId>",
  "cryptoVersion": 1,
  "revision": 3,
  "ownerEnvelope": "<blob>",
  "shares": [{ "salt": "<shareSalt>", "envelope": "<blob>" }],
  "sections": { "identity": "<blob>" }
}
```
