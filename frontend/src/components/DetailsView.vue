<script setup lang="ts">
import { computed } from 'vue'
import { HEALTH_OPTIONS } from '@/domain/health'
import type { Sections } from '@/domain/profile'
import { labelsOf } from './text'

/** Shows a section that has text, and for some sections also checkboxes. */
const props = defineProps<{
  id: 'safety' | 'aftercare' | 'medical' | 'triggers'
  section: NonNullable<Sections['safety'] & Sections['medical']>
}>()
const checks = computed(() => {
  const options = (HEALTH_OPTIONS[props.id] ?? []).map(({ id, view }) => ({ id, label: view }))
  return labelsOf(options, props.section.checks)
})
</script>

<template>
  <div class="details">
    <ul v-if="checks.length">
      <li v-for="check in checks" :key="check">{{ check }}</li>
    </ul>
    <p v-if="section.stiTesting?.trim()" class="notes">Tests for STIs: {{ section.stiTesting }}</p>
    <p v-if="section.text?.trim()" class="notes">{{ section.text }}</p>
  </div>
</template>
