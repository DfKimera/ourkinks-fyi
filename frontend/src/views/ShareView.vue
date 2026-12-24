<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { isNotFound, needsPassword } from '@/api/client'
import { loadShare } from '@/api/sources'
import type { ProfileView } from '@/compare'
import PasswordPrompt from '@/components/PasswordPrompt.vue'
import ProfileSummary from '@/components/ProfileSummary.vue'
import ProfileTag from '@/components/ProfileTag.vue'
import { errorText } from '@/components/text'
import { formatShare, LINK_PATHS, parseShare } from '@/crypto/links'
import { profileIdsOf } from '@/domain/saved'
import { useSaved } from '@/stores/saved'

const route = useRoute()
const saved = useSaved()
const view = shallowRef<ProfileView | null>(null)
const message = ref('')
const askPassword = ref(false)
const busy = ref(false)
/** The link without other text, as in the saved list. */
const link = ref('')
const marks = ref<string[]>([])
/** The saved name and picture of a link that stopped working. */
const lost = shallowRef<{ name: string; picture: string } | null>(null)
const alias = computed(
  () => view.value?.profile.sections.identity?.alias?.trim() || 'Shared profile',
)

async function open(password: string | null) {
  busy.value = true
  message.value = ''
  try {
    const parts = parseShare(route.hash)
    const next = await loadShare(parts, password)
    link.value = formatShare(parts)
    marks.value = saved.marksOf(link.value)
    view.value = next
    void saved.record('share', link.value, alias.value, [next.profile.picture!])
  } catch (error) {
    message.value = errorText(error)
    askPassword.value = needsPassword(error)
    if (isNotFound(error)) await loseLink()
  } finally {
    busy.value = false
  }
}
async function loseLink() {
  const text = formatShare(parseShare(route.hash))
  const item = saved.items.find((other) => other.link === text)
  lost.value = item ? { name: item.name, picture: saved.pictureOf(profileIdsOf(text)[0]!) } : null
  await saved.forgetShare(text)
}
function mark(next: string[]) {
  marks.value = next
  void saved.mark(link.value, next)
}
watch(
  () => route.hash,
  () => {
    if (route.path !== LINK_PATHS.share) return
    view.value = lost.value = null
    askPassword.value = false
    open(null)
  },
  { immediate: true },
)
</script>

<template>
  <div v-if="view" class="page stack wide">
    <header class="stack">
      <ProfileTag :name="alias" :picture="view.profile.picture" size="large" as="h1" />
      <p class="muted">These answers are private. Do not share them without permission.</p>
      <div>
        <RouterLink class="button" :to="{ path: '/compare', hash: route.hash }"
          >Compare with another profile</RouterLink
        >
      </div>
    </header>
    <ProfileSummary
      :view="view"
      :name="alias"
      :marks="marks"
      :marks-saved="saved.active && saved.has(link)"
      @update:marks="mark"
    />
  </div>
  <PasswordPrompt v-else-if="askPassword" :message="message" :busy="busy" @submit="open" />
  <div v-else-if="message" class="panel narrow stack" role="alert">
    <ProfileTag v-if="lost" v-bind="lost" class="gone" />
    <h1>The profile did not open</h1>
    <p>{{ message }}</p>
    <template v-if="lost">
      <p>
        We deleted the link and your talking points for this profile from this device. The name
        stays in My Profiles until you remove it.
      </p>
      <div><RouterLink class="button quiet" to="/profiles">Go to My Profiles</RouterLink></div>
    </template>
  </div>
  <p v-else class="narrow">Opening the profile…</p>
</template>
