import { describe, expect, it } from 'vitest'
import {
  classifyKink,
  compareProfiles,
  compareRoles,
  matchPresentation,
  positionsFit,
  type KinkGroup,
} from '@/compare'
import { catalogueSchema } from '@/domain/catalogue'
import snapshot from '@/domain/catalogue.snapshot.json'
import { emptyProfile, type KinkAnswer, type Sections } from '@/domain/profile'

const catalogue = catalogueSchema.parse(snapshot)
const rules = catalogue.parameters.comparison
const view = (sections: Sections, hidden: string[] = []) => ({
  profile: { ...emptyProfile(), sections },
  hidden,
})
type Answer = Omit<KinkAnswer, 'label'>

describe('classifyKink', () => {
  const cases: [string, Answer, Answer, KinkGroup][] = [
    ['hard limit and high interest', { limit: 'hard' }, { interest: 3 }, 'conflict'],
    [
      'hard limit and high willingness',
      { limit: 'hard' },
      { interest: 0, willingness: 4 },
      'conflict',
    ],
    ['hard limit and low interest', { limit: 'hard' }, { interest: 2 }, 'discuss'],
    ['soft limit and high interest', { limit: 'soft' }, { interest: 5 }, 'discuss'],
    ['a limit wins over high scores', { limit: 'hard', interest: 5 }, { interest: 5 }, 'conflict'],
    ['two limits', { limit: 'hard' }, { limit: 'soft', interest: 4 }, 'sharedLimit'],
    ['two tops', { interest: 5, position: 'top' }, { interest: 5, position: 'top' }, 'discuss'],
    [
      'top and bottom',
      { interest: 5, position: 'top' },
      { interest: 5, position: 'bottom' },
      'strong',
    ],
    [
      'two tops without interest',
      { interest: 0, position: 'top' },
      { interest: 0, position: 'top' },
      'neutral',
    ],
    ['high scores', { interest: 4, willingness: 5 }, { interest: 5, willingness: 4 }, 'strong'],
    ['the lowest score counts', { interest: 5, willingness: 3 }, { interest: 5 }, 'match'],
    [
      'new for one user',
      { interest: 2, willingness: 2, experience: 0 },
      { interest: 4 },
      'explore',
    ],
    [
      'both have experience',
      { interest: 2, experience: 4 },
      { interest: 2, experience: 4 },
      'neutral',
    ],
    ['large difference', { interest: 0 }, { interest: 5 }, 'mismatch'],
    ['small difference', { interest: 1 }, { interest: 3 }, 'neutral'],
    ['not applicable', { interest: 'na' }, { interest: 5 }, 'neutral'],
    ['only notes', { notes: 'x' }, { interest: 5 }, 'neutral'],
  ]
  it.each(cases)('%s', (_, a, b, group) => {
    const x = { label: 'x', ...a }
    const y = { label: 'x', ...b }
    expect(classifyKink(x, y, rules)).toBe(group)
    expect(classifyKink(y, x, rules)).toBe(group)
  })
})

it('compares positions', () => {
  expect(positionsFit('top', 'bottom')).toBe(true)
  expect(positionsFit('both', 'both')).toBe(true)
  expect(positionsFit('bottom', 'bottom')).toBe(false)
  expect(positionsFit('unsure', 'top')).toBeNull()
  expect(positionsFit(undefined, 'top')).toBeNull()
})

describe('roles', () => {
  const roles = catalogue.parameters.dominanceRoles
  const pick = (id: string, appliesTo: string[] = []) => ({ roles: { [id]: { appliesTo } } })

  it('finds complementary, flexible and same roles', () => {
    const fit = (a: string, b: string) =>
      compareRoles({ section: pick(a) }, { section: pick(b) }, roles).map((p) => p.fit)
    expect(fit('absolute-dominant', 'switchy-submissive')).toEqual(['complementary'])
    expect(fit('switch', 'absolute-dominant')).toEqual(['flexible'])
    expect(fit('absolute-dominant', 'switchy-dominant')).toEqual(['same'])
  })

  it('uses the presentation of the partner', () => {
    const a = { section: pick('absolute-dominant', ['feminine']), points: [10] }
    const b = (points?: number[]) => ({ section: pick('absolute-submissive'), points })
    expect(compareRoles(a, b([10]), roles)).toEqual([])
    expect(compareRoles(a, b([90]), roles)[0]).toMatchObject({
      fit: 'complementary',
      uncertain: false,
    })
    expect(compareRoles(a, b(), roles)[0]).toMatchObject({ uncertain: true })
  })
})

it('matches presentation preferences, and "not accepted" wins', () => {
  const preference = { preferred: [{ from: 0, to: 60 }], notAccepted: [{ from: 50, to: 100 }] }
  expect(matchPresentation(preference, [20, 55]).map((m) => m.level)).toEqual([
    'preferred',
    'notAccepted',
  ])
  expect(matchPresentation({}, [20])).toEqual([{ point: 20, level: null }])
})

describe('compareProfiles', () => {
  const massage = { label: 'Massage', interest: 5 }

  it('puts kinks in groups and lists one-sided answers', () => {
    const result = compareProfiles(
      view({ kinks: { answers: { massage, toys: { label: 'Toys', interest: 1 } } } }),
      view({ kinks: { answers: { massage, future: { label: 'Future kink', interest: 2 } } } }),
      catalogue,
    )
    expect(result.kinks.groups.strong.map((k) => k.id)).toEqual(['massage'])
    expect(result.kinks.oneSided.map((k) => [k.label, k.answeredBy, k.category])).toEqual([
      ['Toys', 'a', 'Sex'],
      ['Future kink', 'b', 'Other'],
    ])
  })

  it('compares genitals only if both users answered and shared them', () => {
    const answered = view({ genitals: { parts: { penis: {} } } })
    const status = (other: ReturnType<typeof view>) =>
      compareProfiles(answered, other, catalogue).availability.genitals
    expect(status(answered)).toBe('both')
    expect(status(view({ genitals: { parts: {} } }))).toBe('missing')
    expect(status(view({}, ['genitals']))).toBe('hidden')
  })

  it('separates hidden from missing sections', () => {
    const result = compareProfiles(
      view({ kinks: { answers: { massage } }, medical: { text: 'x' } }),
      view({}, ['kinks']),
      catalogue,
    )
    expect(result.availability).toMatchObject({ kinks: 'hidden', medical: 'missing' })
    expect(result.kinks.oneSided).toEqual([])
  })
})
