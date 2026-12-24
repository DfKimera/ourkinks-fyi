<script setup lang="ts">
import { computed, useId } from 'vue'
import type { Option } from '@/domain/catalogue'

/**
 * Checkboxes, or radio buttons with “No answer” if only one choice is possible. With
 * `any`, all boxes start selected. No selection is the same as all, so the last one stays on.
 */
const props = defineProps<{
  legend: string
  options: Option[]
  single?: boolean
  hideLegend?: boolean
  /** The text if all options are selected. */
  any?: string
}>()
const model = defineModel<string[] | undefined>()

const name = useId()

const chosen = computed(() =>
  props.any && !model.value?.length ? props.options.map(({ id }) => id) : (model.value ?? []),
)
const isAll = computed(() => props.options.every(({ id }) => chosen.value.includes(id)))
const hint = computed(() => {
  if (props.single) return 'Choose one'
  return props.any && isAll.value ? props.any : 'Choose any'
})

function toggle(id: string) {
  const next = chosen.value.includes(id)
    ? chosen.value.filter((item) => item !== id)
    : [...chosen.value, id]
  model.value = props.any && props.options.every((option) => next.includes(option.id)) ? [] : next
}
</script>

<template>
  <fieldset class="choices" :class="{ single }">
    <legend :class="{ sr: hideLegend }">
      {{ legend }} <small class="muted">{{ hint }}</small>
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
        :checked="chosen.includes(option.id)"
        :disabled="!!any && chosen.length === 1 && chosen[0] === option.id"
        @change="toggle(option.id)"
      />
      <span>{{ option.label }}</span>
    </label>
  </fieldset>
</template>
