import { z } from 'zod'
import { BODY_LEVELS } from './body'

export const KINK_SIDES = ['both', 'worn', 'one'] as const
export type KinkSides = (typeof KINK_SIDES)[number]

const image = z.looseObject({
  /** A path on this site. The application does not load images from other sites. */
  src: z.string().regex(/^\/kinks\/[a-z0-9-]+\.webp$/),
  alt: z.string(),
  credit: z.string(),
  license: z.string(),
  source: z.string().regex(/^https:\/\//),
})
const option = z.looseObject({ id: z.string(), label: z.string() })
const role = option.extend({ value: z.number() })
const scale = z.array(z.looseObject({ value: z.number(), label: z.string(), color: z.string() }))

export const catalogueSchema = z.looseObject({
  version: z.number().int(),
  publishedAt: z.string(),
  categories: z.array(
    z.looseObject({
      id: z.string(),
      label: z.string(),
      description: z.string().nullable(),
      kinks: z.array(
        z.looseObject({
          id: z.string(),
          label: z.string(),
          description: z.string().nullable(),
          aliases: z.array(z.string()),
          archived: z.boolean(),
          // A catalogue from before version 2 does not have these fields.
          group: z.string().nullable().default(null),
          explanation: z.string().nullable().default(null),
          hasPosition: z.boolean().default(true),
          /** `one`: no sides. `worn`: on the user or on a partner. A later value is `both`. */
          sides: z.enum(KINK_SIDES).catch('both'),
          variants: z.array(option).default([]),
          image: image.nullable().default(null),
        }),
      ),
    }),
  ),
  parameters: z.looseObject({
    genders: z.array(option),
    orientations: z.array(option),
    presentations: z.array(option),
    dominanceRoles: z.array(role),
    positionRoles: z.array(role),
    kinkPositions: z.array(option),
    limits: z.array(option),
    scales: z.looseObject({ interest: scale, experience: scale, willingness: scale }),
    bodyLevels: z.array(
      option.extend({ id: z.enum(BODY_LEVELS), painLabel: z.string(), color: z.string() }),
    ),
    comparison: z.looseObject({
      conflictMin: z.number(),
      strongMin: z.number(),
      matchMin: z.number(),
      exploreMin: z.number(),
      lowExperienceMax: z.number(),
      mismatchGap: z.number(),
    }),
  }),
})

export type Catalogue = z.infer<typeof catalogueSchema>
export type Category = Catalogue['categories'][number]
export type Kink = Category['kinks'][number]
export type Option = z.infer<typeof option>
export type Role = z.infer<typeof role>
export type ScaleStep = z.infer<typeof scale>[number]
export type ScaleId = 'interest' | 'experience' | 'willingness'
export type ComparisonRules = Catalogue['parameters']['comparison']

const simplify = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** Tells if the label, aliases, types or category contain all the words. A blank text is always true. */
export function matchesSearch(kink: Kink, category: Category, query: string): boolean {
  const words = simplify(query).split(' ').filter(Boolean)
  if (!words.length) return true
  const names = [kink.label, ...kink.aliases, ...kink.variants.map((variant) => variant.label)]
  const haystack = simplify([...names, category.label].join(' '))
  return words.every((word) => haystack.includes(word))
}

export function searchKinks(
  catalogue: Catalogue,
  query: string,
): { kink: Kink; category: Category }[] {
  if (!simplify(query)) return []
  return catalogue.categories.flatMap((category) =>
    category.kinks
      .filter((kink) => !kink.archived && matchesSearch(kink, category, query))
      .map((kink) => ({ kink, category })),
  )
}

/** A place is a category ID, or a category ID and a group: `id/group`. Blank is all. */
export const isInSection = (kink: Kink, category: Category, place: string) =>
  !place || place === category.id || place === `${category.id}/${kink.group ?? ''}`

/** A kink that is in a profile but not in the catalogue, because the catalogue is older. */
export const unknownKink = (id: string, label: string): Kink => ({
  id,
  label,
  description: null,
  aliases: [],
  archived: false,
  group: null,
  explanation: null,
  hasPosition: true,
  sides: 'both',
  variants: [],
  image: null,
})

export interface KinkSection {
  id: string
  label: string
  groups: { label: string | null; kinks: Kink[] }[]
  count: number
}

/** Puts the kinks that pass the test in categories and groups. Blank ones are not in the result. */
export function groupKinks(
  catalogue: Catalogue,
  test: (kink: Kink, category: Category) => boolean,
) {
  return catalogue.categories.flatMap((category): KinkSection[] => {
    const groups: KinkSection['groups'] = []
    let count = 0
    for (const kink of category.kinks) {
      if (!test(kink, category)) continue
      let group = groups.find((item) => item.label === kink.group)
      if (!group) groups.push((group = { label: kink.group, kinks: [] }))
      group.kinks.push(kink)
      count++
    }
    return count ? [{ id: category.id, label: category.label, groups, count }] : []
  })
}

/** Categories that have kinks to answer. */
export const activeCategories = (catalogue: Catalogue) =>
  catalogue.categories.filter((category) => category.kinks.some((kink) => !kink.archived))

export function findKink(catalogue: Catalogue, id: string) {
  for (const category of catalogue.categories) {
    const kink = category.kinks.find((item) => item.id === id)
    if (kink) return { kink, category }
  }
  return undefined
}
