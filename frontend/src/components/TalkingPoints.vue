<script setup lang="ts">
import { computed } from 'vue'
import { findKink, unknownKink, type Kink } from '@/domain/catalogue'
import type { KinkAnswer } from '@/domain/profile'
import { useCatalogue } from '@/stores/catalogue'
import BookmarkIcon from './BookmarkIcon.vue'
import CopyField from './CopyField.vue'
import KinkInfo from './KinkInfo.vue'
import { interestsOf } from './sides'
import { labelsOf } from './text'

/** The kinks that the reader marked in a profile, to talk about later. */
const props = defineProps<{ answers: Record<string, KinkAnswer>; saved: boolean }>()
const marks = defineModel<string[]>({ required: true })
const store = useCatalogue()

function describe(kink: Kink, answer: KinkAnswer) {
  const { limits, kinkPositions, presentations } = store.parameters
  const scales = [
    ...interestsOf(kink.sides, answer).map(({ long, value }) => [long, value] as const),
    ['Willing', answer.willingness] as const,
    ['Experience', answer.experience] as const,
  ]
  const partners = labelsOf(presentations, answer.presentations)
  const types = labelsOf(kink.variants, answer.variants)
  return [
    ...labelsOf(limits, answer.limit && [answer.limit]),
    ...scales
      .filter(([, value]) => value !== undefined)
      .map(([name, value]) => (value === 'na' ? `${name}: N/A` : `${name}: ${value} of 5`)),
    ...(kink.hasPosition ? labelsOf(kinkPositions, answer.position && [answer.position]) : []),
    ...(partners.length ? [`Partners: ${partners.join(', ')}`] : []),
    ...(types.length ? [`Types: ${types.join(', ')}`] : []),
  ].join('; ')
}

const points = computed(() =>
  marks.value.flatMap((id) => {
    const answer = props.answers[id]
    if (!answer) return []
    const kink = findKink(store.catalogue, id)?.kink ?? unknownKink(id, answer.label)
    return { kink, facts: describe(kink, answer), limit: answer.limit, notes: answer.notes }
  }),
)
const text = computed(() =>
  points.value
    .map(({ kink, facts, notes }) => `- ${kink.label} (${facts})${notes ? `\n  ${notes}` : ''}`)
    .join('\n'),
)
const remove = (id: string) => (marks.value = marks.value.filter((mark) => mark !== id))
function clear() {
  if (confirm('Remove all your talking points for this profile?')) marks.value = []
}
</script>

<template>
  <section class="summary" aria-label="Talking points" tabindex="-1">
    <h2><span class="icon" aria-hidden="true">🔖</span>Talking points</h2>
    <p v-if="!points.length" class="mark-hint">
      <BookmarkIcon />
      <span
        >Select this bookmark next to a kink to add the kink here. Then you have a list of things to
        talk about.</span
      >
    </p>
    <template v-else>
      <p class="muted">
        Only you can see this list.
        {{
          saved
            ? 'It is saved on this device, with the link to this profile.'
            : 'It goes away when you close this page. Copy it to keep it.'
        }}
      </p>
      <ul class="points">
        <li v-for="{ kink, facts, limit, notes } in points" :key="kink.id" :data-limit="limit">
          <div>
            <strong>{{ kink.label }}</strong> <KinkInfo :kink="kink" />
            <p class="small">{{ facts }}</p>
            <p v-if="notes" class="notes">{{ notes }}</p>
          </div>
          <button type="button" class="link" @click="remove(kink.id)">
            Remove<span class="sr"> {{ kink.label }}</span>
          </button>
        </li>
      </ul>
      <CopyField label="Talking points as text" :value="text" multiline />
      <div>
        <button type="button" class="link" @click="clear">Remove all talking points</button>
      </div>
    </template>
  </section>
</template>
