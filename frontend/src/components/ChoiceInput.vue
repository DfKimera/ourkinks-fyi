<script setup lang="ts">
import { useId } from 'vue'
import type { Option } from '@/domain/catalogue'

/** Checkboxes, or radio buttons with “No answer” if only one choice is possible. */
defineProps<{
  legend: string
  options: Option[]
  single?: boolean
  hideLegend?: boolean
}>()
const model = defineModel<string[] | undefined>()

const name = useId()

function toggle(id: string) {
  const current = model.value ?? []
  if (current.includes(id)) model.value = current.filter((item) => item !== id)
  else model.value = [...current, id]
}
</script>

<template>
  <fieldset class="choices" :class="{ single }">
    <legend :class="{ sr: hideLegend }">
      {{ legend }} <small class="muted">{{ single ? 'Choose one' : 'Choose any' }}</small>
    </legend>
    <template v-if="single">
      <label v-for="option in options" :key="option.id" class="choice">
        <input
          type="radio"
          :name="name"
          :checked="model?.[0] === option.id"
          @change="model = [option.id]"
        />
        <span>{{ option.label }}</span>
      </label>
      <label class="choice">
        <input type="radio" :name="name" :checked="!model?.length" @change="model = []" />
        <span>No answer</span>
      </label>
    </template>
    <label v-for="option in options" v-else :key="option.id" class="choice">
      <input
        type="checkbox"
        :checked="model?.includes(option.id) ?? false"
        @change="toggle(option.id)"
      />
      <span>{{ option.label }}</span>
    </label>
  </fieldset>
</template>
