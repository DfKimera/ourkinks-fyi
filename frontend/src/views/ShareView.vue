<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { needsPassword } from '@/api/client'
import { loadShare } from '@/api/sources'
import type { ProfileView } from '@/compare'
import PasswordPrompt from '@/components/PasswordPrompt.vue'
import ProfileAvatar from '@/components/ProfileAvatar.vue'
import ProfileSummary from '@/components/ProfileSummary.vue'
import { errorText } from '@/components/text'
import { formatShare, parseShare } from '@/crypto/links'
import { useSaved } from '@/stores/saved'

const route = useRoute()
const saved = useSaved()
const view = shallowRef<ProfileView | null>(null)
const message = ref('')
const askPassword = ref(false)
const busy = ref(false)
const alias = computed(
  () => view.value?.profile.sections.identity?.alias?.trim() || 'Shared profile',
)

async function open(password: string | null) {
  busy.value = true
  message.value = ''
  try {
    const link = parseShare(route.hash)
    view.value = await loadShare(link, password)
    void saved.record('share', formatShare(link), alias.value)
  } catch (error) {
    message.value = errorText(error)
    askPassword.value = needsPassword(error)
  } finally {
    busy.value = false
  }
}
watch(
  () => route.hash,
  () => {
    if (route.path !== '/s') return
    view.value = null
    askPassword.value = false
    open(null)
  },
  { immediate: true },
)
</script>

<template>
  <div v-if="view" class="page stack wide">
    <header class="stack">
      <div class="named">
        <ProfileAvatar :id="view.id!" size="large" />
        <h1>{{ alias }}</h1>
      </div>
      <p class="muted">These answers are private. Do not share them without permission.</p>
      <div>
        <RouterLink class="button" :to="{ path: '/compare', hash: route.hash }"
          >Compare with another profile</RouterLink
        >
      </div>
    </header>
    <ProfileSummary :view="view" />
  </div>
  <PasswordPrompt v-else-if="askPassword" :message="message" :busy="busy" @submit="open" />
  <div v-else-if="message" class="panel narrow stack" role="alert">
    <h1>The profile did not open</h1>
    <p>{{ message }}</p>
  </div>
  <p v-else class="narrow">Opening the profile…</p>
</template>
