<script setup lang="ts">
withDefaults(defineProps<{ label?: string; rows?: number }>(), { label: 'Comments', rows: 3 })
const model = defineModel<string | undefined>()
</script>

<template>
  <label class="field">
    <span>{{ label }}</span>
    <textarea v-model="model" :rows="rows" maxlength="20000" />
  </label>
</template>
