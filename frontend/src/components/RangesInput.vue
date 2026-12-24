<script setup lang="ts">
import type { Range } from '@/domain/profile'
import SpectrumScale from './SpectrumScale.vue'
import { describePoint, LAST_STOP, pointOf, stopOf } from '@/domain/spectrum'

const props = defineProps<{ legend: string; tone: string }>()
const model = defineModel<Range[] | undefined>()

const set = (index: number, side: 'from' | 'to', event: Event) => {
  const value = pointOf(Number((event.target as HTMLInputElement).value))
  model.value = (model.value ?? []).map((range, i) => {
    if (i !== index) return range
    // The two ends cannot cross.
    return side === 'from'
      ? { ...range, from: Math.min(value, range.to) }
      : { ...range, to: Math.max(value, range.from) }
  })
}
const remove = (index: number) => {
  model.value = (model.value ?? []).filter((_, i) => i !== index)
}
const name = (i: number, side: string) => `${props.legend}, range ${i + 1}, ${side}`
</script>

<template>
  <fieldset class="ranges">
    <legend>{{ legend }}</legend>
    <SpectrumScale :marks="[{ ranges: model ?? [], tone }]" />
    <div v-for="(range, i) in model" :key="i" class="slider-row two">
      <input
        type="range"
        min="0"
        :max="LAST_STOP"
        :value="stopOf(range.from)"
        :aria-label="name(i, 'start')"
        :aria-valuetext="describePoint(range.from)"
        @input="set(i, 'from', $event)"
      />
      <input
        type="range"
        min="0"
        :max="LAST_STOP"
        :value="stopOf(range.to)"
        :aria-label="name(i, 'end')"
        :aria-valuetext="describePoint(range.to)"
        @input="set(i, 'to', $event)"
      />
      <span class="slider-text"
        >{{ describePoint(range.from) }} to {{ describePoint(range.to).toLowerCase() }}</span
      >
      <button type="button" class="link" @click="remove(i)">Remove</button>
    </div>
    <button
      v-if="(model?.length ?? 0) < 4"
      type="button"
      class="button quiet"
      @click="model = [...(model ?? []), { from: 29, to: 71 }]"
    >
      Add a range
    </button>
  </fieldset>
</template>
