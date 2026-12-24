import { fromBase64Url } from './primitives'

export const CRYPTO_VERSION = 1

/**
 * The path of each type of link. The paths tell the user which link is private. `router.ts` also
 * accepts the old paths `/manage` and `/s`. They are in saved links, so do not remove them.
 */
export const LINK_PATHS = {
  owner: '/private-manage',
  share: '/share',
  comparison: '/compare',
} as const

export interface OwnerLink {
  kind: 'owner'
  profileId: string
  root: string
}
export interface ShareLink {
  kind: 'share'
  profileId: string
  salt: string
  shareKey: string
}

export class LinkError extends Error {}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

function isKey(text: string | undefined, bytes: number): text is string {
  try {
    return text !== undefined && fromBase64Url(text).length === bytes
  } catch {
    return false
  }
}

export const formatOwner = (link: Omit<OwnerLink, 'kind'>) =>
  [CRYPTO_VERSION, link.profileId, link.root].join('.')

export const formatShare = (link: Omit<ShareLink, 'kind'>) =>
  [CRYPTO_VERSION, link.profileId, link.salt, link.shareKey].join('.')

/** Reads a fragment or a full URL. */
export function parseLink(input: string): OwnerLink | ShareLink {
  const text = input.trim()
  const parts = text.slice(text.indexOf('#') + 1).split('.')
  const [version, profileId, third, fourth] = parts
  if (!/^\d+$/.test(version ?? '')) throw new LinkError('This is not an OurKinks link.')
  if (Number(version) !== CRYPTO_VERSION) {
    throw new LinkError('A newer version made this link. Reload the page and try again.')
  }
  if (!profileId || !UUID.test(profileId)) throw new LinkError('The link is not complete.')
  if (parts.length === 3 && isKey(third, 32)) return { kind: 'owner', profileId, root: third }
  if (parts.length === 4 && isKey(third, 16) && isKey(fourth, 32)) {
    return { kind: 'share', profileId, salt: third, shareKey: fourth }
  }
  throw new LinkError('The link is not complete.')
}

export function parseShare(input: string): ShareLink {
  const link = parseLink(input)
  if (link.kind === 'owner') {
    throw new LinkError('This is a management link. Do not share it. Use a share link here.')
  }
  return link
}

export const formatComparison = (a: ShareLink, b: ShareLink) =>
  `${formatShare(a)}~${formatShare(b)}`

export function parseComparison(input: string): [ShareLink, ShareLink] {
  const [a, b, ...rest] = input.slice(input.indexOf('#') + 1).split('~')
  if (!a || !b || rest.length > 0) throw new LinkError('The comparison link is not complete.')
  return [parseShare(a), parseShare(b)]
}
