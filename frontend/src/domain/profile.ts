import { z } from 'zod'
import { isPicture } from './avatar'
import { BODY_LEVELS, BODY_VIEWS } from './body'
import { GENITAL_COMFORTS, GENITAL_ORIGINS, PARTNER_ANSWERS } from './genitals'

// Zod must not compile code at run time, because the CSP does not permit it.
z.config({ jitless: true })

export const SCHEMA_VERSION = 3
export const PROFILE_FORMAT = 'ourkinks-profile'

// Loose objects keep fields that this version does not know.
const comments = z.string().optional()
const range = z.looseObject({ from: z.number().min(0).max(100), to: z.number().min(0).max(100) })
const presentation = z.looseObject({
  point: z.number().min(0).max(100),
  /** Some people have a different name for each presentation. */
  name: z.string().optional(),
})
const ranges = z.array(range).optional()
const score = z.number().int().min(0).max(5).optional()
const text = z.looseObject({ text: z.string().optional() })
const health = text.extend({ checks: z.array(z.string()).optional() })
const roles = z.looseObject({
  roles: z.record(z.string(), z.looseObject({ appliesTo: z.array(z.string()) })).optional(),
  comments,
})
const interest = z.union([z.number().int().min(0).max(5), z.literal('na')]).optional()
const kinkAnswer = z.looseObject({
  label: z.string(),
  /** To do it to, or for, another person. */
  interestGiving: interest,
  /** To have it done to you. */
  interestReceiving: interest,
  experience: score,
  willingness: score,
  limit: z.enum(['soft', 'hard']).optional(),
  position: z.enum(['top', 'bottom', 'both', 'unsure', 'neither', 'na']).optional(),
  presentations: z.array(z.string()).optional(),
  /** The types that the user likes, if the kink has types. */
  variants: z.array(z.string()).optional(),
  notes: z.string().optional(),
})
const fraction = z.number().min(0).max(1)
const stroke = z.looseObject({
  view: z.enum(BODY_VIEWS),
  level: z.enum(BODY_LEVELS),
  width: fraction,
  points: z.array(fraction),
})
const bodyMap = z.looseObject({
  segments: z.record(z.string(), z.enum(BODY_LEVELS)).optional(),
  strokes: z.array(stroke).optional(),
  comments,
})
const genital = z
  .looseObject({
    origin: z.enum(GENITAL_ORIGINS).optional(),
    comfort: z.enum(GENITAL_COMFORTS).optional(),
  })
  .optional()
const partnerAnswer = z.enum(PARTNER_ANSWERS).optional()
const genitals = z.looseObject({
  parts: z.looseObject({ penis: genital, vagina: genital, anus: genital }).optional(),
  partners: z
    .looseObject({ penis: partnerAnswer, vagina: partnerAnswer, anus: partnerAnswer })
    .optional(),
})
const handle = z.string().optional()
const socials = z.looseObject({
  fetlife: handle,
  bluesky: handle,
  barq: handle,
  telegram: handle,
  signal: handle,
  discord: handle,
  website: handle,
})

export const sectionSchemas = {
  identity: z.looseObject({
    alias: z.string().optional(),
    genders: z.array(z.string()).optional(),
    /** The words of the user for the option `other`. */
    customGender: z.string().optional(),
    presentations: z.array(presentation).optional(),
    comments,
  }),
  orientation: z.looseObject({
    orientations: z.array(z.string()).optional(),
    customOrientation: z.string().optional(),
    comments,
  }),
  genitals,
  presentationPreference: z.looseObject({
    preferred: ranges,
    accepted: ranges,
    willing: ranges,
    notAccepted: ranges,
    comments,
  }),
  dominance: roles,
  position: roles,
  kinks: z.looseObject({ answers: z.record(z.string(), kinkAnswer).optional() }),
  touchMap: bodyMap,
  painMap: bodyMap,
  safety: health.extend({ stiTesting: z.string().optional() }),
  aftercare: text,
  medical: health,
  triggers: text,
  socials,
} as const

export type SectionId = keyof typeof sectionSchemas
export const SECTION_IDS = Object.keys(sectionSchemas) as SectionId[]

export const profileSchema = z.looseObject({
  format: z.literal(PROFILE_FORMAT),
  schemaVersion: z.number().int().min(1),
  /** The animal picture. It is not in a section, so that all links show it. */
  picture: z.string().refine(isPicture).optional().catch(undefined),
  sections: z.looseObject(sectionSchemas).partial(),
})

export type Profile = z.infer<typeof profileSchema>
export type Sections = Profile['sections']
export type KinkAnswer = z.infer<typeof kinkAnswer>
export type Presentation = z.infer<typeof presentation>
export type Range = z.infer<typeof range>
export type Stroke = z.infer<typeof stroke>
export type BodyMap = z.infer<typeof bodyMap>
export type RoleSection = z.infer<typeof roles>
export type Socials = z.infer<typeof socials>
export type Genitals = z.infer<typeof genitals>

export function emptyProfile(): Profile {
  return { format: PROFILE_FORMAT, schemaVersion: SCHEMA_VERSION, sections: {} }
}

/** Tells if a value has no answers in it. Zero is an answer. */
export function isBlank(value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === 'object') return Object.values(value).every(isBlank)
  return false
}

/** Tells if a kink has an answer. The label alone is not an answer. */
export function isKinkAnswered(answer: KinkAnswer | undefined): boolean {
  if (!answer) return false
  return Object.entries(answer).some(([key, value]) => key !== 'label' && !isBlank(value))
}

/** Tells if a section has no answers. A role or a body part without details is an answer. */
export function isSectionBlank(section: unknown): boolean {
  const { roles, parts, ...rest } = (section ?? {}) as { roles?: object; parts?: object }
  return !Object.keys(roles ?? {}).length && !Object.keys(parts ?? {}).length && isBlank(rest)
}

/** Removes sections and kinks that have no answers. */
export function pruneProfile(profile: Profile): Profile {
  const sections: Record<string, unknown> = {}
  for (const [id, section] of Object.entries(profile.sections)) {
    if (id === 'kinks') {
      const kinks = section as NonNullable<Sections['kinks']>
      const answers = Object.fromEntries(
        Object.entries(kinks.answers ?? {}).filter(([, answer]) => isKinkAnswered(answer)),
      )
      const pruned = { ...kinks, answers }
      if (!isBlank(pruned)) sections[id] = pruned
    } else if (!isSectionBlank(section)) {
      sections[id] = section
    }
  }
  return { ...profile, sections: sections as Sections }
}
