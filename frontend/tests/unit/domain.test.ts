import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { avatarOf, defaultPicture, describeAvatar, isPicture, newPicture } from '@/domain/avatar'
import { catalogueSchema, findKink, searchKinks } from '@/domain/catalogue'
import snapshot from '@/domain/catalogue.snapshot.json'
import { fromStoredSections, toStoredSections } from '@/domain/convert'
import { JOINED_KINKS, JOINED_LABELS } from '@/domain/joinedKinks'
import { loadProfile, migrate, migrations } from '@/domain/migrations'
import { emptyProfile, pruneProfile, SCHEMA_VERSION, SECTION_IDS } from '@/domain/profile'

const catalogue = catalogueSchema.parse(snapshot)

describe('profile', () => {
  it('keeps unknown fields and sections', () => {
    const raw = {
      ...emptyProfile(),
      extra: 1,
      sections: { identity: { alias: 'Fox', later: true }, newSection: { x: 1 } },
    }
    const { profile, readOnly } = loadProfile(raw)
    expect(profile).toEqual(raw)
    expect(readOnly).toBe(false)
    expect(fromStoredSections(toStoredSections(profile)).profile.sections).toEqual(raw.sections)
  })

  it('opens a newer version as read-only', () => {
    expect(loadProfile({ ...emptyProfile(), schemaVersion: SCHEMA_VERSION + 1 }).readOnly).toBe(
      true,
    )
  })

  it('refuses data that is not a profile', () => {
    for (const bad of [null, 3, [], {}, { schemaVersion: 1 }])
      expect(() => loadProfile(bad)).toThrow()
    const wrong = { ...emptyProfile(), sections: { identity: { alias: 4 } } }
    expect(() => loadProfile(wrong)).toThrow(/sections\.identity\.alias/)
  })

  it('stores all sections, also when they are blank', () => {
    const stored = toStoredSections(emptyProfile())
    expect(Object.keys(stored)).toEqual(SECTION_IDS)
    expect(fromStoredSections(stored).profile.sections).toEqual({})
  })

  it('removes blank answers but keeps zero and roles', () => {
    const pruned = pruneProfile({
      ...emptyProfile(),
      sections: {
        identity: { alias: ' ', genders: [] },
        dominance: { roles: { switch: { appliesTo: [] } } },
        position: { roles: {} },
        genitals: { parts: { vagina: {} } },
        kinks: {
          answers: {
            massage: { label: 'Massage', interestGiving: 0 },
            toys: { label: 'Toys', presentations: [] },
          },
        },
      },
    })
    expect(pruned.sections).toEqual({
      dominance: { roles: { switch: { appliesTo: [] } } },
      genitals: { parts: { vagina: {} } },
      kinks: { answers: { massage: { label: 'Massage', interestGiving: 0 } } },
    })
    const opted = { ...emptyProfile(), sections: { genitals: { parts: {} } } }
    expect(pruneProfile(opted).sections).toEqual({})
  })
})

describe('migrations', () => {
  it('has one migration for each old version', () => {
    expect(Object.keys(migrations).map(Number)).toEqual(
      Array.from({ length: SCHEMA_VERSION - 1 }, (_, i) => i + 1),
    )
  })

  it('runs the steps in order', () => {
    const steps = {
      1: (p: Record<string, unknown>) => ({ ...p, log: 'a' }),
      2: (p: Record<string, unknown>) => ({ ...p, log: `${p.log}b` }),
    }
    expect(migrate({ schemaVersion: 1 }, 3, steps)).toEqual({ schemaVersion: 3, log: 'ab' })
    expect(() => migrate({ schemaVersion: 1 }, 4, steps)).toThrow()
  })
})

describe('version 1 to 2', () => {
  const upgrade = (answers: Record<string, unknown>) => {
    const raw = { format: 'ourkinks-profile', schemaVersion: 1, sections: { kinks: { answers } } }
    const { profile, readOnly } = loadProfile(raw)
    expect(profile.schemaVersion).toBe(2)
    expect(readOnly).toBe(false)
    return profile.sections.kinks!.answers!
  }

  it('splits the interest', () => {
    const base = { label: 'Massage', interest: 4, notes: 'x' }
    const rest = { label: 'Massage', notes: 'x' }
    expect(
      upgrade({
        massage: base,
        kicking: { ...base, position: 'top' },
        biting: { ...base, position: 'bottom' },
        pinching: { ...base, interest: 'na' },
        begging: rest,
      }),
    ).toEqual({
      massage: { ...rest, interestGiving: 4, interestReceiving: 4 },
      kicking: { ...rest, position: 'top', interestGiving: 4 },
      biting: { ...rest, position: 'bottom', interestReceiving: 4 },
      pinching: { ...rest, interestGiving: 'na', interestReceiving: 'na' },
      begging: rest,
    })
  })

  it('joins kinks and does not lose a limit or a note', () => {
    const { spanking, gags, whipping } = upgrade({
      'spanking-soft': { label: 'Spanking soft', interest: 5, experience: 1, position: 'top' },
      'spanking-hard': { label: 'Spanking hard', limit: 'hard', interest: 0, notes: 'No' },
      'spanking-over-knee': { label: 'Spanking - over knee', interest: 2, position: 'bottom' },
      'gags-tape': { label: 'Gags - tape', limit: 'hard' },
      'gags-cloth': { label: 'Gags - cloth', limit: 'soft' },
      'whipping-cat': { label: 'Whipping - Cat', interest: 0 },
    })
    expect(spanking).toEqual({
      label: 'Spanking',
      interestGiving: 5,
      interestReceiving: 2,
      experience: 1,
      limit: 'soft',
      position: 'both',
      variants: ['soft', 'over-knee'],
      notes: 'Spanking hard: Hard limit. No',
    })
    expect(gags).toEqual({ label: 'Gags', limit: 'hard', variants: [] })
    expect(whipping).toMatchObject({ interestGiving: 0, variants: [] })
  })

  it('knows all new kinks and types in the catalogue', () => {
    for (const [old, [id, variant]] of Object.entries(JOINED_KINKS)) {
      expect(findKink(catalogue, old)?.kink.archived, old).toBe(true)
      const { kink } = findKink(catalogue, id)!
      expect(kink.variants.map((item) => item.id)).toContain(variant)
      expect(kink.label).toBe(JOINED_LABELS[id])
    }
  })

  it('leaves wrong data for the check', () => {
    expect(() => upgrade({ massage: 3 })).toThrow(/massage/)
    expect(() => upgrade({ 'gags-tape': { label: 'x', interest: 'high' } })).toThrow()
  })
})

describe('avatar', () => {
  it('is always the same for a profile ID', () => {
    const picture = defaultPicture('1b0a0903-0201-4000-8000-000000000000')
    // It keeps the choices only, not the bytes of the ID.
    expect(picture).toBe('0b02010302')
    const avatar = avatarOf(picture)
    expect(avatar).toEqual({
      animal: 'lion',
      coat: 'brown',
      extra: 'bow',
      backdrop: 3,
      accent: 2,
    })
    expect(describeAvatar(avatar)).toBe('Brown lion with a bow')
  })

  it('makes a different picture each time', () => {
    let picture = newPicture()
    for (let i = 0; i < 200; i++) {
      const next = newPicture(picture)
      expect(isPicture(next)).toBe(true)
      expect(next).not.toBe(picture)
      expect(describeAvatar(avatarOf(next))).not.toContain('undefined')
      picture = next
    }
  })

  it('stays in a profile file, and a bad picture does not stop the profile', () => {
    expect(loadProfile({ ...emptyProfile(), picture: '0b02010302' }).profile.picture).toBe(
      '0b02010302',
    )
    expect(loadProfile({ ...emptyProfile(), picture: '<svg>' }).profile.picture).toBeUndefined()
  })
})

describe('catalogue', () => {
  it('explains each kink', () => {
    for (const { kinks } of catalogue.categories)
      for (const kink of kinks.filter((item) => !item.archived)) {
        expect(kink.explanation, kink.id).toBeTruthy()
        expect(kink.group, kink.id).toBeTruthy()
        if (kink.image) expect(existsSync(`public${kink.image.src}`), kink.id).toBe(true)
      }
  })

  it('has unique kink IDs', () => {
    const ids = catalogue.categories.flatMap((c) => c.kinks.map((k) => k.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('finds kinks by label and alias', () => {
    const find = (q: string) => searchKinks(catalogue, q).map((r) => r.kink.id)
    expect(find('spanking soft')).toEqual(['spanking'])
    expect(find('shibari')).toEqual(['rope-bondage'])
    // Archived kinks are not in the results.
    expect(find('padlocks')).toEqual([])
    expect(find('CBT')).toEqual(['cock-and-ball-torture'])
    expect(find('  ')).toEqual([])
  })
})
