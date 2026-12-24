<script setup lang="ts">
import { computed } from 'vue'
import { COMFORT_LABELS, GENITAL_PARTS, ORIGIN_LABELS, PART_LABELS } from '@/domain/genitals'
import type { Genitals } from '@/domain/profile'

const props = defineProps<{ section: Genitals }>()
const lines = computed(() =>
  GENITAL_PARTS.flatMap((part) => {
    const answer = props.section.parts?.[part]
    if (!answer) return []
    const details = [
      answer.origin && ORIGIN_LABELS[answer.origin].view,
      answer.comfort && COMFORT_LABELS[answer.comfort].view,
    ].filter(Boolean)
    return PART_LABELS[part] + (details.length ? `: ${details.join(', ')}` : '')
  }),
)
</script>

<template>
  <ul>
    <li v-for="line in lines" :key="line">{{ line }}</li>
  </ul>
</template>
