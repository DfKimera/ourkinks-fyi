import { TWO_SIDED } from './body'
import { joinAnswers } from './migrateKinks'
import { toStop } from './spectrum'

type Raw = Record<string, unknown>
/** The data is not checked yet, so all fields can have wrong values. Those stay for the check. */
const isObject = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const stop = (value: unknown) =>
  typeof value === 'number' && value >= 0 && value <= 100 ? toStop(value) : value
const each = (value: unknown, change: (item: unknown) => unknown) =>
  Array.isArray(value) ? value.map(change) : value

/** Changes one field of an object, if the object and the field are there. */
function edit(parent: Raw, key: string, change: (value: never) => unknown): Raw {
  if (parent[key] === undefined) return parent
  const { [key]: old, ...rest } = parent
  const value = change(old as never)
  return value === undefined ? rest : { ...rest, [key]: value }
}
const within = (change: (value: Raw) => Raw) => (value: unknown) =>
  isObject(value) ? change(value) : value

const ALL_PARTNERS = ['masculine', 'feminine', 'androgynous']
/** To select all partners is now the same as no selection. */
const partners = (value: unknown) =>
  Array.isArray(value) && ALL_PARTNERS.every((id) => value.includes(id)) ? [] : value

const roles = within((section) =>
  edit(
    section,
    'roles',
    within((all) =>
      Object.fromEntries(
        Object.entries(all).map(([id, role]) => [
          id,
          within((value) => edit(value, 'appliesTo', partners))(role),
        ]),
      ),
    ),
  ),
)

/** The front and the back of the body were one answer before. */
const bodyMap = within((map) =>
  edit(
    map,
    'segments',
    within((segments) => ({
      ...segments,
      ...Object.fromEntries(
        TWO_SIDED.filter((id) => segments[id] !== undefined).map((id) => [
          `${id}-back`,
          segments[id],
        ]),
      ),
    })),
  ),
)

const SIZES = { small: 'Small', medium: 'Medium', large: 'Large' } as const
function plugs(answer: Raw): Raw {
  const { variants, ...rest } = answer
  if (!Array.isArray(variants)) return answer
  const sizes = Object.entries(SIZES).flatMap(([id, label]) => (variants.includes(id) ? label : []))
  if (!sizes.length) return rest
  const notes = typeof rest.notes === 'string' && rest.notes.trim() ? [rest.notes] : []
  return { ...rest, notes: [`Sizes: ${sizes.join(', ')}`, ...notes].join('\n') }
}

const kinks = within((section) =>
  edit(
    section,
    'answers',
    within((old) => {
      const answers = { ...old }
      if (isObject(answers['butt-plugs'])) answers['butt-plugs'] = plugs(answers['butt-plugs'])
      const parts = [answers['swallowing-semen'], answers['cum-drinking']].filter(isObject)
      if (parts.length && isObject(answers['cum-drinking'])) {
        const joined = parts.length > 1 ? joinAnswers(parts) : parts[0]
        answers['swallowing-semen'] = { ...joined, label: 'Swallowing / Drinking Semen' }
        delete answers['cum-drinking']
      }
      return answers
    }),
  ),
)

const genitals = within((section) =>
  edit(
    section,
    'parts',
    within((parts) =>
      edit(parts, 'anus', (anus: unknown) => {
        if (!isObject(anus)) return anus
        // The page does not ask for this now. Without the comfort, there is no answer.
        const rest = { ...anus }
        delete rest.origin
        return Object.keys(rest).length ? rest : undefined
      }),
    ),
  ),
)

const CHANGES: Record<string, (section: never) => unknown> = {
  identity: within((section) =>
    edit(section, 'presentations', (points: unknown) =>
      each(points, (point) => ({ point: stop(point) })),
    ),
  ),
  genitals,
  presentationPreference: within((section) =>
    ['preferred', 'accepted', 'willing', 'notAccepted'].reduce(
      (result, key) =>
        edit(result, key, (ranges: unknown) =>
          each(
            ranges,
            within((range) => edit(edit(range, 'from', stop), 'to', stop)),
          ),
        ),
      section,
    ),
  ),
  dominance: roles,
  position: roles,
  kinks,
  touchMap: bodyMap,
  painMap: bodyMap,
}

/** Version 2 to 3. `docs/profile-format.md` has the list of changes. */
export function changeDetails(profile: Raw): Raw {
  if (!isObject(profile.sections)) return profile
  const sections = Object.entries(CHANGES).reduce(
    (result, [id, change]) => edit(result, id, change),
    profile.sections,
  )
  return { ...profile, sections }
}
