/**
 * Chooses an animal picture for a profile. It uses the profile ID, which is in each link and is
 * not a secret. Never use a key here: a picture that people share must not tell anything about it.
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

export function avatarOf(profileId: string): Avatar {
  // A version 4 UUID is random, except for bytes 6 and 8.
  const hex = profileId.replaceAll('-', '')
  const byte = (index: number) => Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16) || 0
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
