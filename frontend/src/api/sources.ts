import type { ProfileView } from '@/compare'
import { parseLink, type OwnerLink, type ShareLink } from '@/crypto/links'
import {
  CannotOpenError,
  newShare,
  openAsOwner,
  openAsShare,
  sealVault,
  type ShareSettings,
} from '@/crypto/vault'
import { defaultPicture } from '@/domain/avatar'
import { fromStoredSections, toStoredSections } from '@/domain/convert'
import { encryptedFileSchema } from '@/domain/files'
import { loadProfile } from '@/domain/migrations'
import { SCHEMA_VERSION } from '@/domain/profile'
import { api } from './client'

/** A profile that the user can edit, with its share links. */
export interface OwnedProfile {
  link: OwnerLink
  password: string | null
  shares: ShareSettings[]
  protectedShares: string[]
  /** A newer application made this profile. */
  readOnly: boolean
}

interface Opened {
  sections: Record<string, unknown>
  hidden?: string[]
  picture?: string
}
const toView = (id: string, { sections, hidden = [], picture }: Opened): ProfileView => ({
  id,
  profile: fromStoredSections(sections, picture ?? defaultPicture(id)).profile,
  hidden,
})

/** Loads a shared profile from the server and opens it. */
export async function loadShare(link: ShareLink, password: string | null): Promise<ProfileView> {
  const response = await api.readShare(link, password)
  return toView(link.profileId, await openAsShare(link, response, response.envelope))
}

/** Loads a profile that the user can edit. The view has all sections. */
export async function loadOwned(link: OwnerLink, password: string | null) {
  const response = await api.read(link, password)
  const opened = await openAsOwner(link, response, response.ownerEnvelope)
  const view = toView(link.profileId, opened)
  const owner: OwnedProfile = {
    link,
    password,
    shares: opened.shares,
    protectedShares: response.shares.filter((s) => s.hasPassword).map((s) => s.salt),
    readOnly: view.profile.schemaVersion > SCHEMA_VERSION,
  }
  return { view, owner }
}

/** Adds a share link to the latest version of a profile. It does not change the answers. */
export async function addShare(owner: OwnedProfile, label: string, sections: string[]) {
  const { link, password } = owner
  const response = await api.read(link, password)
  const opened = await openAsOwner(link, response, response.ownerEnvelope)
  const { profile, readOnly } = fromStoredSections(opened.sections, opened.picture)
  if (readOnly) throw new Error('A newer version made this profile. Reload the page.')
  const share = newShare(label, sections)
  const shares = [...opened.shares, share]
  const vault = await sealVault(
    link,
    response.revision + 1,
    toStoredSections(profile),
    shares,
    profile.picture,
  )
  const updated = await api.update(link, password, response.revision, vault)
  owner.shares = shares
  return { share, updated }
}

/** Opens an encrypted file with a management link or a share link. No network is necessary. */
export async function openEncryptedFile(json: unknown, linkText: string): Promise<ProfileView> {
  const file = encryptedFileSchema.parse(json)
  const link = parseLink(linkText)
  if (link.kind === 'owner') {
    return toView(link.profileId, await openAsOwner(link, file, file.ownerEnvelope))
  }
  const share = file.shares.find(({ salt }) => salt === link.salt)
  if (!share) throw new CannotOpenError()
  return toView(link.profileId, await openAsShare(link, file, share.envelope))
}

export const openReadableFile = (json: unknown): ProfileView => ({
  profile: loadProfile(json).profile,
  hidden: [],
})

export function download(name: string, content: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }),
  )
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
