import { CRYPTO_VERSION, type OwnerLink, type ShareLink } from './links'
import {
  fromBase64Url,
  hkdf,
  open,
  randomBytes,
  seal,
  sha256Hex,
  toBase64Url,
  utf8,
  type Bytes,
} from './primitives'

export type SectionData = Record<string, unknown>

export interface ShareSettings {
  salt: string
  label: string
  sections: string[]
  createdAt: string
}

export interface SealedShare {
  salt: string
  readTokenHash: string
  envelope: string
}

export interface SealedVault {
  cryptoVersion: number
  ownerEnvelope: string
  sections: Record<string, string>
  shares: SealedShare[]
}

/** The encrypted data that the server or an encrypted file gives. */
export interface EncryptedProfile {
  id: string
  cryptoVersion: number
  revision: number
  sections: Record<string, string>
}

export class CannotOpenError extends Error {
  constructor() {
    super('The key does not open this profile, or the data is damaged.')
  }
}

const aad = (profileId: string, revision: number, purpose: string) =>
  `okf|${CRYPTO_VERSION}|${profileId}|${revision}|${purpose}`

const ownerKey = (link: OwnerLink, use: 'wrap' | 'write') =>
  hkdf(fromBase64Url(link.root), utf8(link.profileId), `okf/v1/owner-${use}`)

const shareUseKey = (link: ShareLink, use: 'wrap' | 'read') =>
  hkdf(fromBase64Url(link.shareKey), utf8(link.profileId), `okf/v1/share-${use}`)

export const newOwnerLink = (): OwnerLink => ({
  kind: 'owner',
  profileId: crypto.randomUUID(),
  root: toBase64Url(randomBytes(32)),
})

export const newShareSalt = () => toBase64Url(randomBytes(16))

export const newShare = (label: string, sections: string[]): ShareSettings => ({
  salt: newShareSalt(),
  label,
  sections,
  createdAt: new Date().toISOString(),
})

export async function shareLinkFor(owner: OwnerLink, salt: string): Promise<ShareLink> {
  const key = await hkdf(
    fromBase64Url(owner.root),
    fromBase64Url(salt),
    `okf/v1/share/${owner.profileId}`,
  )
  return { kind: 'share', profileId: owner.profileId, salt, shareKey: toBase64Url(key) }
}

const tokenBytes = (link: OwnerLink | ShareLink) =>
  link.kind === 'owner' ? ownerKey(link, 'write') : shareUseKey(link, 'read')

export const accessToken = async (link: OwnerLink | ShareLink) =>
  toBase64Url(await tokenBytes(link))
export const accessTokenHash = async (link: OwnerLink | ShareLink) =>
  sha256Hex(await tokenBytes(link))

/** Encrypts all sections with new keys and makes all envelopes. */
export async function sealVault(
  owner: OwnerLink,
  revision: number,
  sections: SectionData,
  shares: ShareSettings[],
  /** The animal picture. Each envelope has it, because a share can hide any section. */
  picture?: string,
): Promise<SealedVault> {
  const id = owner.profileId
  const keys: Record<string, string> = {}
  const sealed: Record<string, string> = {}
  await Promise.all(
    Object.entries(sections).map(async ([name, data]) => {
      const key = randomBytes(32)
      keys[name] = toBase64Url(key)
      sealed[name] = await seal(key, data ?? null, aad(id, revision, `section:${name}`))
    }),
  )
  const sealedShares = await Promise.all(
    shares.map(async ({ salt, sections: permitted }) => {
      const link = await shareLinkFor(owner, salt)
      const shareKeys = Object.fromEntries(
        Object.entries(keys).filter(([name]) => permitted.includes(name)),
      )
      return {
        salt,
        readTokenHash: await accessTokenHash(link),
        envelope: await seal(
          await shareUseKey(link, 'wrap'),
          { keys: shareKeys, picture },
          aad(id, revision, `share:${salt}`),
        ),
      }
    }),
  )
  return {
    cryptoVersion: CRYPTO_VERSION,
    ownerEnvelope: await seal(
      await ownerKey(owner, 'wrap'),
      { keys, shares, picture },
      aad(id, revision, 'owner'),
    ),
    sections: sealed,
    shares: sealedShares,
  }
}

async function openEnvelope(key: Bytes, envelope: string, data: string): Promise<unknown> {
  try {
    return await open(key, envelope, data)
  } catch {
    throw new CannotOpenError()
  }
}

async function openSections(encrypted: EncryptedProfile, keys: Record<string, string>) {
  const sections: SectionData = {}
  await Promise.all(
    Object.entries(keys).map(async ([name, key]) => {
      const blob = encrypted.sections[name]
      if (blob === undefined) throw new CannotOpenError()
      sections[name] = await openEnvelope(
        fromBase64Url(key),
        blob,
        aad(encrypted.id, encrypted.revision, `section:${name}`),
      )
    }),
  )
  return sections
}

function checkSource(encrypted: EncryptedProfile, link: OwnerLink | ShareLink) {
  if (encrypted.id !== link.profileId || encrypted.cryptoVersion !== CRYPTO_VERSION) {
    throw new CannotOpenError()
  }
}

export async function openAsOwner(link: OwnerLink, encrypted: EncryptedProfile, envelope: string) {
  checkSource(encrypted, link)
  const { keys, shares, picture } = (await openEnvelope(
    await ownerKey(link, 'wrap'),
    envelope,
    aad(encrypted.id, encrypted.revision, 'owner'),
  )) as { keys: Record<string, string>; shares: ShareSettings[]; picture?: string }
  return { sections: await openSections(encrypted, keys), shares, picture }
}

/** Opens the permitted sections. `hidden` has the names of the other sections. */
export async function openAsShare(link: ShareLink, encrypted: EncryptedProfile, envelope: string) {
  checkSource(encrypted, link)
  const { keys, picture } = (await openEnvelope(
    await shareUseKey(link, 'wrap'),
    envelope,
    aad(encrypted.id, encrypted.revision, `share:${link.salt}`),
  )) as { keys: Record<string, string>; picture?: string }
  const hidden = Object.keys(encrypted.sections).filter((name) => !(name in keys))
  return { sections: await openSections(encrypted, keys), hidden, picture }
}
