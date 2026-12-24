<script setup lang="ts">
import { ref } from 'vue'
import { useSaved } from '@/stores/saved'
import { errorText } from './text'

const saved = useSaved()
const password = ref('')
const message = ref('')
const busy = ref(false)

async function submit() {
  busy.value = true
  message.value = ''
  try {
    await saved.unlock(password.value)
  } catch (error) {
    message.value = errorText(error)
  } finally {
    busy.value = false
  }
}
async function reset() {
  if (
    confirm(
      'Delete the list and start again? If you have no other copy of a management link, you cannot open that profile again.',
    )
  ) {
    await saved.clear(true)
    saved.asking = true
  }
}
</script>

<template>
  <form class="password" @submit.prevent="submit">
    <label class="field">
      <span>Password for your saved list</span>
      <input v-model="password" type="password" required autocomplete="current-password" />
    </label>
    <button class="button" :disabled="busy">Unlock</button>
    <button type="button" class="link" @click="reset">I forgot this password</button>
    <p v-if="message" role="alert" class="warning">{{ message }}</p>
  </form>
</template>
