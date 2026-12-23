<script setup lang="ts">
import { ref } from 'vue'
const props = defineProps<{ label: string; value: string; multiline?: boolean }>()
const copied = ref(false)
const field = ref<HTMLInputElement | HTMLTextAreaElement>()

async function copy() {
  try {
    await navigator.clipboard.writeText(props.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    field.value?.select()
  }
}
</script>

<template>
  <div class="copy">
    <label class="field">
      <span>{{ label }}</span>
      <textarea v-if="multiline" ref="field" readonly rows="9" :value="value" />
      <input v-else ref="field" readonly :value="value" />
    </label>
    <button type="button" class="button quiet" @click="copy">
      {{ copied ? 'Copied' : 'Copy' }}<span class="sr"> {{ label }}</span>
    </button>
  </div>
</template>
