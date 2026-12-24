import type { Catalogue } from '../domain/catalogue'
import {
  isKinkAnswered,
  isSectionBlank,
  SECTION_IDS,
  type KinkAnswer,
  type Profile,
  type SectionId,
} from '../domain/profile'
import { compareBodyParts } from './bodyParts'
import {
  classifyKink,
  KINK_GROUPS,
  positionsFit,
  wantSameSide,
  withoutSides,
  type KinkGroup,
} from './kinks'
import { appliesToPartner, compareRoles, matchPresentation } from './roles'

export * from './bodyParts'
export * from './filters'
export * from './kinks'
export * from './roles'

export interface ProfileView {
  profile: Profile
  /** The profile ID, if there is one. A readable file has no ID. */
  id?: string
  /** Sections that the share does not show. */
  hidden: string[]
}

export interface KinkComparison {
  id: string
  label: string
  category: string
  a: KinkAnswer
  b: KinkAnswer
  positionsFit: boolean | null
  sameSide: boolean
  /** False if the user wants this kink only with other gender presentations. */
  presentationFitsA: boolean | null
  presentationFitsB: boolean | null
}

export interface OneSidedKink {
  id: string
  label: string
  category: string
  answeredBy: 'a' | 'b'
  answer: KinkAnswer
}

export type Availability = 'both' | 'hidden' | 'missing'

export function compareProfiles(a: ProfileView, b: ProfileView, catalogue: Catalogue) {
  const { parameters } = catalogue
  const sa = a.profile.sections
  const sb = b.profile.sections

  const availability = Object.fromEntries(
    SECTION_IDS.map((id): [SectionId, Availability] => {
      if (a.hidden.includes(id) || b.hidden.includes(id)) return [id, 'hidden']
      return [id, isSectionBlank(sa[id]) || isSectionBlank(sb[id]) ? 'missing' : 'both']
    }),
  ) as Record<SectionId, Availability>

  const pointsOf = (sections: typeof sa) =>
    sections.identity?.presentations?.map(({ point }) => point)
  const pointsA = pointsOf(sa)
  const pointsB = pointsOf(sb)

  const groups = Object.fromEntries(
    KINK_GROUPS.map((group): [KinkGroup, KinkComparison[]] => [group, []]),
  ) as Record<KinkGroup, KinkComparison[]>
  const oneSided: OneSidedKink[] = []

  if (availability.kinks !== 'hidden') {
    const answersA = sa.kinks?.answers ?? {}
    const answersB = sb.kinks?.answers ?? {}
    const order = new Map<string, { label: string; category: string }>()
    const noPosition = new Set<string>()
    const noSides = new Set<string>()
    for (const category of catalogue.categories) {
      for (const kink of category.kinks) {
        if (!kink.hasPosition) noPosition.add(kink.id)
        if (kink.sides === 'one') noSides.add(kink.id)
        order.set(kink.id, { label: kink.label, category: category.label })
      }
    }
    // The catalogue can be older than a profile. Use the label from the answer in that case.
    for (const [id, answer] of [...Object.entries(answersA), ...Object.entries(answersB)]) {
      if (!order.has(id)) order.set(id, { label: answer.label, category: 'Other' })
    }
    for (const [id, info] of order) {
      // An old answer can have a position that the kink does not use now.
      const read = (answer: KinkAnswer | undefined) => {
        if (!answer) return answer
        const known = noPosition.has(id) ? { ...answer, position: undefined } : answer
        return noSides.has(id) ? withoutSides(known) : known
      }
      const x = read(answersA[id])
      const y = read(answersB[id])
      const hasX = isKinkAnswered(x)
      const hasY = isKinkAnswered(y)
      if (hasX && hasY) {
        groups[classifyKink(x!, y!, parameters.comparison)].push({
          id,
          ...info,
          a: x!,
          b: y!,
          positionsFit: positionsFit(x!.position, y!.position),
          sameSide: wantSameSide(x!, y!, parameters.comparison),
          presentationFitsA: appliesToPartner(x!.presentations, pointsB),
          presentationFitsB: appliesToPartner(y!.presentations, pointsA),
        })
      } else if (hasX || hasY) {
        oneSided.push({ id, ...info, answeredBy: hasX ? 'a' : 'b', answer: (hasX ? x : y)! })
      }
    }
  }

  return {
    availability,
    bodyParts: availability.genitals === 'both' ? compareBodyParts(sa.genitals!, sb.genitals!) : [],
    kinks: { groups, oneSided },
    dominance: compareRoles(
      { section: sa.dominance, points: pointsA },
      { section: sb.dominance, points: pointsB },
      parameters.dominanceRoles,
    ),
    position: compareRoles(
      { section: sa.position, points: pointsA },
      { section: sb.position, points: pointsB },
      parameters.positionRoles,
    ),
    presentation: {
      aAboutB: matchPresentation(sa.presentationPreference, pointsB),
      bAboutA: matchPresentation(sb.presentationPreference, pointsA),
    },
  }
}

export type Comparison = ReturnType<typeof compareProfiles>
