<script setup lang="ts">
import { computed } from 'vue'
import type { Kink } from '@/domain/catalogue'
import { isKinkAnswered, type KinkAnswer } from '@/domain/profile'
import { useCatalogue } from '@/stores/catalogue'
import { useEditor } from '@/stores/editor'
import ChoiceInput from './ChoiceInput.vue'
import CommentInput from './CommentInput.vue'
import ScaleInput from './ScaleInput.vue'

const props = defineProps<{ kink: Pick<Kink, 'id' | 'label' | 'description'>; category: string }>()
const store = useCatalogue()
const editor = useEditor()

const answer = computed(() => editor.profile.sections.kinks?.answers?.[props.kink.id])
const answered = computed(() => isKinkAnswered(answer.value))

function field<K extends keyof KinkAnswer>(key: K) {
  return computed<KinkAnswer[K]>({
    get: () => answer.value?.[key] as KinkAnswer[K],
    set: (value) => {
      const section = editor.section('kinks')
      section.answers ??= {}
      section.answers[props.kink.id] = {
        ...section.answers[props.kink.id],
        label: props.kink.label,
        [key]: value,
      }
    },
  })
}
function single<K extends 'limit' | 'position'>(key: K) {
  const source = field(key)
  return computed<string[] | undefined>({
    get: () => (source.value ? [source.value as string] : []),
    set: (value) => (source.value = value?.[0] as KinkAnswer[K]),
  })
}
const interest = field('interest')
const experience = field('experience')
const willingness = field('willingness')
const presentations = field('presentations')
const notes = field('notes')
const limit = single('limit')
const position = single('position')

function clear() {
  delete editor.profile.sections.kinks?.answers?.[props.kink.id]
}
</script>

<template>
  <article class="kink-card" :aria-label="kink.label">
    <header>
      <div>
        <h3>{{ kink.label }}</h3>
        <p class="muted small">
          {{ category }}<template v-if="kink.description">. {{ kink.description }}</template>
        </p>
      </div>
      <button v-if="answered" type="button" class="link" @click="clear">Remove my answer</button>
      <span v-else class="muted small">Not answered</span>
    </header>
    <div class="scales">
      <ScaleInput
        v-model="interest"
        legend="Interest"
        :steps="store.parameters.scales.interest"
        allow-na
      />
      <ScaleInput
        v-model="willingness"
        legend="Willingness"
        :steps="store.parameters.scales.willingness"
      />
      <ScaleInput
        v-model="experience"
        legend="Experience"
        :steps="store.parameters.scales.experience"
      />
    </div>
    <ChoiceInput
      v-model="limit"
      legend="Is this a limit?"
      :options="store.parameters.limits"
      single
    />
    <ChoiceInput
      v-model="position"
      legend="Your position"
      :options="store.parameters.kinkPositions"
      single
    />
    <ChoiceInput
      v-model="presentations"
      legend="With which partners?"
      :options="store.parameters.presentations"
    />
    <CommentInput v-model="notes" label="Notes" :rows="2" />
  </article>
</template>
