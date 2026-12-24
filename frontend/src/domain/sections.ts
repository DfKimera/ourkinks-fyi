import type { SectionId } from './profile'

export const SECTION_INFO: Record<SectionId, { icon: string; label: string; hint: string }> = {
  identity: {
    icon: '👋',
    label: 'You',
    hint: 'Tell people what to call you and how you see yourself. A nickname is enough.',
  },
  orientation: {
    icon: '🧭',
    label: 'Orientation',
    hint: 'Who you are attracted to. Choose as many as you like.',
  },
  genitals: {
    icon: '🩲',
    label: 'Body parts',
    hint: 'This section is optional. Share only what you are comfortable with.',
  },
  presentationPreference: {
    icon: '💜',
    label: 'Who you like',
    hint: 'The gender presentations that you like in a partner, and the ones that are not for you.',
  },
  dominance: {
    icon: '👑',
    label: 'Dominance',
    hint: 'How you like to share control. It can be different with different partners.',
  },
  position: {
    icon: '↕️',
    label: 'Position',
    hint: 'If you like to top, to bottom, or both. It can be different with different partners.',
  },
  kinks: {
    icon: '🪢',
    label: 'Kinks',
    hint: 'Rate only what you want to talk about. You can skip anything and come back later.',
  },
  touchMap: {
    icon: '✋',
    label: 'Touch map',
    hint: 'Show where touch is welcome, where to ask first, and where not to touch.',
  },
  painMap: {
    icon: '⚡️',
    label: 'Pain map',
    hint: 'Show where pain is welcome and where it is not. If pain is not for you, skip this section.',
  },
  safety: {
    icon: '🛡️',
    label: 'Safety',
    hint: 'What you do to look after your sexual health, and what partners should know about it.',
  },
  aftercare: {
    icon: '🫂',
    label: 'Aftercare',
    hint: 'What helps you feel well after a scene, and what you can offer to others.',
  },
  medical: {
    icon: '🩺',
    label: 'Medical',
    hint: 'Anything about your health that a partner should know to keep you safe.',
  },
  triggers: {
    icon: '⚠️',
    label: 'Triggers',
    hint: 'Words, actions or situations that partners should avoid. You do not need to explain why.',
  },
  socials: {
    icon: '💬',
    label: 'Socials',
    hint: 'Where people can find you or talk to you. Fill in only what you want to share.',
  },
}

/** What the three main roles mean in practice. */
export const ROLE_HELP = {
  dominance: {
    roles: [
      { name: 'Dominant', text: 'You lead and take control.' },
      { name: 'Submissive', text: 'You follow and give up control.' },
      { name: 'Switch', text: 'You enjoy both.' },
    ],
    note: 'This is about control. The next section is about who does what.',
  },
  position: {
    roles: [
      { name: 'Top', text: 'You do the act, for example you penetrate or tie the other person.' },
      { name: 'Bottom', text: 'The act is done to you.' },
      { name: 'Vers', text: 'You enjoy both.' },
    ],
    note: 'Position is not the same as control: a top can be submissive.',
  },
}

/** The names of the sections for other people. */
const VIEW_LABELS: Partial<Record<SectionId, string>> = {
  identity: 'About',
  presentationPreference: 'Who they like',
}
export const viewLabel = (id: SectionId) => VIEW_LABELS[id] ?? SECTION_INFO[id].label

/** New share links hide these sections until the owner selects them. */
export const PRIVATE_SECTIONS: SectionId[] = ['genitals', 'medical', 'triggers', 'socials']

/** If one of these sections is hidden or has no answers, other people do not see that it exists. */
export const DISCREET_SECTIONS: SectionId[] = ['genitals']
