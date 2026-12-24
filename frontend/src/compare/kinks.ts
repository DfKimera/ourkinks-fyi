import type { ComparisonRules } from '../domain/catalogue'
import type { KinkAnswer } from '../domain/profile'

export const KINK_GROUPS = [
  'conflict',
  'discuss',
  'strong',
  'match',
  'explore',
  'mismatch',
  'sharedLimit',
  'neutral',
] as const
export type KinkGroup = (typeof KINK_GROUPS)[number]

type Level = number | undefined

/** The two ways to do a kink together: the first person gives, or the first person receives. */
const WAYS = [
  ['interestGiving', 'interestReceiving'],
  ['interestReceiving', 'interestGiving'],
] as const

const present = (...values: (Level | 'na')[]) => values.filter((value) => typeof value === 'number')

const interests = (answer: KinkAnswer) => [answer.interestGiving, answer.interestReceiving]
const hasInterest = (answer: KinkAnswer) => interests(answer).some((value) => value !== undefined)

/** The highest interest, to give or to receive. */
export function topInterest(answer: KinkAnswer): Level {
  const values = present(...interests(answer))
  return values.length ? Math.max(...values) : undefined
}

/** For a kink without sides, an old answer can have two numbers. The highest one counts. */
export function withoutSides(answer: KinkAnswer): KinkAnswer {
  if (!hasInterest(answer)) return answer
  const interest = topInterest(answer) ?? 'na'
  return { ...answer, interestGiving: interest, interestReceiving: interest }
}

/** Tells if the user said that the kink does not apply, and gave no number. */
const doesNotApply = (answer: KinkAnswer) =>
  interests(answer).includes('na') && topInterest(answer) === undefined

/** The highest of interest and willingness. */
const peak = (answer: KinkAnswer) =>
  Math.max(-1, ...present(topInterest(answer), answer.willingness))

/**
 * The lowest of willingness and the interest for one way, or -1 if there is no answer for it.
 * If the user gave no interest at all, willingness is for the two ways.
 */
function base(answer: KinkAnswer, side: (typeof WAYS)[number][number]): number {
  const level = answer[side]
  if (hasInterest(answer) && typeof level !== 'number') return -1
  const values = present(level, answer.willingness)
  return values.length ? Math.min(...values) : -1
}

const willing = (answer: KinkAnswer) => answer.willingness ?? topInterest(answer) ?? -1

const number = (value: Level | 'na') => (value === 'na' ? undefined : value)
const gap = (a: Level, b: Level) => (a === undefined || b === undefined ? 0 : Math.abs(a - b))

/** Tells if two positions go together. The result is null if there is not enough information. */
export function positionsFit(a: KinkAnswer['position'], b: KinkAnswer['position']): boolean | null {
  const known = ['top', 'bottom', 'both']
  if (!a || !b || !known.includes(a) || !known.includes(b)) return null
  return a === 'both' || b === 'both' || a !== b
}

/** Tells if both users like a kink, but both want to give or both want to receive. */
export function wantSameSide(a: KinkAnswer, b: KinkAnswer, rules: ComparisonRules): boolean {
  if (Math.min(topInterest(a) ?? -1, topInterest(b) ?? -1) < rules.matchMin) return false
  return WAYS.every(
    ([x, y]) =>
      Math.min(...[a[x], b[y]].map((v) => (typeof v === 'number' ? v : -1))) < rules.exploreMin,
  )
}

/** Puts a kink that both users answered in a group. The first rule that applies wins. */
export function classifyKink(a: KinkAnswer, b: KinkAnswer, rules: ComparisonRules): KinkGroup {
  if (a.limit && b.limit) return 'sharedLimit'
  if (
    (a.limit === 'hard' && peak(b) >= rules.conflictMin) ||
    (b.limit === 'hard' && peak(a) >= rules.conflictMin)
  ) {
    return 'conflict'
  }
  if (a.limit || b.limit) return 'discuss'
  if (doesNotApply(a) || doesNotApply(b)) return 'neutral'

  // The best way counts.
  const lowest = Math.max(...WAYS.map(([x, y]) => Math.min(base(a, x), base(b, y))))
  const bothWilling = Math.min(willing(a), willing(b)) >= rules.exploreMin
  if (bothWilling && positionsFit(a.position, b.position) === false) return 'discuss'
  if (wantSameSide(a, b, rules)) return 'discuss'
  if (lowest >= rules.strongMin) return 'strong'
  if (lowest >= rules.matchMin) return 'match'

  const lowExperience = [a, b].some(
    ({ experience }) => experience !== undefined && experience <= rules.lowExperienceMax,
  )
  if (bothWilling && lowExperience) return 'explore'
  if (
    WAYS.some(([x, y]) => gap(number(a[x]), number(b[y])) >= rules.mismatchGap) ||
    gap(a.willingness, b.willingness) >= rules.mismatchGap
  ) {
    return 'mismatch'
  }
  return 'neutral'
}
