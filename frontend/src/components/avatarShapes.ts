import type { Avatar } from '@/domain/avatar'

/** `main`, `dark` and `light` are the colors of the coat. Other names are fixed colors. */
export type Paint = 'main' | 'dark' | 'light' | 'white' | 'ink' | 'blush' | 'beak' | 'accent'
export interface Part {
  d: string
  fill?: Paint
  /** The color of a line. */
  line?: Paint
  /** Also draws the part on the other side. */
  mirror?: boolean
}

/** An ellipse as a path. */
const oval = (x: number, y: number, rx: number, ry = rx) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`

const eyes = (x = 39, y = 55, r = 3.6): Part[] => [
  { d: oval(x, y, r, r * 1.15), fill: 'ink', mirror: true },
  { d: oval(x + 1.2, y - 1.4, r / 3), fill: 'white' },
  { d: oval(100 - x + 1.2, y - 1.4, r / 3), fill: 'white' },
]
const blush = (x = 30, y = 65): Part => ({ d: oval(x, y, 4.5, 3), fill: 'blush', mirror: true })
const smile = (y = 70): Part => ({
  d: `M44 ${y}Q47 ${y + 4} 50 ${y}Q53 ${y + 4} 56 ${y}`,
  line: 'ink',
})
const nose = (y = 66, r = 4): Part => ({ d: oval(50, y, r, r * 0.75), fill: 'ink' })
const head = (fill: Paint = 'main', rx = 31, ry = 27, y = 58): Part => ({
  d: oval(50, y, rx, ry),
  fill,
})
const roundEars = (x: number, y: number, r: number, inner: Paint = 'light'): Part[] => [
  { d: oval(x, y, r), fill: 'main', mirror: true },
  { d: oval(x, y, r * 0.58), fill: inner, mirror: true },
]
const POINTED_HEAD = 'M18 47C28 33 72 33 82 47C81 66 64 80 50 86C36 80 19 66 18 47Z'

export const ANIMAL_PARTS: Record<Avatar['animal'], Part[]> = {
  fox: [
    { d: 'M20 48L21 14Q36 20 46 38Z', fill: 'main', mirror: true },
    { d: 'M25 40L26 22Q34 27 39 36Z', fill: 'dark', mirror: true },
    { d: POINTED_HEAD, fill: 'main' },
    { d: 'M18 48C30 50 44 60 50 86C36 80 19 66 18 48Z', fill: 'white', mirror: true },
    ...eyes(37, 55),
    nose(82, 4.5),
  ],
  cat: [
    { d: 'M21 52L22 19Q36 24 45 36Z', fill: 'main', mirror: true },
    { d: 'M26 40L27 27Q34 30 38 36Z', fill: 'blush', mirror: true },
    head(),
    { d: 'M47 32H53L52 44H48ZM38 34L43 33L43 42H40Z', fill: 'dark' },
    { d: 'M57 33L62 34L60 42H57Z', fill: 'dark' },
    ...eyes(38, 56, 4),
    { d: 'M46.5 64H53.5L50 68Z', fill: 'blush' },
    smile(69),
    { d: 'M27 64L12 61M27 68L13 71', line: 'dark', mirror: true },
  ],
  dog: [
    head(),
    { d: oval(61, 54, 11, 13), fill: 'dark' },
    {
      d: 'M33 34C20 28 9 42 13 62C16 72 26 68 27 56C28 46 31 40 33 34Z',
      fill: 'dark',
      mirror: true,
    },
    { d: oval(50, 70, 14, 11), fill: 'light' },
    ...eyes(38, 54),
    nose(65, 5),
    { d: 'M46 74Q50 84 54 74Z', fill: 'blush' },
    smile(72),
  ],
  rabbit: [
    { d: 'M36 40C24 30 22 8 30 6C39 5 45 24 44 38Z', fill: 'main', mirror: true },
    { d: 'M36 35C29 28 28 14 31 12C36 13 40 25 40 35Z', fill: 'blush', mirror: true },
    head('main', 28, 26, 60),
    { d: oval(44, 70, 7.5, 6.5), fill: 'light', mirror: true },
    ...eyes(38, 57),
    blush(29, 67),
    { d: 'M46.5 63H53.5L50 67Z', fill: 'blush' },
    { d: 'M46.5 74H53.5V80H46.5Z', fill: 'white' },
    { d: 'M50 74V80', line: 'dark' },
    smile(70),
  ],
  bear: [
    ...roundEars(26, 34, 11),
    head(),
    { d: oval(50, 69, 14, 11), fill: 'light' },
    ...eyes(38, 54),
    nose(65, 5),
    smile(72),
    blush(27, 65),
  ],
  raccoon: [
    { d: 'M20 48L20 20Q34 20 43 36Z', fill: 'main', mirror: true },
    { d: 'M25 40L25 26Q33 27 37 36Z', fill: 'light', mirror: true },
    head('main', 33, 26),
    { d: 'M17 60C24 44 44 44 48 56C46 68 26 72 17 60Z', fill: 'dark', mirror: true },
    { d: 'M28 44Q38 40 45 47M72 44Q62 40 55 47', line: 'white' },
    { d: oval(50, 71, 11, 10), fill: 'white' },
    { d: oval(37, 57, 5), fill: 'white', mirror: true },
    ...eyes(37, 57, 3.2),
    nose(67, 4.5),
    smile(73),
  ],
  panda: [
    { d: oval(25, 34, 11), fill: 'dark', mirror: true },
    head('white', 32, 28),
    { d: 'M29 62C24 52 34 43 42 48C47 54 38 66 29 62Z', fill: 'dark', mirror: true },
    { d: oval(38, 55, 4.4), fill: 'white', mirror: true },
    ...eyes(38, 55, 3),
    nose(67, 4),
    smile(71),
    blush(26, 70),
  ],
  owl: [
    { d: 'M22 46L19 18Q34 22 46 34Z', fill: 'dark', mirror: true },
    { d: 'M20 56C20 24 80 24 80 56C80 76 66 86 50 86C34 86 20 76 20 56Z', fill: 'main' },
    { d: oval(36, 53, 14.5), fill: 'light', mirror: true },
    { d: oval(36, 53, 9.5), fill: 'white', mirror: true },
    ...eyes(37, 53, 5),
    { d: 'M44 60H56L50 71Z', fill: 'beak' },
    { d: 'M38 76Q41 80 44 76Q47 80 50 76Q53 80 56 76Q59 80 62 76', line: 'dark' },
  ],
  frog: [
    { d: oval(31, 35, 13), fill: 'main', mirror: true },
    { d: 'M14 62C14 40 86 40 86 62C86 80 68 86 50 86C32 86 14 80 14 62Z', fill: 'main' },
    { d: 'M24 72C34 84 66 84 76 72C70 90 30 90 24 72Z', fill: 'light' },
    { d: oval(31, 34, 8.5), fill: 'white', mirror: true },
    ...eyes(32, 35, 4.6),
    { d: 'M28 64Q50 80 72 64', line: 'ink' },
    { d: oval(46, 58, 1.3), fill: 'dark', mirror: true },
    blush(24, 65),
  ],
  mouse: [
    ...roundEars(24, 34, 18, 'blush'),
    head('main', 27, 25, 61),
    { d: 'M34 72C40 62 60 62 66 72C62 84 38 84 34 72Z', fill: 'light' },
    ...eyes(39, 58),
    { d: oval(50, 68, 4, 3.2), fill: 'blush' },
    { d: 'M33 70L18 67M33 74L19 78', line: 'dark', mirror: true },
    smile(74),
  ],
  deer: [
    { d: 'M39 38C33 28 32 20 33 9M33 23Q24 22 21 13M34 16Q41 14 42 8', line: 'dark', mirror: true },
    { d: 'M31 46C18 46 10 40 9 33C20 30 31 34 36 41Z', fill: 'main', mirror: true },
    { d: 'M27 42C20 42 16 39 14 36C21 35 27 37 31 40Z', fill: 'blush', mirror: true },
    { d: 'M27 48C30 33 70 33 73 48C74 64 63 86 50 86C37 86 26 64 27 48Z', fill: 'main' },
    { d: oval(50, 76, 13, 10), fill: 'light' },
    { d: oval(44, 43, 2), fill: 'white', mirror: true },
    { d: oval(50, 49, 2), fill: 'white' },
    ...eyes(37, 58, 3.8),
    nose(72, 5),
    smile(79),
  ],
  lion: [
    ...[0, 45, 90, 135, 180, 225, 270, 315].map((angle): Part => {
      const turn = (angle * Math.PI) / 180
      const round = (value: number) => Math.round(value * 10) / 10
      return {
        d: oval(round(50 + 24 * Math.cos(turn)), round(56 + 22 * Math.sin(turn)), 16),
        fill: 'dark',
      }
    }),
    ...roundEars(31, 37, 8),
    head('main', 25, 24, 58),
    { d: oval(44.5, 70, 7.5, 6.5), fill: 'light', mirror: true },
    ...eyes(40, 55),
    { d: 'M45 62H55L50 68Z', fill: 'ink' },
    smile(70),
  ],
  wolf: [
    { d: 'M22 48L25 12Q38 20 46 38Z', fill: 'dark', mirror: true },
    { d: 'M27 40L29 22Q36 28 40 37Z', fill: 'light', mirror: true },
    {
      d: 'M20 44C32 32 68 32 80 44L88 60L78 63L79 72L67 74C61 82 55 85 50 86C45 85 39 82 33 74L21 72L22 63L12 60Z',
      fill: 'main',
    },
    {
      d: 'M28 62C38 58 44 60 50 50C56 60 62 58 72 62C68 76 58 84 50 85C42 84 32 76 28 62Z',
      fill: 'light',
    },
    blush(27, 62),
    ...eyes(38, 57, 3.4),
    nose(72, 5),
    smile(78),
  ],
  sheep: [
    ...(
      [
        [50, 30, 13],
        [33, 35, 12],
        [67, 35, 12],
        [23, 49, 11],
        [77, 49, 11],
        [25, 65, 11],
        [75, 65, 11],
        [36, 77, 11],
        [64, 77, 11],
      ] as const
    ).map(([x, y, r]): Part => ({ d: oval(x, y, r), fill: 'light' })),
    { d: 'M32 54C20 48 12 52 10 60C18 67 28 65 33 60Z', fill: 'main', mirror: true },
    { d: 'M31 50C32 36 68 36 69 50C71 68 62 84 50 84C38 84 29 68 31 50Z', fill: 'main' },
    { d: 'M34 45Q39 34 50 41Q61 34 66 45Q58 50 50 46Q42 50 34 45Z', fill: 'light' },
    ...eyes(41, 58),
    { d: 'M46.5 69H53.5L50 73Z', fill: 'ink' },
    smile(74),
    blush(37, 68),
  ],
  penguin: [
    { d: 'M19 58C19 24 81 24 81 58C81 78 66 87 50 87C34 87 19 78 19 58Z', fill: 'main' },
    {
      d: 'M50 46C44 36 27 40 27 57C27 74 38 82 50 82C62 82 73 74 73 57C73 40 56 36 50 46Z',
      fill: 'white',
    },
    ...eyes(38, 56, 4),
    { d: 'M42 63Q50 57 58 63Q50 74 42 63Z', fill: 'beak' },
    blush(32, 67),
  ],
  koala: [
    { d: oval(20, 42, 16), fill: 'main', mirror: true },
    { d: oval(20, 43, 9.5), fill: 'light', mirror: true },
    head('main', 29, 28, 57),
    ...eyes(36, 54),
    { d: 'M43 58C43 50 57 50 57 58V65C57 72 43 72 43 65Z', fill: 'ink' },
    { d: oval(47, 57, 1.8, 2.6), fill: 'white' },
    smile(75),
    blush(29, 66),
  ],
}

export const EXTRA_PARTS: Record<Avatar['extra'], Part[]> = {
  none: [],
  bow: [
    { d: 'M70 28L56 19V37ZM70 28L84 19V37Z', fill: 'accent' },
    { d: oval(70, 28, 4), fill: 'white' },
  ],
  flower: [
    ...[0, 72, 144, 216, 288].map((angle): Part => {
      const turn = (angle * Math.PI) / 180
      return {
        d: oval(Math.round(72 + 7 * Math.sin(turn)), Math.round(30 - 7 * Math.cos(turn)), 5),
        fill: 'accent',
      }
    }),
    { d: oval(72, 30, 4), fill: 'beak' },
  ],
  glasses: [
    { d: oval(37, 55, 10), line: 'accent', mirror: true },
    { d: 'M47 54Q50 51 53 54', line: 'accent' },
  ],
  bandana: [
    { d: 'M22 80Q50 94 78 80L74 88Q50 100 26 88Z', fill: 'accent' },
    { d: 'M38 88H62L50 100Z', fill: 'accent' },
  ],
  star: [
    { d: 'M73 16L77 25L87 26L79.5 32.5L82 42L73 37L64 42L66.5 32.5L59 26L69 25Z', fill: 'accent' },
  ],
  bell: [
    { d: 'M24 80Q50 95 76 80L74 86Q50 101 26 86Z', fill: 'accent' },
    { d: oval(50, 92, 6), fill: 'beak' },
    { d: 'M46 93H54M50 93V97', line: 'ink' },
  ],
  hat: [
    { d: 'M35 32L51 3L67 31Q51 24 35 32Z', fill: 'accent' },
    { d: oval(51, 4, 4.5), fill: 'white' },
    { d: 'M34 32Q51 23 68 31', line: 'white' },
  ],
}

export const COAT_COLORS: Record<Avatar['coat'], Record<'main' | 'dark' | 'light', string>> = {
  orange: { main: '#ee8a3c', dark: '#a9521c', light: '#fbdcb8' },
  gray: { main: '#a3abb8', dark: '#59616f', light: '#e4e8ee' },
  brown: { main: '#a9744f', dark: '#653f28', light: '#ecd3bb' },
  golden: { main: '#efc35c', dark: '#b17c1d', light: '#fdf0c9' },
  dark: { main: '#5f5a70', dark: '#37334a', light: '#c9c4d8' },
  blue: { main: '#6fa8dc', dark: '#33608f', light: '#d8eafa' },
  pink: { main: '#ee9dbb', dark: '#ae4f77', light: '#fde1ec' },
  mint: { main: '#74c3a0', dark: '#34795c', light: '#d9f3e6' },
}
export const BACKDROP_COLORS = [
  '#f7d9c4',
  '#d5e3f5',
  '#dcd0f0',
  '#cdeadf',
  '#f8e7ae',
  '#f6cfdb',
  '#c9d3dc',
  '#8f7bb8',
]
export const ACCENT_COLORS = ['#c22f5b', '#6b2c91', '#0b6e6a', '#e0641f']
export const FIXED_COLORS = {
  white: '#ffffff',
  ink: '#2a1533',
  blush: '#f08fa0',
  beak: '#f5b02e',
}
