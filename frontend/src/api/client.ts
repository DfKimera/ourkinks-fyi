import type { Catalogue } from '@/domain/catalogue'
import type { OwnerLink, ShareLink } from '@/crypto/links'
import { toBase64Url, utf8 } from '@/crypto/primitives'
import { accessToken, type EncryptedProfile, type SealedVault } from '@/crypto/vault'

export interface OwnerResponse extends EncryptedProfile {
  hasPassword: boolean
  updatedAt: string
  ownerEnvelope: string
  shares: { salt: string; hasPassword: boolean; envelope: string }[]
}
export interface ShareResponse extends EncryptedProfile {
  updatedAt: string
  envelope: string
}

const MESSAGES: Record<string, string> = {
  password_required: 'This link has a password.',
  password_invalid: 'The password is wrong.',
  not_found: 'This link no longer works. The owner may have removed it or deleted the profile.',
  revision_conflict: 'This profile was changed in another tab or device.',
  invalid: 'The server did not accept the data.',
  rate_limited: 'There were too many requests. Wait a minute and try again.',
  offline: 'The server did not answer. Check your connection and try again.',
}

export class ApiError extends Error {
  readonly code: string
  constructor(code: string) {
    super(MESSAGES[code] ?? 'The server had a problem. Try again later.')
    this.code = code
  }
}

export const needsPassword = (error: unknown): error is ApiError =>
  error instanceof ApiError && ['password_required', 'password_invalid'].includes(error.code)

/** The link does not exist. This is false if the server has a problem or there is no connection. */
export const isNotFound = (error: unknown) =>
  error instanceof ApiError && error.code === 'not_found'

interface Options {
  method?: string
  link?: OwnerLink | ShareLink
  password?: string | null
  body?: unknown
}

async function request<T>(path: string, options: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.link) headers['X-Access-Token'] = await accessToken(options.link)
  if (options.password) headers['X-Access-Password'] = toBase64Url(utf8(options.password))
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
  } catch {
    throw new ApiError('offline')
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new ApiError(error.code ?? 'server_error')
  }
  return response.status === 204 ? (undefined as T) : response.json()
}

export const api = {
  catalogue: () => request<Catalogue>('/catalogue'),
  create: (link: OwnerLink, writeTokenHash: string, vault: SealedVault) =>
    request<OwnerResponse>('/profiles', {
      method: 'POST',
      body: { id: link.profileId, writeTokenHash, ...vault },
    }),
  read: (link: OwnerLink, password: string | null) =>
    request<OwnerResponse>(`/profiles/${link.profileId}`, { link, password }),
  update: (link: OwnerLink, password: string | null, baseRevision: number, vault: SealedVault) =>
    request<OwnerResponse>(`/profiles/${link.profileId}`, {
      method: 'PUT',
      link,
      password,
      body: { baseRevision, ...vault },
    }),
  remove: (link: OwnerLink, password: string | null) =>
    request<void>(`/profiles/${link.profileId}`, { method: 'DELETE', link, password }),
  setPassword: (link: OwnerLink, current: string | null, password: string | null, salt?: string) =>
    request<void>(`/profiles/${link.profileId}${salt ? `/shares/${salt}` : ''}/password`, {
      method: 'PUT',
      link,
      password: current,
      body: { password },
    }),
  readShare: (link: ShareLink, password: string | null) =>
    request<ShareResponse>(`/profiles/${link.profileId}/shares/${link.salt}`, { link, password }),
}
