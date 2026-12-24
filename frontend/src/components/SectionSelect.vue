<script setup lang="ts">
import type { KinkSection } from '@/domain/catalogue'

/** Selects a category (`id`) or a group in it (`id/group`). Blank is all. */
defineProps<{ sections: KinkSection[] }>()
const model = defineModel<string>({ required: true })
</script>

<template>
  <label class="field inline">
    <span>Category</span>
    <select v-model="model">
      <option value="">All categories</option>
      <optgroup v-for="section in sections" :key="section.id" :label="section.label">
        <option :value="section.id">All of {{ section.label }}</option>
        <template v-if="section.groups.length > 1">
          <option
            v-for="group in section.groups"
            :key="group.label ?? ''"
            :value="`${section.id}/${group.label ?? ''}`"
          >
            {{ group.label ?? 'Other' }}
          </option>
        </template>
      </optgroup>
    </select>
  </label>
</template>
