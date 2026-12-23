<script setup lang="ts">
import { ref } from 'vue'
defineProps<{ message: string; busy?: boolean }>()
const emit = defineEmits<{ submit: [password: string] }>()
const password = ref('')
</script>

<template>
  <form class="panel narrow stack" @submit.prevent="emit('submit', password)">
    <p role="alert">{{ message }}</p>
    <label class="field">
      <span>Password</span>
      <input v-model="password" type="password" required autocomplete="off" />
    </label>
    <button class="button" :disabled="busy">Open profile</button>
  </form>
</template>
