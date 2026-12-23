<script setup lang="ts">
import SpectrumScale from './SpectrumScale.vue'
import { describePoint } from './text'

const model = defineModel<number[] | undefined>()
const set = (index: number, value: number) => {
  model.value = (model.value ?? []).map((point, i) => (i === index ? value : point))
}
const remove = (index: number) => {
  model.value = (model.value ?? []).filter((_, i) => i !== index)
}
</script>

<template>
  <div>
    <SpectrumScale :marks="[{ points: model ?? [] }]" />
    <div v-for="(point, i) in model" :key="i" class="slider-row">
      <input
        type="range"
        min="0"
        max="100"
        :value="point"
        :aria-label="`Gender presentation ${i + 1}`"
        :aria-valuetext="describePoint(point)"
        @input="set(i, Number(($event.target as HTMLInputElement).value))"
      />
      <span class="slider-text">{{ describePoint(point) }}</span>
      <button type="button" class="link" @click="remove(i)">Remove</button>
    </div>
    <button
      v-if="(model?.length ?? 0) < 5"
      type="button"
      class="button quiet"
      @click="model = [...(model ?? []), 50]"
    >
      {{ model?.length ? 'Add another point' : 'Add a point' }}
    </button>
  </div>
</template>
