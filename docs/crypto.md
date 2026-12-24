# Cryptography

This document describes crypto version 1. The code is in `frontend/src/crypto/`.

## Goals

- The server cannot read a profile.
- A share link opens only the sections that the owner permits.
- The database does not contain a key that can open data.

## What this design does not do

- It does not protect a profile if a person gets the link. Anyone with a management link has full control.
- It does not take back data that a share recipient saw or saved before.
- It does not protect a user from a changed web application. A server that sends bad JavaScript can steal keys.
- It does not detect an old copy. A bad server can send an earlier revision that was correct at that time.
- It does not protect a link in the saved list from other code on the same origin. This includes the admin panel.
- It does not hide metadata: IP addresses, times, number of shares, and approximate sizes.
- A lost management link cannot be recovered.

## Primitives

Only WebCrypto is used: HKDF-SHA256, AES-256-GCM, SHA-256 and the secure random generator. Binary values are base64url text without padding.

## Keys

| Value          | Definition                                                         |
| -------------- | ------------------------------------------------------------------ |
| `profileId`    | UUIDv4. The browser makes it.                                      |
| `root`         | 32 random bytes. It is only in the management link.                |
| `ownerWrapKey` | `HKDF(root, salt = profileId, info = "okf/v1/owner-wrap")`         |
| `writeToken`   | `HKDF(root, salt = profileId, info = "okf/v1/owner-write")`        |
| `shareSalt`    | 16 random bytes. It also identifies the share.                     |
| `shareKey`     | `HKDF(root, salt = shareSalt, info = "okf/v1/share/" + profileId)` |
| `shareWrapKey` | `HKDF(shareKey, salt = profileId, info = "okf/v1/share-wrap")`     |
| `readToken`    | `HKDF(shareKey, salt = profileId, info = "okf/v1/share-read")`     |
| `sectionKey`   | 32 random bytes for each section and each save.                    |

All derived values have 32 bytes. The server stores `SHA-256(writeToken)` and `SHA-256(readToken)` as hexadecimal text. The hash input is the raw 32 bytes.

## Encrypted blobs

A blob is `0x01 | IV (12 bytes) | ciphertext and tag`.

The plaintext is UTF-8 JSON. Before encryption, the code adds a 4-byte big-endian length and then zero bytes. The final size is the next power of two, with a minimum of 2048 bytes. Above 65536 bytes, it is the next multiple of 65536.

The additional authenticated data is this UTF-8 text:

```
okf|1|<profileId>|<revision>|<purpose>
```

`purpose` is `section:<name>`, `owner`, or `share:<shareSalt>`. The server cannot swap blobs between profiles, sections or revisions.

## Envelopes

- Owner envelope: `{ "keys": { "<section>": "<sectionKey>" }, "shares": [{ "salt", "label", "sections", "createdAt" }] }`
- Share envelope: `{ "keys": { "<section>": "<sectionKey>" } }`, with only the permitted sections.

Both envelopes can also have `picture`, the animal picture of the profile. A share always shows it, also if it hides all sections. The server cannot read it.

## Save

Each save encrypts all sections with new section keys and makes all envelopes again. The revision increases by one. If the owner removes a share, the same save removes its envelope. The old link cannot open the new data.

The browser always sends all sections. Thus, the server cannot see which sections have answers.

## Links

The browser does not send the URL fragment to the server.

```
/private-manage#1.<profileId>.<root>
/share#1.<profileId>.<shareSalt>.<shareKey>
/compare#<share>~<share>
```

The first field is the crypto version. The old paths `/manage` and `/s` also work, because people saved those links.

A comparison link never contains a management link. If the user compares a profile that they can edit, the page uses one of its share links, or makes a new one.

## Passwords

A password is an access control on the server, not a part of the encryption. The server stores an Argon2id hash. It checks the token first and then the password. It sends no ciphertext before both are correct.

## Saved list on the device

If the user agrees, the browser keeps a list of links in `localStorage`. A shared profile in the list can also have the IDs of the kinks that the reader marked as talking points. An item has the name and the picture of the profile. The list is not sent to the server. It never contains the answers of a profile.

If the server says that a saved share link does not exist, the browser deletes its key and the talking points. The name and the picture stay until the reader removes the item. A comparison keeps the key of the other profile. An error or no connection does not change the list. The browser finds this only when the reader opens the link. It does not check the list in the background, because the server could then see which profiles one person saved.

The code is in `crypto/local.ts` and `stores/saved.ts`.

Without a password, the list is readable text. With a password, it is an encrypted blob, as described above:

- Key: `PBKDF2-SHA256(password in Unicode NFC, 16-byte random salt, 600000 iterations)`, 32 bytes.
- Additional authenticated data: `okf|local|1|saved`.
- The salt and the number of iterations are with the blob. The key stays only in the memory of the tab.

This password is different from the password of a profile. Nobody can recover it. The list never contains the password of a profile.

## Changes

Do not change version 1. Add a new version with new `info` text, and keep the code that opens version 1.
