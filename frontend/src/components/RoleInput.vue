<script setup lang="ts">
import type { Option, Role } from '@/domain/catalogue'
import type { RoleSection } from '@/domain/profile'
import ChoiceInput from './ChoiceInput.vue'
import CommentInput from './CommentInput.vue'

const props = defineProps<{ section: RoleSection; roles: Role[]; presentations: Option[] }>()

function toggle(id: string) {
  // The section is a reactive part of the profile in the store.
  const section = props.section
  const roles = { ...section.roles }
  if (roles[id]) delete roles[id]
  else roles[id] = { appliesTo: [] }
  section.roles = roles
}
</script>

<template>
  <div class="stack">
    <div
      v-for="role in roles"
      :key="role.id"
      class="role"
      :class="{ picked: section.roles?.[role.id] }"
    >
      <label class="choice big">
        <input type="checkbox" :checked="!!section.roles?.[role.id]" @change="toggle(role.id)" />
        <span>{{ role.label }}</span>
      </label>
      <template v-if="section.roles?.[role.id]">
        <ChoiceInput
          v-model="section.roles[role.id]!.appliesTo"
          :legend="`${role.label}: with which partners?`"
          :options="presentations"
        />
        <p v-if="!section.roles[role.id]!.appliesTo.length" class="muted small">
          With no selection, this applies to all partners.
        </p>
      </template>
    </div>
    <!-- eslint-disable-next-line vue/no-mutating-props -->
    <CommentInput v-model="section.comments" />
  </div>
</template>
