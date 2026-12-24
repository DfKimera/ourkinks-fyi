import { describe, expect, it } from 'vitest'
import { deriveLocalKey, openLocal, sealLocal } from '@/crypto/local'
import {
  addItems,
  isGone,
  liveShares,
  markGone,
  pictureIn,
  removeItem,
  removeProfileItems,
  savedPath,
  setMarks,
  type SavedItem,
} from '@/domain/saved'

const item = (kind: SavedItem['kind'], link: string, day: number, name = 'Fox'): SavedItem => ({
  kind,
  link,
  name,
  openedAt: `2026-01-0${day}T00:00:00.000Z`,
})
const owner = item('owner', '1.fox.root', 1)
const share = item('share', '1.owl.salt.key', 2)
const comparison = item('comparison', '1.owl.s.k~1.cat.s.k', 3)

describe('saved list', () => {
  it('puts the latest item first and replaces an item with the same link', () => {
    const list = addItems([], [owner, share, comparison])
    expect(list).toEqual([comparison, share, owner])
    const renamed = item('owner', owner.link, 4, 'Red Fox')
    expect(addItems(list, [renamed])).toEqual([renamed, comparison, share])
  })

  it('knows a comparison in the other order', () => {
    expect(removeItem([comparison], '1.cat.s.k~1.owl.s.k')).toEqual([])
  })

  it('removes all items of a deleted profile', () => {
    expect(removeProfileItems([owner, share, comparison], 'owl')).toEqual([owner])
  })

  it('keeps the talking points when a profile opens again', () => {
    const marked = setMarks([owner, share], share.link, ['gags'])
    expect(marked).toEqual([owner, { ...share, marks: ['gags'] }])
    const again = { ...share, openedAt: comparison.openedAt }
    expect(addItems(marked, [again])).toEqual([{ ...again, marks: ['gags'] }, owner])
    expect(addItems(marked, [{ ...again, marks: ['rope'] }])[0]!.marks).toEqual(['gags', 'rope'])
    expect(addItems(setMarks(marked, share.link, []), [again])[0]).toEqual(again)
  })

  it('finds the latest picture of a profile', () => {
    const list = [{ ...comparison, pictures: ['0101010101', '0202020202'] }, share]
    expect(pictureIn(list, 'owl')).toBe('0101010101')
    expect(pictureIn(list, 'cat')).toBe('0202020202')
    // A list from an earlier version has no pictures.
    expect(pictureIn([share], 'owl')).toMatch(/^[0-9a-f]{10}$/)
  })

  it('deletes the key and the marks of a link that stopped working', () => {
    const link = '1.owl.s.k'
    const one = { ...item('share', link, 2), marks: ['gags'], pictures: ['0101010101'] }
    const list = [comparison, one, share, owner]
    const [pair, single, ...others] = markGone(list, link)
    expect(single).toEqual({ ...item('share', '1.owl.s', 2), pictures: ['0101010101'] })
    expect(pair!.link).toBe('1.owl.s~1.cat.s.k')
    expect(liveShares(pair!)).toEqual(['1.cat.s.k'])
    expect([pair, single].every((x) => isGone(x!))).toBe(true)
    // A different link of the same profile, and the management link, stay.
    expect(others).toEqual([share, owner])
    expect(others.some(isGone)).toBe(false)
    expect(pictureIn([single!], 'owl')).toBe('0101010101')
    expect(removeItem([single!], '1.owl.s')).toEqual([])
  })

  it('makes the path of each item', () => {
    expect(savedPath(owner)).toEqual({ path: '/private-manage', hash: '#1.fox.root' })
    expect(savedPath(comparison).path).toBe('/compare')
  })
})

describe('list password', () => {
  it('opens the list with the correct password only', async () => {
    const key = await deriveLocalKey('hörse', undefined, 1000)
    const blob = await sealLocal(key, [owner])
    const again = await deriveLocalKey('ho\u0308rse', key.salt, key.iterations)
    expect(await openLocal(again, blob)).toEqual([owner])
    const wrong = await deriveLocalKey('horse', key.salt, key.iterations)
    await expect(openLocal(wrong, blob)).rejects.toThrow()
  })

  // Calculated with node:crypto: pbkdf2Sync('password', Buffer.alloc(16), 600000, 32, 'sha256')
  it('derives the documented key', async () => {
    const { key, iterations } = await deriveLocalKey('password', 'AAAAAAAAAAAAAAAAAAAAAA')
    expect(iterations).toBe(600_000)
    expect(Buffer.from(key).toString('hex')).toBe(
      'b7512a8a51d930ef39e84215000314df3c1b8d716610d5a0fb657d40e73173df',
    )
  })
})
