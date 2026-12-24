<script setup lang="ts">
import { computed } from 'vue'
import { HEALTH_OPTIONS } from '@/domain/health'
import type { Sections } from '@/domain/profile'
import BadgeList from './BadgeList.vue'
import { labelsOf } from './text'

/** Shows a section that has text, and for some sections also checkboxes. */
const props = defineProps<{
  id: 'safety' | 'aftercare' | 'medical' | 'triggers'
  section: NonNullable<Sections['safety'] & Sections['medical']>
}>()
const checks = computed(() => {
  const options = (HEALTH_OPTIONS[props.id] ?? []).map(({ id, view }) => ({ id, label: view }))
  // A medical answer is something to look after. A safety answer is protection.
  const tone = props.id === 'medical' ? 'care' : 'good'
  return labelsOf(options, props.section.checks).map((label) => ({ label, tone }) as const)
})
</script>

<template>
  <div class="details">
    <BadgeList v-if="checks.length" :badges="checks" />
    <p v-if="section.stiTesting?.trim()" class="notes">
      <strong>Tests for STIs:</strong> {{ section.stiTesting }}
    </p>
    <p v-if="section.text?.trim()" class="notes quote">{{ section.text }}</p>
  </div>
</template>
