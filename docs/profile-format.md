# Profile format

This document describes schema version 3. The code is in `frontend/src/domain/`.

```json
{
  "format": "ourkinks-profile",
  "schemaVersion": 3,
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

| Section                  | Content                                                                                                           |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `identity`               | `alias`, `genders` (IDs), `customGender`, `presentations` (`{ point, name }`), `comments`                         |
| `orientation`            | `orientations` (IDs), `customOrientation`, `comments`                                                             |
| `genitals`               | `parts`: `{ "<partId>": { origin, comfort } }`, `partners`: `{ "<partId>": answer }`                              |
| `presentationPreference` | `preferred`, `accepted`, `willing`, `notAccepted` (lists of `{ from, to }`), `comments`                           |
| `dominance`              | `roles`: `{ "<roleId>": { "appliesTo": [presentation IDs] } }`, `comments`                                        |
| `position`               | The same as `dominance`                                                                                           |
| `kinks`                  | `answers`: `{ "<kinkId>": answer }`                                                                               |
| `touchMap`, `painMap`    | `segments`: `{ "<segmentId>": level }`, `strokes`, `comments`                                                     |
| `safety`                 | `checks` (IDs from `domain/health.ts`), `stiTesting` (text), `text`                                               |
| `medical`                | `checks` (IDs from `domain/health.ts`), `text`                                                                    |
| `aftercare`, `triggers`  | `text`                                                                                                            |
| `socials`                | `fetlife`, `bluesky`, `barq`, `telegram`, `signal`, `discord`, `website` (text). A comparison does not show them. |

Presentation numbers go from 0 (hyper masculine) to 100 (hyper feminine). 50 is androgynous. The editor has 15 stops: five names with three stops each. `domain/spectrum.ts` has the numbers. The optional `name` of a presentation is for people who have more than one name.

An empty `appliesTo` or `presentations` list means any partner. The editor shows this as all choices selected.

The gender or orientation ID `other` lets the user write their own words in `customGender` or `customOrientation`. Views show those words in place of "Other".

`comments` has the notes of a section. In `identity`, it is the bio.

### Body parts

The section ID is `genitals`. The part IDs are `penis`, `vagina` and `anus`. `origin` is `born` or `surgery`. `comfort` is `comfortable`, `uncomfortable` or `unsure`. A part without details is an answer. The editor asks only for the comfort of the anus.

`partners` tells if the user is comfortable with a part of a partner: `no`, `maybe` or `yes`. A comparison shows the parts that the two people must talk about. This is not a conflict.

This section is discreet. A share view does not say that it is hidden. A comparison shows it only if both users answered and shared it.

### Kink answer

| Field                                 | Values                                                                                                                 |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `label`                               | A copy of the kink name at the time of the answer                                                                      |
| `interestGiving`, `interestReceiving` | 0 to 5, or `"na"`. Giving: the user does it to, or for, another person. Receiving: another person does it to the user. |
| `experience`, `willingness`           | 0 to 5                                                                                                                 |
| `limit`                               | `"soft"` or `"hard"`                                                                                                   |
| `position`                            | `top`, `bottom`, `both`, `unsure`, `neither`, `na`                                                                     |
| `presentations`                       | `masculine`, `feminine`, `androgynous`                                                                                 |
| `variants`                            | IDs of the types that the user likes, if the kink has types                                                            |
| `notes`                               | Text                                                                                                                   |

A kink with `sides: "one"` in the catalogue has one interest. The editor writes it in the two fields. If an old answer has two numbers, the highest one counts. With `sides: "worn"`, giving means on a partner and receiving means on the user.

A kink with `hasPosition: false` in the catalogue does not ask for a position. Views and comparisons ignore an old position for it.

### Body maps

The front and the back have their own zones. The ID of a zone at the back ends with `-back` if the front has the same zone. The hair is one zone.

Levels are `avoid`, `ask`, `ok` and `please`. A stroke is `{ view, level, width, points }`. `view` is `front`, `back` or `soles`. `points` is a flat list `[x1, y1, x2, y2, ...]`. Coordinates and width are fractions of the view width and height, from 0 to 1.

## Versions

### Version 3

- A presentation is now an object with a `point`. Points and ranges moved to the nearest of the 15 stops that has the same name.
- The body zones that the front and the back share are now two zones. Each one has the old level.
- The anus has no `origin`. An anus without `comfort` is not an answer.
- A choice of all partners is now an empty list.
- The sizes of `butt-plugs` moved to the notes.
- `cum-drinking` is now a part of `swallowing-semen`. The scores and limits join in the same way as in version 2.

### Version 2

- `interest` is now `interestGiving` and `interestReceiving`. If the position was `top`, the old value goes to giving. If it was `bottom`, it goes to receiving. For all other answers, it goes to both.
- Some kinks are now one kink with types. `domain/joinedKinks.ts` has the list. The new answer has:
  - the highest scores of the old answers, but not the interest or willingness of a hard limit,
  - the types that had an interest or a willingness of 1 or more and no limit,
  - the old notes, each with the old name.
- A limit does not get lost. If all old answers were limits, the new answer is a limit too, and a hard limit wins. If only some were limits, the new answer is a soft limit and the notes tell which types had the limit.

## Picture

Each profile has an animal picture. The optional field `picture`, next to `sections`, has 10 hexadecimal characters: the animal, coat, extra, backdrop and accent. The user can select a different picture in the editor. If there is no picture, `domain/avatar.ts` makes one from the profile ID, never from a key.

An encrypted profile has the picture in its envelopes, so all links show the same animal. Two profiles can have the same picture. Do not use it as proof of who made a profile. Do not change the order of the lists in that file.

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
