import type { Role } from '../domain/catalogue'
import type { Range, RoleSection, Sections } from '../domain/profile'

const PRESENTATIONS = ['masculine', 'feminine', 'androgynous'] as const
export type PresentationId = (typeof PRESENTATIONS)[number]

/** Changes a point in the spectrum to a presentation. 40 to 60 is androgynous. */
export function presentationOf(point: number): PresentationId {
  if (point < 40) return 'masculine'
  return point > 60 ? 'feminine' : 'androgynous'
}

/** Tells if a choice applies to a partner. An empty choice, or a choice of all, applies to all. Null means unknown. */
export function appliesToPartner(choice: string[] | undefined, points: number[] | undefined) {
  if (!choice?.length || PRESENTATIONS.every((id) => choice.includes(id))) return true
  if (!points?.length) return null
  return points.some((point) => choice.includes(presentationOf(point)))
}

export type RoleFit = 'complementary' | 'flexible' | 'same'

export interface RolePair {
  a: Role
  b: Role
  fit: RoleFit
  /** One of the users did not give a gender presentation, but a role needs it. */
  uncertain: boolean
}

const fitOf = (a: number, b: number): RoleFit =>
  a * b < 0 ? 'complementary' : a === 0 || b === 0 ? 'flexible' : 'same'

const ORDER: RoleFit[] = ['complementary', 'flexible', 'same']

/** Compares all roles that apply to the other person. The best pairs are first. */
export function compareRoles(
  a: { section?: RoleSection; points?: number[] },
  b: { section?: RoleSection; points?: number[] },
  roles: Role[],
): RolePair[] {
  const usable = (self: typeof a, partner: typeof a) =>
    roles.flatMap((role) => {
      const choice = self.section?.roles?.[role.id]
      if (!choice) return []
      const applies = appliesToPartner(choice.appliesTo, partner.points)
      return applies === false ? [] : [{ role, uncertain: applies === null }]
    })
  const right = usable(b, a)
  return usable(a, b)
    .flatMap((x) =>
      right.map((y) => ({
        a: x.role,
        b: y.role,
        fit: fitOf(x.role.value, y.role.value),
        uncertain: x.uncertain || y.uncertain,
      })),
    )
    .sort((x, y) => ORDER.indexOf(x.fit) - ORDER.indexOf(y.fit))
}

export const PREFERENCE_LEVELS = ['notAccepted', 'preferred', 'accepted', 'willing'] as const
export type PreferenceLevel = (typeof PREFERENCE_LEVELS)[number]

/** Finds how a person feels about each point where the partner is. "Not accepted" wins. */
export function matchPresentation(
  preference: Sections['presentationPreference'],
  points: number[] | undefined,
): { point: number; level: PreferenceLevel | null }[] {
  const contains = (ranges: Range[] | undefined, point: number) =>
    (ranges ?? []).some(
      ({ from, to }) => point >= Math.min(from, to) && point <= Math.max(from, to),
    )
  return (points ?? []).map((point) => ({
    point,
    level: PREFERENCE_LEVELS.find((level) => contains(preference?.[level], point)) ?? null,
  }))
}
