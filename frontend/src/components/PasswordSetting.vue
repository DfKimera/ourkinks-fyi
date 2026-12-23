<script setup lang="ts">
import { ref } from 'vue'
import { useEditor } from '@/stores/editor'
import { errorText } from './text'

const props = defineProps<{ active: boolean; salt?: string; what: string }>()
const editor = useEditor()
const password = ref('')
const message = ref('')
const busy = ref(false)

async function set(next: string | null) {
  busy.value = true
  message.value = ''
  try {
    await editor.setPassword(next, props.salt)
    password.value = ''
    message.value = next ? 'The password is set.' : 'The password is removed.'
  } catch (error) {
    message.value = errorText(error)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="password" @submit.prevent="set(password)">
    <label class="field">
      <span>{{ active ? 'New password' : 'Password (optional)' }} for {{ what }}</span>
      <input
        v-model="password"
        type="password"
        minlength="8"
        maxlength="200"
        required
        autocomplete="new-password"
      />
    </label>
    <button class="button quiet" :disabled="busy">
      {{ active ? 'Change password' : 'Set password' }}
    </button>
    <button v-if="active" type="button" class="link" :disabled="busy" @click="set(null)">
      Remove password
    </button>
    <p class="small" role="status">{{ message }}</p>
  </form>
</template>
