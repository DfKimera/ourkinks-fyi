import { z } from 'zod'
import { BODY_LEVELS } from './body'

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

/** Finds kinks where the label, aliases or category contain all the words. */
export function searchKinks(
  catalogue: Catalogue,
  query: string,
): { kink: Kink; category: Category }[] {
  const words = simplify(query).split(' ').filter(Boolean)
  if (words.length === 0) return []
  return catalogue.categories.flatMap((category) =>
    category.kinks
      .filter((kink) => {
        const haystack = simplify([kink.label, ...kink.aliases, category.label].join(' '))
        return !kink.archived && words.every((word) => haystack.includes(word))
      })
      .map((kink) => ({ kink, category })),
  )
}

export function findKink(catalogue: Catalogue, id: string) {
  for (const category of catalogue.categories) {
    const kink = category.kinks.find((item) => item.id === id)
    if (kink) return { kink, category }
  }
  return undefined
}
