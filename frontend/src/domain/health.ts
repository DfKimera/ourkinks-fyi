import type { SectionId } from './profile'

/** `label` is the text for the owner. `view` is the text for other people. */
type HealthOption = {
  id: string
  label: string
  view: string
}

/** The IDs are in saved profiles. Do not change them. */
export const HEALTH_OPTIONS: Partial<Record<SectionId, HealthOption[]>> = {
  safety: [
    { id: 'prep-daily', label: 'I’m on daily PrEP', view: 'On daily PrEP' },
    { id: 'prep-occasional', label: 'I take occasional PrEP', view: 'Takes occasional PrEP' },
    { id: 'doxypep', label: 'I take DoxyPEP', view: 'Takes DoxyPEP' },
    { id: 'vaccine-covid', label: 'COVID vaccinated', view: 'COVID vaccinated' },
    { id: 'vaccine-hep-ab', label: 'HepA/B vaccinated', view: 'HepA/B vaccinated' },
    { id: 'vaccine-hpv', label: 'HPV vaccinated', view: 'HPV vaccinated' },
    { id: 'vaccine-mpox', label: 'MPox vaccinated', view: 'MPox vaccinated' },
  ],
  medical: [
    { id: 'latex-allergy', label: 'I have a latex allergy', view: 'Has a latex allergy' },
    { id: 'silicone-allergy', label: 'I have a silicone allergy', view: 'Has a silicone allergy' },
    {
      id: 'play-allergies',
      label: 'I have allergies that come up during sex/play',
      view: 'Has allergies that come up during sex/play',
    },
    {
      id: 'care-during-sex',
      label: 'I have medical issues that require care during sex',
      view: 'Has medical issues that require care during sex',
    },
    {
      id: 'medication',
      label: 'I need to take medication for safe and healthy sex',
      view: 'Needs to take medication for safe and healthy sex',
    },
  ],
}
