<script setup lang="ts">
import { computed } from 'vue'
import type { Socials } from '@/domain/profile'
import { SOCIALS, websiteUrl } from '@/domain/socials'

const props = defineProps<{ section: Socials }>()
const rows = computed(() =>
  SOCIALS.flatMap(({ id, label }) => {
    const text = props.section[id]?.trim()
    return text ? [{ label, text, url: id === 'website' ? websiteUrl(text) : null }] : []
  }),
)
</script>

<template>
  <ul>
    <li v-for="row in rows" :key="row.label" class="notes">
      {{ row.label }}:
      <a v-if="row.url" :href="row.url" target="_blank" rel="noopener noreferrer nofollow">{{
        row.text
      }}</a><template v-else>{{ row.text }}</template>
    </li>
  </ul>
</template>
