<script setup lang="ts">
import { computed, useId } from 'vue'
import type { ScaleStep } from '@/domain/catalogue'

const props = defineProps<{ legend: string; steps: ScaleStep[]; allowNa?: boolean }>()
const model = defineModel<number | 'na' | undefined>()
const name = useId()
const label = computed(() =>
  model.value === 'na'
    ? 'Does not apply to me'
    : (props.steps.find((step) => step.value === model.value)?.label ?? 'Not answered'),
)
</script>

<template>
  <fieldset class="scale">
    <legend>{{ legend }}</legend>
    <div class="scale-row">
      <div class="strip">
        <label
          v-for="step in steps"
          :key="step.value"
          class="strip-step"
          :class="{
            on: typeof model === 'number' && step.value <= model,
            picked: model === step.value,
          }"
          :style="{ '--c': step.color, '--h': `${28 + step.value * 14}%` }"
        >
          <input v-model="model" type="radio" class="sr" :name="name" :value="step.value" />
          <span class="bar" aria-hidden="true" />
          <span aria-hidden="true">{{ step.value }}</span>
          <span class="sr">{{ step.value }}: {{ step.label }}</span>
        </label>
      </div>
      <label v-if="allowNa" class="na" :class="{ picked: model === 'na' }">
        <input v-model="model" type="radio" class="sr" :name="name" value="na" />N/A
      </label>
    </div>
    <p class="scale-label" :class="{ muted: model === undefined }">
      {{ label }}
      <button v-if="model !== undefined" type="button" class="link" @click="model = undefined">
        Clear<span class="sr"> {{ legend }}</span>
      </button>
    </p>
  </fieldset>
</template>
