import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { zoneNames } from '@/domain/body'
import { avatarOf, defaultPicture, describeAvatar, isPicture, newPicture } from '@/domain/avatar'
import { catalogueSchema, findKink, groupKinks, matchesSearch } from '@/domain/catalogue'
import snapshot from '@/domain/catalogue.snapshot.json'
import { fromStoredSections, toStoredSections } from '@/domain/convert'
import { JOINED_KINKS, JOINED_LABELS } from '@/domain/joinedKinks'
import { loadProfile, migrate, migrations } from '@/domain/migrations'
import { describePoint, pointOf, stopOf, toStop } from '@/domain/spectrum'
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
    expect(profile.schemaVersion).toBe(SCHEMA_VERSION)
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
      // Version 3 of the profile format moved the sizes of plugs to the notes.
      if (id !== 'butt-plugs') expect(kink.variants.map((item) => item.id)).toContain(variant)
      expect(kink.label).toBe(JOINED_LABELS[id])
    }
  })

  it('leaves wrong data for the check', () => {
    expect(() => upgrade({ massage: 3 })).toThrow(/massage/)
    expect(() => upgrade({ 'gags-tape': { label: 'x', interest: 'high' } })).toThrow()
  })
})

describe('version 2 to 3', () => {
  const upgrade = (sections: Record<string, unknown>) =>
    loadProfile({ format: 'ourkinks-profile', schemaVersion: 2, sections }).profile.sections

  it('moves points to stops with the same name, and keeps their order', () => {
    const oldName = (point: number) => {
      if (point <= 10) return 'Hyper masculine'
      if (point < 40) return 'Masculine'
      if (point <= 60) return 'Androgynous'
      return point < 90 ? 'Feminine' : 'Hyper feminine'
    }
    let last = 0
    for (let point = 0; point <= 100; point++) {
      const next = toStop(point)
      expect(describePoint(next), String(point)).toBe(oldName(point))
      expect(pointOf(stopOf(next))).toBe(next)
      expect(next).toBeGreaterThanOrEqual(last)
      last = next
    }
    const sections = upgrade({
      identity: { alias: 'Fox', presentations: [0, 50, 95] },
      presentationPreference: { preferred: [{ from: 40, to: 100 }], comments: 'x' },
    })
    expect(sections.identity).toEqual({
      alias: 'Fox',
      presentations: [{ point: 0 }, { point: 50 }, { point: 93 }],
    })
    expect(sections.presentationPreference).toEqual({
      preferred: [{ from: 43, to: 100 }],
      comments: 'x',
    })
  })

  it('copies the zones that the front and the back share', () => {
    const { touchMap, painMap } = upgrade({
      touchMap: { segments: { hair: 'ok', thighs: 'ask', neck: 'avoid' } },
      painMap: { comments: 'x' },
    })
    expect(touchMap!.segments).toEqual({
      hair: 'ok',
      thighs: 'ask',
      'thighs-back': 'ask',
      neck: 'avoid',
    })
    expect(painMap).toEqual({ comments: 'x' })
  })

  it('removes the origin of the anus', () => {
    const parts = (anus: object) => upgrade({ genitals: { parts: { penis: {}, anus } } }).genitals
    expect(parts({ origin: 'born' })).toEqual({ parts: { penis: {} } })
    expect(parts({ origin: 'born', comfort: 'unsure' })).toEqual({
      parts: { penis: {}, anus: { comfort: 'unsure' } },
    })
  })

  it('reads a choice of all partners as any partner', () => {
    const all = ['androgynous', 'masculine', 'feminine']
    const roles = { switch: { appliesTo: all }, x: { appliesTo: ['feminine'] } }
    expect(upgrade({ dominance: { roles } }).dominance!.roles).toEqual({
      switch: { appliesTo: [] },
      x: { appliesTo: ['feminine'] },
    })
  })

  it('moves the sizes of plugs to the notes, and joins two kinks', () => {
    const answers = (value: Record<string, unknown>) =>
      upgrade({ kinks: { answers: value } }).kinks!.answers!
    const plug = { label: 'Butt Plugs', interestGiving: 3 }
    expect(
      answers({ 'butt-plugs': { ...plug, variants: ['large', 'small'], notes: 'Steel' } }),
    ).toEqual({ 'butt-plugs': { ...plug, notes: 'Sizes: Small, Large\nSteel' } })
    expect(answers({ 'butt-plugs': { ...plug, variants: [] } })).toEqual({ 'butt-plugs': plug })

    const label = 'Swallowing / Drinking Semen'
    const drinking = { label: 'Cum Drinking', limit: 'hard', notes: 'No' }
    expect(answers({ 'cum-drinking': drinking })).toEqual({
      'swallowing-semen': { ...drinking, label },
    })
    expect(
      answers({
        'swallowing-semen': { label: 'Swallowing Semen', interestReceiving: 4 },
        'cum-drinking': drinking,
      }),
    ).toEqual({
      'swallowing-semen': {
        label,
        interestReceiving: 4,
        limit: 'soft',
        notes: 'Cum Drinking: Hard limit. No',
      },
    })
  })

  it('leaves wrong data for the check', () => {
    for (const bad of [
      { identity: { presentations: [200] } },
      { identity: 3 },
      { touchMap: { segments: { hair: 4 } } },
      { genitals: { parts: { anus: 'x' } } },
    ])
      expect(() => upgrade(bad)).toThrow(/not valid/)
  })
})

it('names the zones of the body', () => {
  const segments = { thighs: 'ok', 'thighs-back': 'ok', 'knees-back': 'ok', hair: 'ok' } as const
  expect(zoneNames(segments, 'ok')).toEqual(['Hair', 'Thighs', 'Knees (back)'])
  expect(zoneNames({ ...segments, thighs: 'ask' }, 'ask')).toEqual(['Thighs (front)'])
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
    const find = (q: string) =>
      groupKinks(catalogue, (kink, category) => !kink.archived && matchesSearch(kink, category, q))
        .flatMap((section) => section.groups.flatMap((group) => group.kinks))
        .map((kink) => kink.id)
    expect(find('spanking soft')).toEqual(['spanking'])
    expect(find('shibari')).toEqual(['rope-bondage'])
    // Archived kinks are not in the results.
    expect(find('padlocks')).toEqual([])
    expect(find('CBT')).toEqual(['cock-and-ball-torture'])
  })

  it('has a short list', () => {
    const kinks = catalogue.categories.flatMap((c) => c.kinks.filter((kink) => kink.common))
    expect(kinks).toHaveLength(45)
    expect(kinks.filter((kink) => kink.archived)).toEqual([])
  })
})
