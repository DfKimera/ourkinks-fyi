import { hkdfSync, createDecipheriv, createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import {
  formatComparison,
  formatOwner,
  formatShare,
  parseComparison,
  parseLink,
  parseShare,
  type OwnerLink,
} from '@/crypto/links'
import {
  fromBase64Url,
  open,
  pad,
  randomBytes,
  seal,
  toBase64Url,
  unpad,
  utf8,
} from '@/crypto/primitives'
import {
  accessToken,
  accessTokenHash,
  newOwnerLink,
  newShareSalt,
  openAsOwner,
  openAsShare,
  sealVault,
  shareLinkFor,
} from '@/crypto/vault'

const fixed: OwnerLink = {
  kind: 'owner',
  profileId: '11111111-2222-4333-8444-555555555555',
  root: toBase64Url(Uint8Array.from({ length: 32 }, (_, i) => i)),
}
const fixedSalt = toBase64Url(Uint8Array.from({ length: 16 }, (_, i) => 255 - i))

describe('version 1 vectors', () => {
  // Node makes the expected values from the text of docs/crypto.md, with different code.
  const derive = (secret: Uint8Array, salt: Uint8Array, info: string) =>
    Buffer.from(hkdfSync('sha256', secret, salt, info, 32))

  it('keeps the derived values', async () => {
    expect(await accessToken(fixed)).toMatchInlineSnapshot(
      `"dOpDDy-K_JarIHs1CtpAfRyLznOKvIUtGX5pNJ1994U"`,
    )
    expect(await shareLinkFor(fixed, fixedSalt)).toMatchInlineSnapshot(`
      {
        "kind": "share",
        "profileId": "11111111-2222-4333-8444-555555555555",
        "salt": "__79_Pv6-fj39vX08_Lx8A",
        "shareKey": "anacToHe086NvMxVf3f4mqa4IILkVOVAce75UPipGOw",
      }
    `)
    expect(await accessTokenHash(await shareLinkFor(fixed, fixedSalt))).toMatchInlineSnapshot(
      `"d3aebef3109ef24aab304171e26c938fd8dd51fd9dba9efda76f54979318d530"`,
    )
  })

  it('agrees with an independent implementation', async () => {
    const id = Buffer.from(fixed.profileId)
    const root = fromBase64Url(fixed.root)
    const write = derive(root, id, 'okf/v1/owner-write')
    expect(await accessToken(fixed)).toBe(write.toString('base64url'))
    expect(await accessTokenHash(fixed)).toBe(createHash('sha256').update(write).digest('hex'))

    const shareKey = derive(root, fromBase64Url(fixedSalt), `okf/v1/share/${fixed.profileId}`)
    const link = await shareLinkFor(fixed, fixedSalt)
    expect(link.shareKey).toBe(shareKey.toString('base64url'))
    expect(await accessToken(link)).toBe(
      derive(shareKey, id, 'okf/v1/share-read').toString('base64url'),
    )

    const vault = await sealVault(fixed, 7, { identity: { alias: 'Fox' } }, [])
    const blob = Buffer.from(vault.ownerEnvelope, 'base64url')
    const decipher = createDecipheriv(
      'aes-256-gcm',
      derive(root, id, 'okf/v1/owner-wrap'),
      blob.subarray(1, 13),
    )
    decipher.setAAD(Buffer.from(`okf|1|${fixed.profileId}|7|owner`))
    decipher.setAuthTag(blob.subarray(-16))
    const plain = Buffer.concat([decipher.update(blob.subarray(13, -16)), decipher.final()])
    expect(plain.length).toBe(2048)
    const envelope = JSON.parse(plain.subarray(4, 4 + plain.readUInt32BE(0)).toString())
    expect(Object.keys(envelope.keys)).toEqual(['identity'])
  })
})

describe('primitives', () => {
  it('pads to fixed sizes', () => {
    for (const [length, size] of [
      [0, 2048],
      [2044, 2048],
      [2045, 4096],
      [65532, 65536],
      [65533, 131072],
    ]) {
      const data = new Uint8Array(length!).fill(7)
      expect(pad(data).length).toBe(size)
      expect(unpad(pad(data))).toEqual(data)
    }
  })

  it('refuses changed data, a wrong key and a wrong purpose', async () => {
    const key = randomBytes(32)
    const blob = await seal(key, { a: 'ü' }, 'x')
    expect(await open(key, blob, 'x')).toEqual({ a: 'ü' })
    const changed = fromBase64Url(blob)
    changed[40]! ^= 1
    await expect(open(key, toBase64Url(changed), 'x')).rejects.toThrow()
    await expect(open(key, blob, 'y')).rejects.toThrow()
    await expect(open(randomBytes(32), blob, 'x')).rejects.toThrow()
  })

  it('refuses text that is not base64url', () => {
    expect(() => fromBase64Url('a+b/')).toThrow()
    expect(fromBase64Url(toBase64Url(utf8('hello')))).toEqual(utf8('hello'))
  })
})

describe('vault', () => {
  const sections = { identity: { alias: 'Fox' }, medical: { text: 'secret' } }

  async function setup() {
    const owner = newOwnerLink()
    const share = { salt: newShareSalt(), label: 'Sam', sections: ['identity'], createdAt: 'now' }
    const sealed = await sealVault(owner, 1, sections, [share])
    const encrypted = { id: owner.profileId, revision: 1, ...sealed }
    return { owner, share, sealed, encrypted, link: await shareLinkFor(owner, share.salt) }
  }

  it('gives the picture to the owner and to each share', async () => {
    const { owner, share, link } = await setup()
    const sealed = await sealVault(owner, 1, sections, [{ ...share, sections: [] }], '0b02010302')
    const encrypted = { id: owner.profileId, revision: 1, ...sealed }
    expect((await openAsOwner(owner, encrypted, sealed.ownerEnvelope)).picture).toBe('0b02010302')
    const opened = await openAsShare(link, encrypted, sealed.shares[0]!.envelope)
    expect(opened).toMatchObject({ picture: '0b02010302', sections: {} })
    expect(JSON.stringify(sealed)).not.toContain('0b02010302')
  })

  it('opens everything for the owner', async () => {
    const { owner, share, sealed, encrypted } = await setup()
    const opened = await openAsOwner(owner, encrypted, sealed.ownerEnvelope)
    expect(opened).toEqual({ sections, shares: [share] })
  })

  it('opens only the permitted sections for a share', async () => {
    const { link, sealed, encrypted } = await setup()
    const opened = await openAsShare(link, encrypted, sealed.shares[0]!.envelope)
    expect(opened).toEqual({ sections: { identity: sections.identity }, hidden: ['medical'] })
  })

  it('does not open the owner envelope with a share key', async () => {
    const { owner, link, sealed, encrypted } = await setup()
    const fake: OwnerLink = { ...owner, root: link.shareKey }
    await expect(openAsOwner(fake, encrypted, sealed.ownerEnvelope)).rejects.toThrow()
  })

  it('does not open new saves after the owner removes the share', async () => {
    const { owner, link, sealed } = await setup()
    const next = await sealVault(owner, 2, sections, [])
    const encrypted = { id: owner.profileId, revision: 2, ...next }
    await expect(openAsShare(link, encrypted, sealed.shares[0]!.envelope)).rejects.toThrow()
    // Also with old section keys that the recipient kept.
    const old = { ...encrypted, revision: 1 }
    await expect(openAsShare(link, old, sealed.shares[0]!.envelope)).rejects.toThrow()
  })

  it('refuses sections that the server swapped', async () => {
    const { owner, sealed, encrypted } = await setup()
    const swapped = {
      ...encrypted,
      sections: { identity: sealed.sections.medical!, medical: sealed.sections.identity! },
    }
    await expect(openAsOwner(owner, swapped, sealed.ownerEnvelope)).rejects.toThrow()
  })
})

describe('links', () => {
  it('reads links that it writes', async () => {
    const owner = newOwnerLink()
    const share = await shareLinkFor(owner, newShareSalt())
    expect(parseLink(`https://x.test/manage#${formatOwner(owner)}`)).toEqual(owner)
    expect(parseLink(formatShare(share))).toEqual(share)
    expect(parseComparison('#' + formatComparison(share, share))).toEqual([share, share])
  })

  it('refuses a management link as a share link', () => {
    expect(() => parseShare(formatOwner(newOwnerLink()))).toThrow(/management link/)
    expect(() => parseComparison(`${formatOwner(fixed)}~${formatOwner(fixed)}`)).toThrow()
  })

  it.each(['', 'https://x.test/', '1.abc', `1.${fixed.profileId}.short`, `2.${fixed.profileId}.x`])(
    'refuses %s',
    (text) => expect(() => parseLink(text)).toThrow(),
  )
})
