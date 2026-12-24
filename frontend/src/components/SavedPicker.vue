<script setup lang="ts">
import { computed } from 'vue'
import { addItems, profileIdsOf, type SavedItem } from '@/domain/saved'
import { useSaved } from '@/stores/saved'
import ProfileAvatar from './ProfileAvatar.vue'
import UnlockForm from './UnlockForm.vue'

/** The profiles on this device, and the ones that this visit opened. */
const props = defineProps<{ exclude?: string }>()
defineEmits<{ pick: [SavedItem] }>()
const saved = useSaved()
const items = computed(() =>
  addItems(saved.items, saved.pending)
    .filter((item) => item.kind !== 'comparison')
    .flatMap((item) => {
      const id = profileIdsOf(item.link)[0]
      return id && id !== props.exclude ? [{ item, id }] : []
    })
    .sort((a, b) => Number(b.item.kind === 'owner') - Number(a.item.kind === 'owner')),
)
</script>

<template>
  <div v-if="items.length || saved.locked" class="stack">
    <template v-if="items.length">
      <h3>From this device</h3>
      <ul class="picker">
        <li v-for="{ item, id } in items" :key="item.link">
          <button type="button" :data-kind="item.kind" @click="$emit('pick', item)">
            <ProfileAvatar :id="id" />
            <span>
              {{ item.name }}
              <small>{{ item.kind === 'owner' ? 'You can edit' : 'Shared with you' }}</small>
            </span>
          </button>
        </li>
      </ul>
    </template>
    <details v-if="saved.locked">
      <summary><span class="icon" aria-hidden="true">🔒</span>Unlock your saved list</summary>
      <UnlockForm />
    </details>
  </div>
</template>
