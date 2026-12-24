<script setup lang="ts">
import { computed } from 'vue'
import { profileIdsOf, savedPath, type SavedItem } from '@/domain/saved'
import { useSaved } from '@/stores/saved'
import ProfileAvatar from './ProfileAvatar.vue'
import ProfileTag from './ProfileTag.vue'

const saved = useSaved()
const groups = computed(() =>
  [
    { label: 'Profiles you can edit', kinds: ['owner'] },
    { label: 'Profiles shared with you', kinds: ['share'] },
    { label: 'Comparisons', kinds: ['comparison'] },
  ]
    .map(({ label, kinds }) => ({
      label,
      items: saved.items.filter((item) => kinds.includes(item.kind)),
    }))
    .filter((group) => group.items.length),
)
const date = (item: SavedItem) =>
  new Date(item.openedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })

function forget(item: SavedItem) {
  if (
    item.kind === 'owner' &&
    !confirm(
      `Remove “${item.name}” from this list? If you have no other copy of the management link, you cannot open this profile again.`,
    )
  )
    return
  saved.forget(item.link)
}
</script>

<template>
  <div class="stack wide">
    <section v-for="group in groups" :key="group.label" class="stack">
      <h2>{{ group.label }}</h2>
      <ul class="saved-list">
        <li v-for="item in group.items" :key="item.link" class="saved" :data-kind="item.kind">
          <div v-if="item.kind === 'comparison'" class="saved-pair">
            <span class="avatars">
              <ProfileAvatar
                v-for="id in profileIdsOf(item.link)"
                :key="id"
                :picture="saved.pictureOf(id)"
              />
            </span>
            <div>
              <RouterLink :to="savedPath(item)">{{ item.name }}</RouterLink>
              <p class="small muted">Opened {{ date(item) }}</p>
            </div>
          </div>
          <ProfileTag
            v-else
            :name="item.name"
            :picture="saved.pictureOf(profileIdsOf(item.link)[0]!)"
          >
            <RouterLink :to="savedPath(item)">{{ item.name }}</RouterLink>
            <template #after>
              <small class="muted">
                <strong v-if="item.kind === 'owner'" class="tag">You can edit</strong>
                Opened {{ date(item) }}
              </small>
            </template>
          </ProfileTag>
          <button type="button" class="link" @click="forget(item)">
            Remove<span class="sr"> {{ item.name }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
