import type { BodyView, SegmentId } from '@/domain/body'

/**
 * A plain mannequin made of simple zones. It shows no anatomical detail.
 * `mirror` also draws the shape on the other side.
 */
export interface Shape {
  segment: SegmentId
  path: string
  mirror?: boolean
}

export const VIEW_SIZE: Record<BodyView, { width: number; height: number; label: string }> = {
  front: { width: 200, height: 420, label: 'Front' },
  back: { width: 200, height: 420, label: 'Back' },
  soles: { width: 200, height: 130, label: 'Soles' },
}

const limbs = [
  { segment: 'biceps', mirror: true, path: 'M62 84C50 86 46 97 45 110L42 144H57L63 112Z' },
  { segment: 'forearms', mirror: true, path: 'M42 146H57L51 192H37Z' },
  { segment: 'wrists', mirror: true, path: 'M37 194H51L50 203H36Z' },
  { segment: 'hands', mirror: true, path: 'M36 205H50C54 218 51 236 43 238C34 236 31 218 36 205Z' },
  { segment: 'knees', mirror: true, path: 'M74 286H98V306H76Z' },
  {
    segment: 'calves',
    mirror: true,
    path: 'M76 308H98C98 330 96 350 95 372H80C78 350 74 330 76 308Z',
  },
  { segment: 'ankles', mirror: true, path: 'M80 374H95V385H80Z' },
  { segment: 'feet', mirror: true, path: 'M80 387H95L97 402C92 409 78 409 72 403Z' },
] as const satisfies Shape[]
const backLimbs = limbs.map((shape): Shape => ({ ...shape, segment: `${shape.segment}-back` }))

export const SHAPES: Record<BodyView, Shape[]> = {
  front: [
    { segment: 'hair', path: 'M77 31C74 0 126 0 123 31C116 19 84 19 77 31Z' },
    { segment: 'forehead', path: 'M78 33C86 21 114 21 122 33V37H78Z' },
    { segment: 'cheeks', mirror: true, path: 'M78 39H92L90 53L83 55C80 51 78 45 78 39Z' },
    { segment: 'nose', path: 'M94 39H106L108 53H92Z' },
    { segment: 'mouth', path: 'M84 57L91 55H109L116 57C111 67 105 70 100 70C95 70 89 67 84 57Z' },
    { segment: 'throat', path: 'M86 64C91 70 95 72 100 72C105 72 109 70 114 64V80H86Z' },
    { segment: 'chest', path: 'M65 84C80 80 120 80 135 84L134 126H66Z' },
    { segment: 'sides', mirror: true, path: 'M66 128H77V176H67C70 160 69 144 66 128Z' },
    { segment: 'stomach', path: 'M79 128H121V176H79Z' },
    { segment: 'pubic-area', path: 'M67 178H133L135 198H65Z' },
    { segment: 'genitals', path: 'M88 200H112L107 218H93Z' },
    { segment: 'thighs', mirror: true, path: 'M65 200H86L92 220H98V284H74C68 256 64 228 65 200Z' },
    ...limbs,
  ],
  back: [
    { segment: 'hair', path: 'M77 34C74 0 126 0 123 34C123 54 112 68 100 68C88 68 77 54 77 34Z' },
    { segment: 'neck', path: 'M86 64C91 69 95 70 100 70C105 70 109 69 114 64V80H86Z' },
    { segment: 'upper-back', path: 'M65 84C80 80 120 80 135 84L134 130H66Z' },
    { segment: 'sides-back', mirror: true, path: 'M66 132H77V176H67C70 160 69 146 66 132Z' },
    { segment: 'lower-back', path: 'M79 132H121V176H79Z' },
    { segment: 'buttocks', path: 'M67 178H133L135 218H65Z' },
    { segment: 'thighs-back', mirror: true, path: 'M65 220H98V284H74C69 262 65 240 65 220Z' },
    ...backLimbs,
  ],
  soles: [
    {
      segment: 'soles',
      mirror: true,
      path: 'M62 10C84 10 88 34 84 58C81 80 84 118 66 120C48 118 52 80 48 58C42 34 44 10 62 10Z',
    },
  ],
}
