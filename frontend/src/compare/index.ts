import type { Catalogue } from '../domain/catalogue'
import {
  isBlank,
  isKinkAnswered,
  SECTION_IDS,
  type KinkAnswer,
  type Profile,
  type SectionId,
} from '../domain/profile'
import { classifyKink, KINK_GROUPS, positionsFit, type KinkGroup } from './kinks'
import { appliesToPartner, compareRoles, matchPresentation } from './roles'

export * from './kinks'
export * from './roles'

export interface ProfileView {
  profile: Profile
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
      const answered = (section: unknown) => {
        const roles = (section as { roles?: object } | undefined)?.roles
        return Object.keys(roles ?? {}).length > 0 || !isBlank(section)
      }
      return [id, answered(sa[id]) && answered(sb[id]) ? 'both' : 'missing']
    }),
  ) as Record<SectionId, Availability>

  const groups = Object.fromEntries(
    KINK_GROUPS.map((group): [KinkGroup, KinkComparison[]] => [group, []]),
  ) as Record<KinkGroup, KinkComparison[]>
  const oneSided: OneSidedKink[] = []

  if (availability.kinks !== 'hidden') {
    const answersA = sa.kinks?.answers ?? {}
    const answersB = sb.kinks?.answers ?? {}
    const order = new Map<string, { label: string; category: string }>()
    for (const category of catalogue.categories) {
      for (const kink of category.kinks) {
        order.set(kink.id, { label: kink.label, category: category.label })
      }
    }
    // The catalogue can be older than a profile. Use the label from the answer in that case.
    for (const [id, answer] of [...Object.entries(answersA), ...Object.entries(answersB)]) {
      if (!order.has(id)) order.set(id, { label: answer.label, category: 'Other' })
    }
    for (const [id, info] of order) {
      const x = answersA[id]
      const y = answersB[id]
      const hasX = isKinkAnswered(x)
      const hasY = isKinkAnswered(y)
      if (hasX && hasY) {
        groups[classifyKink(x!, y!, parameters.comparison)].push({
          id,
          ...info,
          a: x!,
          b: y!,
          positionsFit: positionsFit(x!.position, y!.position),
          presentationFitsA: appliesToPartner(x!.presentations, sb.identity?.presentations),
          presentationFitsB: appliesToPartner(y!.presentations, sa.identity?.presentations),
        })
      } else if (hasX || hasY) {
        oneSided.push({ id, ...info, answeredBy: hasX ? 'a' : 'b', answer: (hasX ? x : y)! })
      }
    }
  }

  const pointsA = sa.identity?.presentations
  const pointsB = sb.identity?.presentations
  return {
    availability,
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
