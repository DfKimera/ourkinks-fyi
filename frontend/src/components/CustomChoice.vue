<script setup lang="ts">
import type { Option } from '@/domain/catalogue'
import ChoiceInput from './ChoiceInput.vue'
import { OTHER } from './text'

/** Checkboxes with an option “Other”. That option lets the user write their own words. */
defineProps<{ legend: string; options: Option[]; hideLegend?: boolean }>()
const model = defineModel<string[] | undefined>()
const custom = defineModel<string | undefined>('custom')

function change(next: string[] | undefined) {
  model.value = next
  // Other people must not get words that the page does not show here.
  if (!next?.includes(OTHER)) custom.value = undefined
}
</script>

<template>
  <div class="stack tight">
    <ChoiceInput
      :model-value="model"
      :legend="legend"
      :hide-legend="hideLegend"
      :options="options"
      @update:model-value="change"
    />
    <label v-if="model?.includes(OTHER)" class="field">
      <span>In your own words (optional)</span>
      <input v-model="custom" maxlength="100" autocomplete="off" />
      <small class="muted">People see these words in place of “Other”.</small>
    </label>
  </div>
</template>
