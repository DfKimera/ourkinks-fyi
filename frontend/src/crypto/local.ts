import { fromBase64Url, open, randomBytes, seal, toBase64Url, utf8, type Bytes } from './primitives'

/** The key for the list on this device. It comes from the password and stays in memory. */
export interface LocalKey {
  key: Bytes
  salt: string
  iterations: number
}

const ITERATIONS = 600_000
const AAD = 'okf|local|1|saved'

export async function deriveLocalKey(
  password: string,
  salt = toBase64Url(randomBytes(16)),
  iterations = ITERATIONS,
): Promise<LocalKey> {
  const secret = await crypto.subtle.importKey(
    'raw',
    utf8(password.normalize('NFC')),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64Url(salt), iterations },
    secret,
    256,
  )
  return { key: new Uint8Array(bits), salt, iterations }
}

export const sealLocal = ({ key }: LocalKey, value: unknown) => seal(key, value, AAD)
export const openLocal = ({ key }: LocalKey, blob: string) => open(key, blob, AAD)
