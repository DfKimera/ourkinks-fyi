import type { SectionId } from './profile'

export const SECTION_INFO: Record<SectionId, { label: string; hint: string }> = {
  identity: {
    label: 'You',
    hint: 'Tell people what to call you and how you see yourself. A nickname is enough.',
  },
  orientation: {
    label: 'Orientation',
    hint: 'Who you are attracted to. Choose as many as you like.',
  },
  genitals: {
    label: 'Genitals',
    hint: 'This section is optional. Share only what you are comfortable with.',
  },
  presentationPreference: {
    label: 'Who you like',
    hint: 'The gender presentations that you like in a partner, and the ones that are not for you.',
  },
  dominance: {
    label: 'Dominance',
    hint: 'How you like to share control. It can be different with different partners.',
  },
  position: {
    label: 'Position',
    hint: 'If you like to top, to bottom, or both. It can be different with different partners.',
  },
  kinks: {
    label: 'Kinks',
    hint: 'Rate only what you want to talk about. You can skip anything and come back later.',
  },
  touchMap: {
    label: 'Touch map',
    hint: 'Show where touch is welcome, where to ask first, and where not to touch.',
  },
  painMap: {
    label: 'Pain map',
    hint: 'Show where pain is welcome and where it is not. If pain is not for you, skip this section.',
  },
  safety: {
    label: 'Safety',
    hint: 'What you do to look after your sexual health, and what partners should know about it.',
  },
  aftercare: {
    label: 'Aftercare',
    hint: 'What helps you feel well after a scene, and what you can offer to others.',
  },
  medical: {
    label: 'Medical',
    hint: 'Anything about your health that a partner should know to keep you safe.',
  },
  triggers: {
    label: 'Triggers',
    hint: 'Words, actions or situations that partners should avoid. You do not need to explain why.',
  },
  socials: {
    label: 'Socials',
    hint: 'Where people can find you or talk to you. Fill in only what you want to share.',
  },
}

/** New share links hide these sections until the owner selects them. */
export const PRIVATE_SECTIONS: SectionId[] = ['genitals', 'medical', 'triggers', 'socials']

/** If one of these sections is hidden or has no answers, other people do not see that it exists. */
export const DISCREET_SECTIONS: SectionId[] = ['genitals']
