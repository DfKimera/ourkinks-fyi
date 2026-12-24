import { z } from 'zod'
import { defaultPicture, isPicture } from './avatar'

const item = z.looseObject({
  kind: z.enum(['owner', 'share', 'comparison']),
  /** The fragment of the link, without "#". It contains the key. */
  link: z.string(),
  name: z.string(),
  openedAt: z.string(),
  /** The IDs of the kinks that the reader wants to talk about. */
  marks: z.array(z.string()).optional(),
  /** The animal pictures of the profiles, in the order of the link. */
  pictures: z.array(z.string()).optional(),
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

/** A new item keeps the marks of the old item. */
function mergeMarks(old: SavedItem | undefined, next: SavedItem): SavedItem {
  const marks = [...new Set([...(old?.marks ?? []), ...(next.marks ?? [])])]
  return marks.length ? { ...next, marks } : next
}

export const setMarks = (items: SavedItem[], link: string, marks: string[]) =>
  items.map((item) => (isSameItem(item.link, link) ? { ...item, marks } : item))

/** Adds items. A new item replaces the old item with the same link. The latest item is first. */
export const addItems = (items: SavedItem[], added: SavedItem[]) =>
  added
    .reduce((list, next) => {
      const old = list.find((item) => isSameItem(item.link, next.link))
      return [...removeItem(list, next.link), mergeMarks(old, next)]
    }, items)
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt))

/** The IDs of the profiles in a link. A comparison has two. */
export const profileIdsOf = (link: string) =>
  link.split('~').flatMap((part) => part.split('.')[1] ?? [])

/** The share links in an item that still have their key. */
const isLive = (part: string) => part.split('.').length === 4
export const liveShares = ({ kind, link }: SavedItem) =>
  kind === 'owner' ? [] : link.split('~').filter(isLive)

/** Tells if a share link of the item stopped working. The item then has no key for it. */
export const isGone = (item: SavedItem) =>
  item.kind !== 'owner' && !item.link.split('~').every(isLive)

/**
 * Deletes the key of a share link that stopped working, and the marks. The name and the picture
 * stay until the reader removes the item. A comparison keeps the key of the other profile.
 */
export const markGone = (items: SavedItem[], share: string): SavedItem[] =>
  items.map((item) => {
    if (!liveShares(item).includes(share)) return item
    const rest = { ...item }
    delete rest.marks
    const parts = item.link.split('~')
    const withoutKey = share.split('.').slice(0, 3).join('.')
    return { ...rest, link: parts.map((part) => (part === share ? withoutKey : part)).join('~') }
  })

/** The picture of a profile from the first item that has it. The latest item must be first. */
export function pictureIn(items: SavedItem[], profileId: string): string {
  for (const { link, pictures } of items) {
    const picture = pictures?.[profileIdsOf(link).indexOf(profileId)]
    if (isPicture(picture)) return picture
  }
  return defaultPicture(profileId)
}

/** Removes a deleted profile, its share links and its comparisons. */
export const removeProfileItems = (items: SavedItem[], profileId: string) =>
  items.filter(({ link }) => !profileIdsOf(link).includes(profileId))
