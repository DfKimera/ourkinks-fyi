import { describe, expect, it } from 'vitest'
import {
  classifyKink,
  compareBodyParts,
  compareProfiles,
  compareRoles,
  KINK_FILTERS,
  matchPresentation,
  passesFilter,
  positionsFit,
  type KinkGroup,
} from '@/compare'
import { catalogueSchema } from '@/domain/catalogue'
import snapshot from '@/domain/catalogue.snapshot.json'
import { emptyProfile, type Genitals, type KinkAnswer, type Sections } from '@/domain/profile'

const catalogue = catalogueSchema.parse(snapshot)
const rules = catalogue.parameters.comparison
const view = (sections: Sections, hidden: string[] = []) => ({
  profile: { ...emptyProfile(), sections },
  hidden,
})
type Answer = Omit<KinkAnswer, 'label'>
const both = (interest: number | 'na') =>
  ({ interestGiving: interest, interestReceiving: interest }) as Answer

describe('classifyKink', () => {
  const cases: [string, Answer, Answer, KinkGroup][] = [
    ['hard limit and high interest', { limit: 'hard' }, { ...both(3) }, 'conflict'],
    [
      'hard limit and high willingness',
      { limit: 'hard' },
      { ...both(0), willingness: 4 },
      'conflict',
    ],
    ['hard limit and low interest', { limit: 'hard' }, { ...both(2) }, 'discuss'],
    ['soft limit and high interest', { limit: 'soft' }, { ...both(5) }, 'discuss'],
    ['a limit wins over high scores', { limit: 'hard', ...both(5) }, { ...both(5) }, 'conflict'],
    ['two limits', { limit: 'hard' }, { limit: 'soft', ...both(4) }, 'sharedLimit'],
    ['two tops', { ...both(5), position: 'top' }, { ...both(5), position: 'top' }, 'discuss'],
    [
      'top and bottom',
      { ...both(5), position: 'top' },
      { ...both(5), position: 'bottom' },
      'strong',
    ],
    [
      'two tops without interest',
      { ...both(0), position: 'top' },
      { ...both(0), position: 'top' },
      'neutral',
    ],
    ['high scores', { ...both(4), willingness: 5 }, { ...both(5), willingness: 4 }, 'strong'],
    ['the lowest score counts', { ...both(5), willingness: 3 }, { ...both(5) }, 'match'],
    ['new for one user', { ...both(2), willingness: 2, experience: 0 }, { ...both(4) }, 'explore'],
    [
      'both have experience',
      { ...both(2), experience: 4 },
      { ...both(2), experience: 4 },
      'neutral',
    ],
    ['large difference', { ...both(0) }, { ...both(5) }, 'mismatch'],
    ['small difference', { ...both(1) }, { ...both(3) }, 'neutral'],
    ['not applicable', { ...both('na') }, { ...both(5) }, 'neutral'],
    [
      'one gives and one receives',
      { interestGiving: 5, interestReceiving: 0 },
      { interestGiving: 1, interestReceiving: 4 },
      'strong',
    ],
    [
      'both only want to receive',
      { interestGiving: 0, interestReceiving: 5 },
      { interestGiving: 1, interestReceiving: 5 },
      'discuss',
    ],
    [
      'both only want to give, and willingness is high',
      { interestGiving: 5, willingness: 5 },
      { interestGiving: 5, willingness: 5 },
      'discuss',
    ],
    [
      'the second person does not want the side that is left',
      { interestReceiving: 5 },
      { interestGiving: 0, interestReceiving: 0 },
      'mismatch',
    ],
    [
      'one side does not apply',
      { interestGiving: 5, interestReceiving: 'na' },
      { interestReceiving: 5 },
      'strong',
    ],
    ['only willingness', { willingness: 4 }, { willingness: 5 }, 'strong'],
    ['only notes', { notes: 'x' }, { ...both(5) }, 'neutral'],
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

it('filters answers', () => {
  const filters = (answer: Answer) =>
    KINK_FILTERS.filter((filter) => passesFilter({ label: 'x', ...answer }, filter, rules))
  expect(filters({ interestGiving: 0, interestReceiving: 5 })).toEqual(['favorites', 'likes'])
  expect(filters(both(2))).toEqual(['likes'])
  expect(filters(both(1))).toEqual([])
  expect(filters(both(0))).toEqual(['dislikes'])
  expect(filters({ interestGiving: 0, willingness: 2 })).toEqual([])
  expect(filters({ willingness: 4, experience: 0 })).toEqual(['try'])
  expect(filters({ willingness: 4, experience: 5 })).toEqual([])
  expect(filters({ ...both(5), limit: 'soft' })).toEqual(['favorites', 'likes', 'dislikes'])
  expect(filters({ ...both(5), willingness: 5, limit: 'hard' })).toEqual(['dislikes'])
  expect(filters({ notes: 'x' })).toEqual([])
})

it('ignores an old position if the kink has no position now', () => {
  const answers = { latex: { label: 'Latex', ...both(5), position: 'top' as const } }
  const { groups } = compareProfiles(
    view({ kinks: { answers } }),
    view({ kinks: { answers } }),
    catalogue,
  ).kinks
  expect(groups.strong.map((kink) => kink.id)).toEqual(['latex'])
})

it('uses the highest number for a kink without sides', () => {
  const compare = (id: string) => {
    const a = { [id]: { label: id, interestGiving: 4, interestReceiving: 0 } }
    const b = { [id]: { label: id, interestGiving: 5 } }
    const { groups } = compareProfiles(
      view({ kinks: { answers: a } }),
      view({ kinks: { answers: b } }),
      catalogue,
    ).kinks
    return Object.entries(groups).find(([, kinks]) => kinks.length)![0]
  }
  expect(compare('kissing')).toBe('strong')
  expect(compare('massage')).toBe('discuss')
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
    // All partners means any partner, so the presentation is not necessary.
    const any = pick('absolute-dominant', ['feminine', 'androgynous', 'masculine'])
    expect(compareRoles({ section: any }, b(), roles)[0]).toMatchObject({ uncertain: false })
  })
})

it('finds the body parts to talk about', () => {
  const notes = (a: Genitals, b: Genitals) =>
    compareBodyParts(a, b).map((n) => [n.who, n.part, n.answer, n.discuss])
  const has = (comfort?: 'comfortable' | 'uncomfortable' | 'unsure') => ({
    parts: { penis: { comfort } },
  })
  expect(notes({ partners: { penis: 'no' } }, has())).toEqual([['a', 'penis', 'no', true]])
  expect(notes(has('comfortable'), { partners: { penis: 'maybe' } })).toEqual([
    ['b', 'penis', 'maybe', true],
  ])
  expect(notes({ partners: { penis: 'yes' } }, has('comfortable'))).toEqual([
    ['a', 'penis', 'yes', false],
  ])
  expect(notes({ partners: { penis: 'yes' } }, has('uncomfortable'))[0]![3]).toBe(true)
  // Nothing to talk about: both say no, or the other person does not have it.
  expect(notes({ partners: { penis: 'no' } }, has('uncomfortable'))).toEqual([])
  expect(notes({ partners: { vagina: 'no' } }, has())).toEqual([])
  expect(notes({ partners: { anus: 'no' } }, { parts: { anus: {} } })).toEqual([])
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
  const massage = { label: 'Massage', ...both(5) }

  it('puts kinks in groups and lists one-sided answers', () => {
    const result = compareProfiles(
      view({ kinks: { answers: { massage, toys: { label: 'Toys', ...both(1) } } } }),
      view({ kinks: { answers: { massage, future: { label: 'Future kink', ...both(2) } } } }),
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
