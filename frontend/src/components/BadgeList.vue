<script setup lang="ts">
/** `good`, `care` and `stop` have a color and a sign. The color alone is not sufficient. */
export interface Badge {
  label: string
  tone?: 'good' | 'care' | 'stop'
}
defineProps<{ badges: Badge[]; small?: boolean }>()
const SIGNS = { good: '✓', care: '!', stop: '✕' }
</script>

<template>
  <ul class="badges" :class="{ small }">
    <li v-for="badge in badges" :key="badge.label" class="badge" :data-tone="badge.tone">
      <i v-if="badge.tone" aria-hidden="true">{{ SIGNS[badge.tone] }}</i>
      <span>{{ badge.label }}</span>
    </li>
  </ul>
</template>
