<script setup lang="ts">
import { computed } from 'vue'
import type { Option, ScaleStep } from '@/domain/catalogue'
import type { KinkAnswer } from '@/domain/profile'
import { useCatalogue } from '@/stores/catalogue'
import ProfileAvatar from './ProfileAvatar.vue'
import { labelsOf } from './text'

const props = defineProps<{
  answer: KinkAnswer
  variants?: Option[]
  owner?: string
  profileId?: string
}>()
const { parameters } = useCatalogue()

interface ScaleRow {
  name: string
  value: number | string
  label: string
  steps: ScaleStep[]
}
const scales = computed(() =>
  (
    [
      ['Giving', 'interestGiving', 'interest'],
      ['Receiving', 'interestReceiving', 'interest'],
      ['Willingness', 'willingness', 'willingness'],
      ['Experience', 'experience', 'experience'],
    ] as const
  ).flatMap(([name, field, scale]): ScaleRow[] => {
    const value = props.answer[field]
    if (value === undefined) return []
    if (value === 'na') return [{ name, value: 'N/A', label: 'Does not apply', steps: [] }]
    const steps = parameters.scales[scale]
    return [{ name, value, label: steps.find((step) => step.value === value)?.label ?? '', steps }]
  }),
)
const facts = computed(() => [
  ...(props.answer.variants?.length
    ? [`Types: ${labelsOf(props.variants ?? [], props.answer.variants).join(', ')}`]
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
    <strong v-if="owner" class="owner"
      ><ProfileAvatar v-if="profileId" :id="profileId" size="small" />{{ owner }}</strong
    >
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
