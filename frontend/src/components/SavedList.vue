<script setup lang="ts">
import { computed } from 'vue'
import { profileIdsOf, savedPath, type SavedItem } from '@/domain/saved'
import { useSaved } from '@/stores/saved'
import ProfileAvatar from './ProfileAvatar.vue'
import ProfileTag from './ProfileTag.vue'

const saved = useSaved()
const groups = computed(() =>
  [
    { label: 'Profiles you can edit', hint: 'You have the management link.', kinds: ['owner'] },
    {
      label: 'Profiles shared with you',
      hint: 'Another person gave you a share link.',
      kinds: ['share'],
    },
    { label: 'Comparisons', hint: 'Two profiles next to each other.', kinds: ['comparison'] },
  ]
    .map(({ label, hint, kinds }) => ({
      label,
      hint,
      items: saved.items.filter((item) => kinds.includes(item.kind)),
    }))
    .filter((group) => group.items.length),
)
const ACTIONS = { owner: 'Edit', share: 'View', comparison: 'View' }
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
      <div>
        <h2>{{ group.label }} ({{ group.items.length }})</h2>
        <p class="muted">{{ group.hint }}</p>
      </div>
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
            class="saved-who"
            :name="item.name"
            :picture="saved.pictureOf(profileIdsOf(item.link)[0]!)"
          >
            <RouterLink :to="savedPath(item)">{{ item.name }}</RouterLink>
            <template #after>
              <small class="muted"> Opened {{ date(item) }} </small>
            </template>
          </ProfileTag>
          <div class="actions">
            <RouterLink class="button quiet" :to="savedPath(item)"
              >{{ ACTIONS[item.kind] }}<span class="sr"> {{ item.name }}</span></RouterLink
            >
            <!-- A management link must never get into a comparison link. -->
            <RouterLink
              v-if="item.kind === 'share'"
              class="button quiet"
              :to="{ path: '/compare', hash: `#${item.link}` }"
              >Compare<span class="sr"> {{ item.name }}</span></RouterLink
            >
            <button type="button" class="link" @click="forget(item)">
              Remove<span class="sr"> {{ item.name }}</span>
            </button>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
