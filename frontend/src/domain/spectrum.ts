/**
 * The gender presentation spectrum, from 0 (hyper masculine) to 100 (hyper feminine). It has five
 * names of the same width, and each name has three stops.
 */
export const SPECTRUM_NAMES = [
  'Hyper masculine',
  'Masculine',
  'Androgynous',
  'Feminine',
  'Hyper feminine',
] as const
const PER_NAME = 3
export const LAST_STOP = SPECTRUM_NAMES.length * PER_NAME - 1

export const pointOf = (stop: number) => Math.round((stop * 100) / LAST_STOP)
export const stopOf = (point: number) => Math.round((point * LAST_STOP) / 100)
export const describePoint = (point: number): string =>
  SPECTRUM_NAMES[Math.floor(stopOf(point) / PER_NAME)]!
export function describeRange({ from, to }: { from: number; to: number }): string {
  const [first, last] = [describePoint(from), describePoint(to)]
  return first === last ? first : `${first} to ${last.toLowerCase()}`
}
/** The places between two names, as a percentage. */
export const NAME_BORDERS = SPECTRUM_NAMES.slice(1).map(
  (_, i) => (((i + 1) * PER_NAME - 0.5) * 100) / LAST_STOP,
)

/** The first and last numbers of each name before version 3 of the profile format. */
const OLD_NAMES = [
  [0, 10],
  [11, 39],
  [40, 60],
  [61, 89],
  [90, 100],
] as const

/** Moves an old point to a stop with the same name. The order of points does not change. */
export function toStop(point: number): number {
  const whole = Math.round(point)
  const index = OLD_NAMES.findIndex(([, last]) => whole <= last)
  const [first, last] = OLD_NAMES[index]!
  const place = Math.round(((whole - first) / (last - first)) * (PER_NAME - 1))
  return pointOf(index * PER_NAME + place)
}
