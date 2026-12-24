export const GENITAL_PARTS = ['penis', 'vagina', 'anus'] as const
export const GENITAL_ORIGINS = ['born', 'surgery'] as const
/** How the user feels about these parts of a partner. */
export const PARTNER_ANSWERS = ['no', 'maybe', 'yes'] as const
export const GENITAL_COMFORTS = ['comfortable', 'uncomfortable', 'unsure'] as const

export type GenitalPart = (typeof GENITAL_PARTS)[number]

export type PartnerAnswer = (typeof PARTNER_ANSWERS)[number]

export const PARTNER_LABELS: Record<PartnerAnswer, string> = {
  no: 'No',
  maybe: 'Maybe',
  yes: 'Yes',
}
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
  born: { form: 'I was born with it', view: 'born with it' },
  surgery: { form: 'I had surgery to get it', view: 'had surgery to get it' },
}
export const COMFORT_LABELS: Record<
  (typeof GENITAL_COMFORTS)[number],
  { form: string; view: string }
> = {
  comfortable: { form: 'I’m comfortable using it', view: 'comfortable using it' },
  uncomfortable: { form: 'I’m not comfortable using it', view: 'not comfortable using it' },
  unsure: { form: 'I’m unsure about it', view: 'unsure about it' },
}
