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

const interest = (answer: KinkAnswer): Level =>
  answer.interest === 'na' ? undefined : answer.interest

const present = (...values: Level[]) => values.filter((value) => value !== undefined)

/** The highest of interest and willingness. */
const peak = (answer: KinkAnswer) => Math.max(-1, ...present(interest(answer), answer.willingness))

/** The lowest of interest and willingness, or -1 if there is no answer. */
function base(answer: KinkAnswer): number {
  const values = present(interest(answer), answer.willingness)
  return values.length ? Math.min(...values) : -1
}

const willing = (answer: KinkAnswer) => answer.willingness ?? interest(answer) ?? -1

const gap = (a: Level, b: Level) => (a === undefined || b === undefined ? 0 : Math.abs(a - b))

/** Tells if two positions go together. The result is null if there is not enough information. */
export function positionsFit(a: KinkAnswer['position'], b: KinkAnswer['position']): boolean | null {
  const known = ['top', 'bottom', 'both']
  if (!a || !b || !known.includes(a) || !known.includes(b)) return null
  return a === 'both' || b === 'both' || a !== b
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
  if (a.interest === 'na' || b.interest === 'na') return 'neutral'

  const lowest = Math.min(base(a), base(b))
  const bothWilling = Math.min(willing(a), willing(b)) >= rules.exploreMin
  if (bothWilling && positionsFit(a.position, b.position) === false) return 'discuss'
  if (lowest >= rules.strongMin) return 'strong'
  if (lowest >= rules.matchMin) return 'match'

  const lowExperience = [a, b].some(
    ({ experience }) => experience !== undefined && experience <= rules.lowExperienceMax,
  )
  if (bothWilling && lowExperience) return 'explore'
  if (
    gap(interest(a), interest(b)) >= rules.mismatchGap ||
    gap(a.willingness, b.willingness) >= rules.mismatchGap
  ) {
    return 'mismatch'
  }
  return 'neutral'
}
