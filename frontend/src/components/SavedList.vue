<script setup lang="ts">
import { LINK_PATHS } from '@/crypto/links'
import { computed } from 'vue'
import { isGone, liveShares, profileIdsOf, savedPath, type SavedItem } from '@/domain/saved'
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
const status = (item: SavedItem) => (isGone(item) ? 'No longer available' : `Opened ${date(item)}`)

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
        <li
          v-for="item in group.items"
          :key="item.link"
          class="saved"
          :data-kind="item.kind"
          :class="{ gone: isGone(item) }"
        >
          <div v-if="item.kind === 'comparison'" class="saved-pair">
            <span class="avatars">
              <ProfileAvatar
                v-for="id in profileIdsOf(item.link)"
                :key="id"
                :picture="saved.pictureOf(id)"
              />
            </span>
            <div>
              <strong v-if="isGone(item)" class="who-name">{{ item.name }}</strong>
              <RouterLink v-else :to="savedPath(item)">{{ item.name }}</RouterLink>
              <p class="small muted">{{ status(item) }}</p>
            </div>
          </div>
          <ProfileTag
            v-else
            :name="item.name"
            :picture="saved.pictureOf(profileIdsOf(item.link)[0]!)"
          >
            <template v-if="isGone(item)">{{ item.name }}</template>
            <RouterLink v-else :to="savedPath(item)">{{ item.name }}</RouterLink>
            <template #after>
              <small class="muted">{{ status(item) }}</small>
            </template>
          </ProfileTag>
          <p v-if="isGone(item)" class="small">
            {{
              item.kind === 'comparison'
                ? 'A link in this comparison no longer works.'
                : 'This link no longer works.'
            }}
            The owner may have removed it or deleted the profile.
          </p>
          <div class="actions">
            <RouterLink
              v-for="link in isGone(item) ? liveShares(item) : []"
              :key="link"
              class="button quiet"
              :to="{ path: LINK_PATHS.share, hash: `#${link}` }"
              >View the other profile</RouterLink
            >
            <RouterLink v-if="!isGone(item)" class="button quiet" :to="savedPath(item)"
              >{{ ACTIONS[item.kind] }}<span class="sr"> {{ item.name }}</span></RouterLink
            >
            <!-- A management link must never get into a comparison link. -->
            <RouterLink
              v-if="item.kind === 'share' && !isGone(item)"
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
