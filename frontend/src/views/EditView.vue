<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { isNotFound, needsPassword } from '@/api/client'
import PasswordPrompt from '@/components/PasswordPrompt.vue'
import ProfileEditor from '@/components/ProfileEditor.vue'
import { errorText } from '@/components/text'
import { formatOwner, LINK_PATHS, parseLink } from '@/crypto/links'
import { useEditor } from '@/stores/editor'

const route = useRoute()
const editor = useEditor()
const state = ref<'loading' | 'ready' | 'password' | 'error'>('loading')
const message = ref('')
const busy = ref(false)

async function open(password: string | null) {
  busy.value = true
  try {
    const link = parseLink(route.hash)
    if (link.kind !== 'owner')
      throw new Error('This is a share link. You need the management link to change a profile.')
    await editor.load(link, password)
    state.value = 'ready'
  } catch (error) {
    message.value = isNotFound(error)
      ? 'This profile does not exist. It was deleted, or the link is wrong.'
      : errorText(error)
    state.value = needsPassword(error) ? 'password' : 'error'
  } finally {
    busy.value = false
  }
}

watch(
  () => [route.path, route.hash],
  ([path, hash]) => {
    if (path === '/new') {
      // An imported file is already in the store as a draft.
      if (editor.link || !route.query.draft) editor.reset()
      state.value = 'ready'
    } else if (path === LINK_PATHS.owner) {
      if (editor.link && hash === `#${formatOwner(editor.link)}`) {
        state.value = 'ready'
        return
      }
      state.value = 'loading'
      open(null)
    }
  },
  { immediate: true },
)
</script>

<template>
  <ProfileEditor v-if="state === 'ready'" />
  <p v-else-if="state === 'loading'" class="narrow">Opening your profile…</p>
  <PasswordPrompt v-else-if="state === 'password'" :message="message" :busy="busy" @submit="open" />
  <div v-else class="panel narrow stack" role="alert">
    <h1>The profile did not open</h1>
    <p>{{ message }}</p>
    <p>If you have a profile file, you can <RouterLink to="/open">open the file</RouterLink>.</p>
  </div>
</template>
