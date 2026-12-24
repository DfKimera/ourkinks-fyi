import { z } from 'zod'

const item = z.looseObject({
  kind: z.enum(['owner', 'share', 'comparison']),
  /** The fragment of the link, without "#". It contains the key. */
  link: z.string(),
  name: z.string(),
  openedAt: z.string(),
})
export type SavedItem = z.infer<typeof item>
export const savedItemsSchema = z.array(item)

export const savedStateSchema = z.discriminatedUnion('mode', [
  z.looseObject({ v: z.literal(1), mode: z.literal('off') }),
  z.looseObject({ v: z.literal(1), mode: z.literal('open'), items: savedItemsSchema }),
  z.looseObject({
    v: z.literal(1),
    mode: z.literal('password'),
    iterations: z.number().int().positive(),
    salt: z.string(),
    blob: z.string(),
  }),
])
export type SavedState = z.infer<typeof savedStateSchema>

const PATHS = { owner: '/manage', share: '/s', comparison: '/compare' } as const
export const savedPath = ({ kind, link }: SavedItem) => ({ path: PATHS[kind], hash: `#${link}` })

/** The order of the two profiles in a comparison does not matter. */
const identity = (link: string) => link.split('~').sort().join('~')
export const isSameItem = (a: string, b: string) => identity(a) === identity(b)

export const removeItem = (items: SavedItem[], link: string) =>
  items.filter((other) => !isSameItem(other.link, link))

/** Adds items. A new item replaces the old item with the same link. The latest item is first. */
export const addItems = (items: SavedItem[], added: SavedItem[]) =>
  added
    .reduce((list, next) => [...removeItem(list, next.link), next], items)
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt))

/** The IDs of the profiles in a link. A comparison has two. */
export const profileIdsOf = (link: string) =>
  link.split('~').flatMap((part) => part.split('.')[1] ?? [])

/** Removes a deleted profile, its share links and its comparisons. */
export const removeProfileItems = (items: SavedItem[], profileId: string) =>
  items.filter(({ link }) => !profileIdsOf(link).includes(profileId))
