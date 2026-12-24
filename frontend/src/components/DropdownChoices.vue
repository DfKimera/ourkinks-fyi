<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Option } from '@/domain/catalogue'
import ChoiceInput from './ChoiceInput.vue'
import { labelsOf } from './text'

/** A dropdown with checkboxes. */
const props = defineProps<{
  label: string
  options: Option[]
  placeholder: string
  any?: boolean
}>()
const model = defineModel<string[] | undefined>()
const open = ref(false)
const root = ref<HTMLElement>()
const button = ref<HTMLElement>()
const text = computed(() => labelsOf(props.options, model.value).join(', ') || props.placeholder)

function leave(event: FocusEvent) {
  if (!root.value?.contains(event.relatedTarget as Node | null)) open.value = false
}
function escape() {
  open.value = false
  button.value?.focus()
}
</script>

<template>
  <!-- With a tab index, a click between the checkboxes does not close the list. -->
  <div ref="root" class="dropdown" tabindex="-1" @focusout="leave" @keydown.esc="escape">
    <button
      ref="button"
      type="button"
      class="pick"
      :class="{ set: model?.length }"
      :aria-expanded="open"
      :aria-label="`${label}: ${text}`"
      :title="text"
      @click="open = !open"
    >
      {{ text }}
    </button>
    <div v-if="open" class="dropdown-list">
      <ChoiceInput
        v-model="model"
        :legend="label"
        :options="options"
        :any="any ? placeholder : undefined"
      />
    </div>
  </div>
</template>
