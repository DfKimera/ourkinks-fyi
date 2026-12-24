import type { Option } from '@/domain/catalogue'

/** The option that also accepts the words of the user. */
export const OTHER = 'other'

/** The labels, with the words of the user in place of “Other”. */
export const labelsWithCustom = (
  options: Option[],
  ids: string[] | undefined,
  custom: string | undefined,
) => (ids ?? []).map((id) => (id === OTHER && custom?.trim()) || labelsOf(options, [id])[0]!)

/** Uses the ID if the catalogue does not know it. */
export const labelsOf = (options: Option[], ids: string[] | undefined) =>
  (ids ?? []).map((id) => options.find((option) => option.id === id)?.label ?? id)

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'There was a problem. Try again.'
