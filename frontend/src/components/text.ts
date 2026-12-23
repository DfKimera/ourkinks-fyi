import type { Option } from '@/domain/catalogue'

export function describePoint(point: number): string {
  if (point <= 10) return 'Hyper masculine'
  if (point < 40) return 'Masculine'
  if (point <= 60) return 'Androgynous'
  return point < 90 ? 'Feminine' : 'Hyper feminine'
}

/** Uses the ID if the catalogue does not know it. */
export const labelsOf = (options: Option[], ids: string[] | undefined) =>
  (ids ?? []).map((id) => options.find((option) => option.id === id)?.label ?? id)

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : 'There was a problem. Try again.'
