/**
 * The animal picture of a profile. A picture is 5 bytes as hexadecimal text, one for each list.
 * The first picture of an old profile comes from its ID, which is in each link and is not a secret.
 * Never use a key here: a picture that people share must not tell anything about it.
 *
 * The order and the length of these lists must not change, because the pictures would change too.
 */
export const ANIMALS = [
  'fox',
  'cat',
  'dog',
  'rabbit',
  'bear',
  'raccoon',
  'panda',
  'owl',
  'frog',
  'mouse',
  'deer',
  'lion',
  'wolf',
  'sheep',
  'penguin',
  'koala',
] as const
export const COATS = ['orange', 'gray', 'brown', 'golden', 'dark', 'blue', 'pink', 'mint'] as const
export const EXTRAS = [
  'none',
  'bow',
  'flower',
  'glasses',
  'bandana',
  'star',
  'bell',
  'hat',
] as const
export const BACKDROPS = 8
export const ACCENTS = 4

export interface Avatar {
  animal: (typeof ANIMALS)[number]
  coat: (typeof COATS)[number]
  extra: (typeof EXTRAS)[number]
  backdrop: number
  accent: number
}

const EXTRA_TEXT: Record<Avatar['extra'], string> = {
  none: '',
  bow: ' with a bow',
  flower: ' with a flower',
  glasses: ' with glasses',
  bandana: ' with a bandana',
  star: ' with a star',
  bell: ' with a bell',
  hat: ' with a hat',
}

const SIZES = [ANIMALS.length, COATS.length, EXTRAS.length, BACKDROPS, ACCENTS]
const PICTURE_PATTERN = /^[0-9a-f]{10}$/
export const isPicture = (value: unknown): value is string =>
  typeof value === 'string' && PICTURE_PATTERN.test(value)

/** Keeps only the choice from each list, so that the text tells nothing more than the picture. */
const toPicture = (bytes: Iterable<number>) =>
  Array.from(bytes, (byte, index) => (byte % SIZES[index]!).toString(16).padStart(2, '0')).join('')

/** The picture of a profile that did not choose one. */
export function defaultPicture(profileId: string): string {
  // A version 4 UUID is random, except for bytes 6 and 8.
  const hex = profileId.replaceAll('-', '').padEnd(10, '0')
  return toPicture(SIZES.map((_, i) => Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16) || 0))
}

/** Makes a random picture that is different from the current one. */
export function newPicture(current?: string): string {
  for (;;) {
    const next = toPicture(crypto.getRandomValues(new Uint8Array(SIZES.length)))
    if (next !== current) return next
  }
}

export function avatarOf(picture: string): Avatar {
  const byte = (index: number) => Number.parseInt(picture.slice(index * 2, index * 2 + 2), 16) || 0
  return {
    animal: ANIMALS[byte(0) % ANIMALS.length]!,
    coat: COATS[byte(1) % COATS.length]!,
    extra: EXTRAS[byte(2) % EXTRAS.length]!,
    backdrop: byte(3) % BACKDROPS,
    accent: byte(4) % ACCENTS,
  }
}

export const describeAvatar = ({ animal, coat, extra }: Avatar) =>
  `${coat[0]!.toUpperCase()}${coat.slice(1)} ${animal}${EXTRA_TEXT[extra]}`
