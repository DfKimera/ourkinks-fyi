<script setup lang="ts">
import { computed } from 'vue'
import type { Kink, ScaleStep } from '@/domain/catalogue'
import type { KinkAnswer } from '@/domain/profile'
import { useCatalogue } from '@/stores/catalogue'
import BookmarkIcon from './BookmarkIcon.vue'
import KinkInfo from './KinkInfo.vue'
import { useDevice } from '@/stores/device'
import KinkPreview from './KinkPreview.vue'
import { interestsOf } from './sides'
import { labelsOf } from './text'

/** One answer in the list that other people see. The columns are the same as in the editor. */
const props = defineProps<{ kink: Kink; answer: KinkAnswer; favorite: boolean; marked: boolean }>()
defineEmits<{ mark: [] }>()
const { parameters } = useCatalogue()
const device = useDevice()

const scales = computed(() => {
  const { interest, willingness, experience } = parameters.scales
  const { answer, kink } = props
  const cell = (name: string, steps: ScaleStep[], value: number | 'na' | undefined) => {
    const step = steps.find((item) => item.value === value)
    return {
      name,
      text: value === 'na' ? 'N/A' : (value ?? '–'),
      title: value === 'na' ? 'Does not apply' : (step?.label ?? 'Not answered'),
      set: value !== undefined,
      color: step?.color,
      height: step ? `${(step.value / 5) * 100}%` : '0%',
    }
  }
  return [
    ...interestsOf(kink.sides, answer).map(({ short, value }) => cell(short, interest, value)),
    cell('Willing', willingness, answer.willingness),
    cell('Experience', experience, answer.experience),
  ]
})
const limit = computed(
  () => labelsOf(parameters.limits, props.answer.limit && [props.answer.limit])[0],
)
const position = computed(() =>
  props.kink.hasPosition
    ? labelsOf(parameters.kinkPositions, props.answer.position && [props.answer.position])[0]
    : undefined,
)
const partners = computed(() =>
  labelsOf(parameters.presentations, props.answer.presentations).join(', '),
)
const variants = computed(() => labelsOf(props.kink.variants, props.answer.variants).join(', '))
</script>

<template>
  <li
    class="full-row read"
    :class="{ favorite }"
    :data-limit="answer.limit"
    :aria-label="kink.label"
  >
    <div class="full-name">
      {{ kink.label }} <KinkInfo :kink="kink" />
      <small v-if="kink.description" class="muted">{{ kink.description }}</small>
      <small v-if="variants">Types: {{ variants }}</small>
    </div>
    <span
      v-for="(scale, i) in scales"
      :key="scale.name"
      class="cell"
      :class="i < scales.length - 2 && kink.sides"
      :title="scale.title"
    >
      <small>{{ scale.name }}</small>
      <span
        class="number"
        :class="{ set: scale.set }"
        :style="{ '--c': scale.color, '--h': scale.height }"
        >{{ scale.text }}<span class="sr">: {{ scale.title }}</span></span
      >
    </span>
    <span class="fact" :class="{ none: !limit }">
      <span v-if="limit" class="limit" :data-limit="answer.limit">{{ limit }}</span>
    </span>
    <span class="fact" :class="{ none: !position }"
      ><small v-if="position">Position</small>{{ position }}</span
    >
    <span class="fact" :class="{ none: !partners }"
      ><small v-if="partners">Partners</small>{{ partners }}</span
    >
    <button
      type="button"
      class="mark"
      :aria-pressed="marked"
      :aria-label="`Talk about ${kink.label}`"
      title="Talk about this"
      @click="$emit('mark')"
    >
      <small aria-hidden="true">Talk</small>
      <BookmarkIcon />
    </button>
    <KinkPreview v-if="device.detailed" :kink="kink" />
    <p v-if="answer.notes" class="notes">{{ answer.notes }}</p>
  </li>
</template>
