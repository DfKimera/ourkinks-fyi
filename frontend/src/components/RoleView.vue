<script setup lang="ts">
import { computed } from 'vue'
import type { Option, Role } from '@/domain/catalogue'
import type { RoleSection } from '@/domain/profile'
import BadgeList from './BadgeList.vue'
import { labelsOf } from './text'

/** All roles from one side to the other. The selected roles stand out. */
const props = defineProps<{ section: RoleSection; roles: Role[]; presentations: Option[] }>()
const rows = computed(() => {
  const chosen = props.section.roles ?? {}
  // The catalogue can be older than the profile.
  const unknown = Object.keys(chosen)
    .filter((id) => !props.roles.some((role) => role.id === id))
    .map((id) => ({ id, label: id, value: 0 }))
  return [...props.roles, ...unknown].map(({ id, label, value }) => ({
    id,
    label,
    side: Math.sign(value),
    chosen: id in chosen,
    partners: labelsOf(props.presentations, chosen[id]?.appliesTo).map((name) => ({ label: name })),
  }))
})
</script>

<template>
  <ul class="ladder">
    <li
      v-for="row in rows"
      :key="row.id"
      :data-side="row.side"
      :class="{ chosen: row.chosen }"
      :aria-hidden="!row.chosen || undefined"
    >
      <span>{{ row.label }}</span>
      <div v-if="row.chosen" class="ladder-partners">
        <small>{{ row.partners.length ? 'With partners who are' : 'With all partners' }}</small>
        <BadgeList v-if="row.partners.length" :badges="row.partners" small />
      </div>
    </li>
  </ul>
</template>
