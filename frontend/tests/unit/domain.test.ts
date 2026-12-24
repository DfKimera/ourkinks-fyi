import { describe, expect, it } from 'vitest'
import { catalogueSchema, searchKinks } from '@/domain/catalogue'
import snapshot from '@/domain/catalogue.snapshot.json'
import { fromStoredSections, toStoredSections } from '@/domain/convert'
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
            massage: { label: 'Massage', interest: 0 },
            toys: { label: 'Toys', presentations: [] },
          },
        },
      },
    })
    expect(pruned.sections).toEqual({
      dominance: { roles: { switch: { appliesTo: [] } } },
      genitals: { parts: { vagina: {} } },
      kinks: { answers: { massage: { label: 'Massage', interest: 0 } } },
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

describe('catalogue', () => {
  it('has unique kink IDs', () => {
    const ids = catalogue.categories.flatMap((c) => c.kinks.map((k) => k.id))
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('finds kinks by label and alias', () => {
    const find = (q: string) => searchKinks(catalogue, q).map((r) => r.kink.id)
    expect(find('spanking soft')).toEqual(['spanking-soft'])
    expect(find('CBT')).toEqual(['cock-and-ball-torture'])
    expect(find('  ')).toEqual([])
  })
})
