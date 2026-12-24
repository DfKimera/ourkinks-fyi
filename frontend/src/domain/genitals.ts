export const GENITAL_PARTS = ['penis', 'vagina', 'anus'] as const
export const GENITAL_ORIGINS = ['born', 'surgery'] as const
export const GENITAL_COMFORTS = ['comfortable', 'uncomfortable', 'unsure'] as const

export type GenitalPart = (typeof GENITAL_PARTS)[number]

export const PART_LABELS: Record<GenitalPart, string> = {
  penis: 'Penis',
  vagina: 'Vagina',
  anus: 'Anus',
}

/** `form` is the text for the owner. `view` is the text for other people. */
export const ORIGIN_LABELS: Record<
  (typeof GENITAL_ORIGINS)[number],
  { form: string; view: string }
> = {
  born: { form: 'and I was born with it', view: 'born with it' },
  surgery: { form: 'and I had surgery to get it', view: 'had surgery to get it' },
}
export const COMFORT_LABELS: Record<
  (typeof GENITAL_COMFORTS)[number],
  { form: string; view: string }
> = {
  comfortable: { form: 'and I’m comfortable using it', view: 'comfortable using it' },
  uncomfortable: { form: 'and I’m not comfortable using it', view: 'not comfortable using it' },
  unsure: { form: 'and I’m unsure about it', view: 'unsure about it' },
}
