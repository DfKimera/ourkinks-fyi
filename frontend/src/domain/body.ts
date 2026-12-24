export const BODY_VIEWS = ['front', 'back', 'soles'] as const
export type BodyView = (typeof BODY_VIEWS)[number]

export const BODY_LEVELS = ['avoid', 'ask', 'ok', 'please'] as const
export type BodyLevel = (typeof BODY_LEVELS)[number]

/** The zones that the front and the back both have. The ID of the back ends with `-back`. */
export const TWO_SIDED = [
  'sides',
  'biceps',
  'forearms',
  'wrists',
  'hands',
  'thighs',
  'calves',
  'knees',
  'ankles',
  'feet',
] as const
type TwoSided = (typeof TWO_SIDED)[number]

const ZONES = [
  { id: 'hair', label: 'Hair', group: 'Head' },
  { id: 'forehead', label: 'Forehead', group: 'Head' },
  { id: 'cheeks', label: 'Cheeks', group: 'Head' },
  { id: 'nose', label: 'Nose', group: 'Head' },
  { id: 'mouth', label: 'Mouth', group: 'Head' },
  { id: 'throat', label: 'Throat', group: 'Head' },
  { id: 'neck', label: 'Neck', group: 'Head' },
  { id: 'chest', label: 'Chest', group: 'Torso' },
  { id: 'stomach', label: 'Stomach', group: 'Torso' },
  { id: 'sides', label: 'Sides', group: 'Torso' },
  { id: 'upper-back', label: 'Upper back', group: 'Torso' },
  { id: 'lower-back', label: 'Lower back', group: 'Torso' },
  { id: 'pubic-area', label: 'Pubic area', group: 'Torso' },
  { id: 'buttocks', label: 'Buttocks', group: 'Torso' },
  { id: 'genitals', label: 'Genitals', group: 'Torso' },
  { id: 'biceps', label: 'Biceps', group: 'Arms' },
  { id: 'forearms', label: 'Forearms', group: 'Arms' },
  { id: 'wrists', label: 'Wrists', group: 'Arms' },
  { id: 'hands', label: 'Hands', group: 'Arms' },
  { id: 'thighs', label: 'Thighs', group: 'Legs' },
  { id: 'calves', label: 'Calves', group: 'Legs' },
  { id: 'knees', label: 'Knees', group: 'Legs' },
  { id: 'ankles', label: 'Ankles', group: 'Legs' },
  { id: 'feet', label: 'Feet', group: 'Legs' },
  { id: 'soles', label: 'Soles', group: 'Legs' },
] as const
type ZoneId = (typeof ZONES)[number]['id']
export type SegmentId = ZoneId | `${TwoSided}-back`

export interface Segment {
  id: SegmentId
  label: string
  group: string
}
const isTwoSided = (id: ZoneId): id is TwoSided => (TWO_SIDED as readonly string[]).includes(id)

export const BODY_SEGMENTS: Segment[] = ZONES.flatMap((zone): Segment[] =>
  isTwoSided(zone.id)
    ? [
        { ...zone, label: `${zone.label} (front)` },
        { ...zone, id: `${zone.id}-back`, label: `${zone.label} (back)` },
      ]
    : [zone],
)

/** The names of the zones with a level. A zone with the same level on both sides has one name. */
export function zoneNames(segments: Record<string, BodyLevel>, level: BodyLevel): string[] {
  const has = (id: string) => segments[id] === level
  return ZONES.flatMap(({ id, label }) => {
    if (!isTwoSided(id)) return has(id) ? [label] : []
    if (has(id) && has(`${id}-back`)) return [label]
    return [
      ...(has(id) ? [`${label} (front)`] : []),
      ...(has(`${id}-back`) ? [`${label} (back)`] : []),
    ]
  })
}
