export type Bytes = Uint8Array<ArrayBuffer>

const encoder = new TextEncoder()
export const utf8 = (text: string): Bytes => encoder.encode(text) as Bytes
export const fromUtf8 = (bytes: Bytes): string =>
  new TextDecoder('utf-8', { fatal: true }).decode(bytes)

export const randomBytes = (length: number): Bytes => crypto.getRandomValues(new Uint8Array(length))

export function toBase64Url(bytes: Bytes): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64Url(text: string): Bytes {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('This is not base64url text.')
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

export async function hkdf(secret: Bytes, salt: Bytes, info: string): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info: utf8(info) },
    key,
    256,
  )
  return new Uint8Array(bits)
}

export async function sha256Hex(bytes: Bytes): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

const BLOB_VERSION = 1
const IV_LENGTH = 12
const MIN_SIZE = 2048
const LARGE_SIZE = 65536

/** Adds a length and zero bytes, so that the size shows less about the content. */
export function pad(data: Bytes): Bytes {
  const needed = data.length + 4
  let size = MIN_SIZE
  while (size < needed && size < LARGE_SIZE) size *= 2
  if (size < needed) size = Math.ceil(needed / LARGE_SIZE) * LARGE_SIZE
  const out = new Uint8Array(size)
  new DataView(out.buffer).setUint32(0, data.length)
  out.set(data, 4)
  return out
}

export function unpad(padded: Bytes): Bytes {
  const length = new DataView(padded.buffer, padded.byteOffset, padded.byteLength).getUint32(0)
  if (length > padded.length - 4) throw new Error('The padding is not valid.')
  return padded.slice(4, 4 + length)
}

const aesKey = (key: Bytes, usage: 'encrypt' | 'decrypt') =>
  crypto.subtle.importKey('raw', key, 'AES-GCM', false, [usage])

export async function seal(
  key: Bytes,
  value: unknown,
  aad: string,
  iv: Bytes = randomBytes(IV_LENGTH),
): Promise<string> {
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: utf8(aad) },
    await aesKey(key, 'encrypt'),
    pad(utf8(JSON.stringify(value))),
  )
  const blob = new Uint8Array(1 + IV_LENGTH + ciphertext.byteLength)
  blob[0] = BLOB_VERSION
  blob.set(iv, 1)
  blob.set(new Uint8Array(ciphertext), 1 + IV_LENGTH)
  return toBase64Url(blob)
}

export async function open(key: Bytes, blobText: string, aad: string): Promise<unknown> {
  const blob = fromBase64Url(blobText)
  if (blob[0] !== BLOB_VERSION) throw new Error('This blob version is not known.')
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: blob.slice(1, 1 + IV_LENGTH), additionalData: utf8(aad) },
    await aesKey(key, 'decrypt'),
    blob.slice(1 + IV_LENGTH),
  )
  return JSON.parse(fromUtf8(unpad(new Uint8Array(plaintext))))
}
