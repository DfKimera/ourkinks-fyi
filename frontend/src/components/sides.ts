import { withoutSides } from '@/compare'
import type { KinkSides } from '@/domain/catalogue'
import type { KinkAnswer } from '@/domain/profile'

type Pair = readonly [giving: string, receiving: string]
interface Names {
  long: Pair
  short: Pair
  question: Pair
}
const GIVE: Names = {
  long: ['Giving', 'Receiving'],
  short: ['Giving', 'Receiving'],
  question: ['Interest in giving', 'Interest in receiving'],
}
const WORN = 'Interest on'
/** The names of the two numbers. `form` is for the owner, and `view` is for other people. */
export const SIDE_NAMES: Record<KinkSides, { form: Names; view: Names }> = {
  both: { form: GIVE, view: GIVE },
  one: { form: GIVE, view: GIVE },
  worn: {
    form: {
      long: ['On a partner', 'On me'],
      short: ['Partner', 'On me'],
      question: [`${WORN} a partner`, `${WORN} me`],
    },
    view: {
      long: ['On a partner', 'On them'],
      short: ['Partner', 'On them'],
      question: [`${WORN} a partner`, `${WORN} them`],
    },
  },
}

/** The interest numbers of an answer, with their names for other people. */
export function interestsOf(sides: KinkSides, answer: KinkAnswer) {
  if (sides === 'one') {
    const value = withoutSides(answer).interestGiving
    return [{ long: 'Interest', short: 'Interest', value }]
  }
  const { long, short } = SIDE_NAMES[sides].view
  return [
    { long: long[0], short: short[0], value: answer.interestGiving },
    { long: long[1], short: short[1], value: answer.interestReceiving },
  ]
}
