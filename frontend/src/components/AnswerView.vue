<script setup lang="ts">
import { computed } from 'vue'
import type { Kink, ScaleStep } from '@/domain/catalogue'
import type { KinkAnswer } from '@/domain/profile'
import { useCatalogue } from '@/stores/catalogue'
import ProfileTag from './ProfileTag.vue'
import { interestsOf } from './sides'
import { labelsOf } from './text'

const props = defineProps<{
  answer: KinkAnswer
  kink?: Kink
  owner?: { name: string; picture?: string; side?: 'a' | 'b' }
}>()
const { parameters } = useCatalogue()

interface ScaleRow {
  name: string
  value: number | string
  label: string
  steps: ScaleStep[]
}
const scales = computed(() =>
  [
    ...interestsOf(props.kink?.sides ?? 'both', props.answer).map(
      ({ long, value }) => [long, value, 'interest'] as const,
    ),
    ['Willingness', props.answer.willingness, 'willingness'] as const,
    ['Experience', props.answer.experience, 'experience'] as const,
  ].flatMap(([name, value, scale]): ScaleRow[] => {
    if (value === undefined) return []
    if (value === 'na') return [{ name, value: 'N/A', label: 'Does not apply', steps: [] }]
    const steps = parameters.scales[scale]
    return [{ name, value, label: steps.find((step) => step.value === value)?.label ?? '', steps }]
  }),
)
const facts = computed(() => [
  ...(props.answer.variants?.length
    ? [`Types: ${labelsOf(props.kink?.variants ?? [], props.answer.variants).join(', ')}`]
    : []),
  ...labelsOf(parameters.kinkPositions, props.answer.position && [props.answer.position]).map(
    (label) => `Position: ${label}`,
  ),
  ...(props.answer.presentations?.length
    ? [`Partners: ${labelsOf(parameters.presentations, props.answer.presentations).join(', ')}`]
    : []),
])
</script>

<template>
  <div class="answer">
    <ProfileTag v-if="owner" v-bind="owner" size="small" />
    <span v-if="answer.limit" class="limit" :data-limit="answer.limit">
      {{ labelsOf(parameters.limits, [answer.limit])[0] }}
    </span>
    <div v-for="scale in scales" :key="scale.name" class="mini">
      <span class="mini-name">{{ scale.name }}</span>
      <span class="mini-strip" aria-hidden="true">
        <i
          v-for="step in scale.steps"
          :key="step.value"
          :style="{ background: step.value <= Number(scale.value) ? step.color : undefined }"
        />
      </span>
      <span
        >{{ scale.value }}<span class="muted">: {{ scale.label }}</span></span
      >
    </div>
    <p v-if="facts.length" class="small">{{ facts.join('. ') }}</p>
    <p v-if="answer.notes" class="notes">{{ answer.notes }}</p>
  </div>
</template>
