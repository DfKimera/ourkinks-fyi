<script setup lang="ts">
import type { Option } from '@/domain/catalogue'

/** Checkboxes, or one choice that the user can also remove. */
const props = defineProps<{
  legend: string
  options: Option[]
  single?: boolean
  hideLegend?: boolean
}>()
const model = defineModel<string[] | undefined>()

function toggle(id: string) {
  const current = model.value ?? []
  if (current.includes(id)) model.value = current.filter((item) => item !== id)
  else model.value = props.single ? [id] : [...current, id]
}
</script>

<template>
  <fieldset class="choices">
    <legend :class="{ sr: hideLegend }">{{ legend }}</legend>
    <label v-for="option in options" :key="option.id" class="choice">
      <input
        type="checkbox"
        :checked="model?.includes(option.id) ?? false"
        @change="toggle(option.id)"
      />
      <span>{{ option.label }}</span>
    </label>
  </fieldset>
</template>
