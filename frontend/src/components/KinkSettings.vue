<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useDevice } from '@/stores/device'

const emit = defineEmits<{ close: [] }>()
const device = useDevice()
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())
const CHOICES = [
  { label: 'Show all categories', one: false },
  { label: 'Show only the current category', one: true },
]
</script>

<template>
  <dialog
    ref="dialog"
    class="dialog"
    aria-labelledby="kink-settings-title"
    @close="emit('close')"
    @click.self="dialog?.close()"
  >
    <form class="stack" @submit.prevent="dialog?.close()">
      <h2 id="kink-settings-title">List settings</h2>
      <fieldset class="setting">
        <legend>Categories</legend>
        <label v-for="choice in CHOICES" :key="choice.label">
          <input
            v-model="device.oneCategory"
            type="radio"
            name="one-category"
            :value="choice.one"
          />{{ choice.label }}
        </label>
      </fieldset>
      <fieldset class="setting">
        <legend>Details</legend>
        <label>
          <input v-model="device.detailed" type="checkbox" />Show kink descriptions and photos
        </label>
      </fieldset>
      <p class="muted small">This browser remembers these settings.</p>
      <div class="actions"><button class="button">Done</button></div>
    </form>
  </dialog>
</template>
