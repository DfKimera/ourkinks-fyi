import { computed } from 'vue'
import { withoutSides } from '@/compare'
import type { Kink } from '@/domain/catalogue'
import { isBlank, isKinkAnswered, type KinkAnswer } from '@/domain/profile'
import { useEditor } from '@/stores/editor'

/** Reads and changes the answer for one kink in the profile that is open in the editor. */
export function useKinkAnswer(kink: () => Pick<Kink, 'id' | 'label'>) {
  const editor = useEditor()
  const answer = computed(() => editor.profile.sections.kinks?.answers?.[kink().id])

  function field<K extends keyof KinkAnswer>(key: K) {
    return computed<KinkAnswer[K]>({
      get: () => answer.value?.[key] as KinkAnswer[K],
      set: (value) => {
        const section = editor.section('kinks')
        const { id, label } = kink()
        section.answers ??= {}
        section.answers[id] = { ...section.answers[id], label, [key]: value }
      },
    })
  }

  /** One number for a kink without sides. */
  const interest = computed<KinkAnswer['interestGiving']>({
    get: () => answer.value && withoutSides(answer.value).interestGiving,
    set: (value) => {
      interestGiving.value = value
      interestReceiving.value = value
    },
  })
  const interestGiving = field('interestGiving')
  const interestReceiving = field('interestReceiving')

  return {
    interest,
    answered: computed(() => isKinkAnswered(answer.value)),
    hasNotes: computed(() => !isBlank(answer.value?.notes)),
    interestGiving,
    interestReceiving,
    variants: field('variants'),
    experience: field('experience'),
    willingness: field('willingness'),
    presentations: field('presentations'),
    notes: field('notes'),
    limit: field('limit'),
    position: field('position'),
    clear: () => {
      delete editor.profile.sections.kinks?.answers?.[kink().id]
    },
  }
}
