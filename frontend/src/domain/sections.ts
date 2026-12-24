import type { SectionId } from './profile'

export const SECTION_INFO: Record<SectionId, { label: string; hint: string }> = {
  identity: { label: 'You', hint: 'Your alias, your gender and how you present.' },
  orientation: { label: 'Orientation', hint: 'Select all that apply to you.' },
  genitals: { label: 'Genitals', hint: 'This section is optional. Select all that you have.' },
  presentationPreference: {
    label: 'Who you like',
    hint: 'Mark the gender presentations that you like in a partner.',
  },
  dominance: { label: 'Dominance', hint: 'Select all that apply to you.' },
  position: { label: 'Position', hint: 'Select all that apply to you.' },
  kinks: { label: 'Kinks', hint: 'Rate only what you want. Skip the rest.' },
  touchMap: { label: 'Touch map', hint: 'Show where people can touch you.' },
  painMap: { label: 'Pain map', hint: 'Show where pain play is welcome, and where it is not.' },
  safety: {
    label: 'Safety',
    hint: 'STIs, tests, condoms, contraception and pregnancy.',
  },
  aftercare: { label: 'Aftercare', hint: 'What you need after a scene, and what you can give.' },
  medical: { label: 'Medical', hint: 'Medical issues and medications that a partner must know.' },
  triggers: { label: 'Triggers', hint: 'Words, actions or situations that a partner must avoid.' },
}

/** New share links hide these sections until the owner selects them. */
export const PRIVATE_SECTIONS: SectionId[] = ['genitals', 'medical', 'triggers']

/** If one of these sections is hidden or has no answers, other people do not see that it exists. */
export const DISCREET_SECTIONS: SectionId[] = ['genitals']
