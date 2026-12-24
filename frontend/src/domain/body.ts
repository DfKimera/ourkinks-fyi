export const BODY_VIEWS = ['front', 'back', 'soles'] as const
export type BodyView = (typeof BODY_VIEWS)[number]

export const BODY_LEVELS = ['avoid', 'ask', 'ok', 'please'] as const
export type BodyLevel = (typeof BODY_LEVELS)[number]

export const BODY_SEGMENTS = [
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
export type SegmentId = (typeof BODY_SEGMENTS)[number]['id']
