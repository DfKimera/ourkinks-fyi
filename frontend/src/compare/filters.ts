import type { ComparisonRules } from '../domain/catalogue'
import type { KinkAnswer } from '../domain/profile'
import { topInterest } from './kinks'

export const KINK_FILTERS = ['favorites', 'likes', 'try', 'dislikes'] as const
export type KinkFilter = (typeof KINK_FILTERS)[number]

/** From this interest, the scale says "I like it". */
const LIKE_MIN = 2

/**
 * Tells if an answer goes with a quick filter. One answer can go with more than one filter.
 * A hard limit is always a dislike.
 */
export function passesFilter(answer: KinkAnswer, filter: KinkFilter, rules: ComparisonRules) {
  const interest = topInterest(answer)
  const { experience, willingness } = answer
  if (filter === 'dislikes') {
    return answer.limit !== undefined || Math.max(interest ?? -1, willingness ?? -1) === 0
  }
  if (answer.limit === 'hard') return false
  if (filter === 'favorites') return (interest ?? 0) >= rules.strongMin
  if (filter === 'likes') return (interest ?? 0) >= LIKE_MIN
  // The user wants it, and has little or no experience.
  return (willingness ?? 0) >= rules.matchMin && (experience ?? 0) <= rules.lowExperienceMax
}
