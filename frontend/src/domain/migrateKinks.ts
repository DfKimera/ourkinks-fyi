import { JOINED_KINKS, JOINED_LABELS } from './joinedKinks'

type Raw = Record<string, unknown>
/** An answer in version 1. The data is not checked yet, so all fields can have wrong values. */
type Old = Raw & { label?: unknown; interest?: unknown; position?: unknown; limit?: unknown }

const isObject = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** The position tells which interest it was. Without a position, the interest is for both. */
function splitInterest({ interest, ...answer }: Old): Raw {
  if (interest === undefined) return answer
  return {
    ...answer,
    ...(answer.position === 'bottom' ? {} : { interestGiving: interest }),
    ...(answer.position === 'top' ? {} : { interestReceiving: interest }),
  }
}

const highest = (values: unknown[]) => {
  const numbers = values.filter((value) => typeof value === 'number')
  return numbers.length ? Math.max(...numbers) : values.find((value) => value !== undefined)
}

const liked = (answer: Raw) =>
  answer.limit === undefined &&
  [answer.interestGiving, answer.interestReceiving, answer.willingness].some(
    (value) => typeof value === 'number' && value > 0,
  )

const LIMIT_TEXT: Record<string, string> = { hard: 'Hard limit', soft: 'Soft limit' }

/**
 * Joins the answers of old kinks in one answer. A limit must not get lost: if only some of the
 * answers are limits, the new answer is a soft limit, and the notes tell which ones.
 */
function join(parts: { variant: string; answer: Raw }[]): Raw {
  const answers = parts.map((part) => part.answer)
  const limits = answers.map((answer) => answer.limit).filter((limit) => limit !== undefined)
  const allLimits = limits.length === answers.length
  const scores = allLimits ? answers : answers.filter((answer) => answer.limit !== 'hard')
  const score = (key: string) => highest(scores.map((answer) => answer[key]))

  const positions = [...new Set(answers.map((a) => a.position).filter((p) => p !== undefined))]
  const partners = answers.map((answer) => answer.presentations)
  const notes = parts.flatMap(({ answer }) => {
    const limit = allLimits ? undefined : LIMIT_TEXT[String(answer.limit)]
    const text = [limit, answer.notes].filter((item) => typeof item === 'string' && item.trim())
    return text.length ? [`${answer.label}: ${text.join('. ')}`] : []
  })

  const joined: Raw = {
    interestGiving: score('interestGiving'),
    interestReceiving: score('interestReceiving'),
    experience: highest(answers.map((answer) => answer.experience)),
    willingness: score('willingness'),
    limit: limits.length ? (allLimits && limits.includes('hard') ? 'hard' : 'soft') : undefined,
    position: positions.length > 1 ? 'both' : positions[0],
    // No choice means all partners.
    presentations: partners.every((list) => Array.isArray(list) && list.length)
      ? [...new Set(partners.flat())]
      : undefined,
    variants: parts.filter((part) => liked(part.answer)).map((part) => part.variant),
    notes: notes.join('\n') || undefined,
  }
  return Object.fromEntries(Object.entries(joined).filter(([, value]) => value !== undefined))
}

/** Joins the answers of two kinks that are now one kink without types. */
export function joinAnswers(answers: Raw[]): Raw {
  const joined = join(answers.map((answer) => ({ variant: '', answer })))
  delete joined.variants
  return joined
}

/** Version 1 to 2: interest has two sides, and some kinks are now one kink with types. */
export function splitInterestAndJoinKinks(profile: Raw): Raw {
  const sections = profile.sections
  if (!isObject(sections) || !isObject(sections.kinks) || !isObject(sections.kinks.answers)) {
    return profile
  }
  const answers: Raw = {}
  const joined = new Map<string, { variant: string; answer: Raw }[]>()
  for (const [id, old] of Object.entries(sections.kinks.answers)) {
    const answer = isObject(old) ? splitInterest(old) : old
    const target = Object.hasOwn(JOINED_KINKS, id) ? JOINED_KINKS[id] : undefined
    if (!target || !isObject(answer)) {
      answers[id] = answer
      continue
    }
    const [kink, variant] = target
    joined.set(kink, [...(joined.get(kink) ?? []), { variant, answer }])
  }
  for (const [kink, parts] of joined) {
    answers[kink] = { label: JOINED_LABELS[kink] ?? kink, ...join(parts) }
  }
  return { ...profile, sections: { ...sections, kinks: { ...sections.kinks, answers } } }
}
