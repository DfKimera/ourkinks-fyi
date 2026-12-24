import { GENITAL_PARTS, type GenitalPart } from '../domain/genitals'
import type { Genitals } from '../domain/profile'

export interface BodyPartNote {
  part: GenitalPart
  /** The person who told how they feel about this part of a partner. The other person has it. */
  who: 'a' | 'b'
  answer: 'no' | 'maybe' | 'yes'
  /** Tells how the other person feels about their own part. */
  comfort?: 'comfortable' | 'uncomfortable' | 'unsure'
  /** The two people must talk about this. It is not a conflict. */
  discuss: boolean
}

/**
 * Compares how each person feels about a part of a partner with what the other person has. Nobody
 * tells if they have an anus, so that part needs an answer about comfort.
 */
export function compareBodyParts(a: Genitals, b: Genitals): BodyPartNote[] {
  const read = (who: 'a' | 'b', self: Genitals, partner: Genitals) =>
    GENITAL_PARTS.flatMap((part): BodyPartNote[] => {
      const answer = self.partners?.[part]
      const own = partner.parts?.[part]
      const comfort = own?.comfort
      if (!answer || !own || (part === 'anus' && !comfort)) return []
      // Both do not want it, so there is nothing to talk about.
      if (answer === 'no' && comfort === 'uncomfortable') return []
      const discuss = answer !== 'yes' || comfort === 'uncomfortable' || comfort === 'unsure'
      return [{ part, who, answer, comfort, discuss }]
    })
  return [...read('a', a, b), ...read('b', b, a)].sort(
    (x, y) => Number(y.discuss) - Number(x.discuss),
  )
}
