<script setup lang="ts">
import { ref } from 'vue'
import { isNotFound, needsPassword } from '@/api/client'
import {
  loadOwned,
  loadShare,
  openEncryptedFile,
  openReadableFile,
  type OwnedProfile,
} from '@/api/sources'
import type { ProfileView } from '@/compare'
import { formatShare, parseLink, parseShare, type ShareLink } from '@/crypto/links'
import { isEncryptedFile } from '@/domain/files'
import { profileIdsOf, type SavedItem } from '@/domain/saved'
import { useSaved } from '@/stores/saved'
import ProfileTag from './ProfileTag.vue'
import SavedPicker from './SavedPicker.vue'
import { errorText } from './text'

export interface Source {
  view: ProfileView
  /**
   * Not there if the profile came from a file or from a management link. A management link must
   * never get into a comparison link.
   */
  link?: ShareLink
  /** Only there if the user opened the profile with a management link. */
  owner?: OwnedProfile
}
const props = defineProps<{ title: string; filesOnly?: boolean; exclude?: string }>()
const emit = defineEmits<{ pick: [Source] }>()

const saved = useSaved()
const linkText = ref('')
const password = ref('')
const askPassword = ref(false)
const encrypted = ref<unknown>(null)
const message = ref('')
const busy = ref(false)
/** A profile from the list on this device. */
const chosen = ref<SavedItem | null>(null)

async function attempt(action: () => Promise<Source>) {
  busy.value = true
  message.value = ''
  try {
    emit('pick', await action())
  } catch (error) {
    if (needsPassword(error)) askPassword.value = true
    message.value = errorText(error)
  } finally {
    busy.value = false
  }
}
const submit = () =>
  attempt(async () => {
    if (encrypted.value) return { view: await openEncryptedFile(encrypted.value, linkText.value) }
    const link = chosen.value ? parseLink(chosen.value.link) : parseShare(linkText.value)
    const typed = password.value || null
    if (link.kind === 'owner') return loadOwned(link, typed)
    try {
      return { link, view: await loadShare(link, typed) }
    } catch (error) {
      if (isNotFound(error)) {
        await saved.forgetShare(formatShare(link))
        chosen.value = null
      }
      throw error
    }
  })

function choose(item: SavedItem | null) {
  chosen.value = item
  encrypted.value = null
  password.value = ''
  askPassword.value = false
  message.value = ''
  if (item) submit()
}

async function pickFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  encrypted.value = null
  askPassword.value = false
  await attempt(async () => {
    let json: unknown
    try {
      json = JSON.parse(await file.text())
    } catch {
      throw new Error('This is not an OurKinks file.')
    }
    if (isEncryptedFile(json)) {
      encrypted.value = json
      throw new Error('This file is encrypted. Paste a link of this profile to open it.')
    }
    return { view: openReadableFile(json) }
  })
}
</script>

<template>
  <form class="panel stack" @submit.prevent="submit">
    <h2>{{ title }}</h2>
    <SavedPicker v-if="!props.filesOnly && !chosen" :exclude="exclude" @pick="choose" />
    <div v-if="chosen" class="named">
      <ProfileTag :name="chosen.name" :picture="saved.pictureOf(profileIdsOf(chosen.link)[0]!)" />
      <button type="button" class="link" @click="choose(null)">Use a different profile</button>
    </div>
    <label v-else-if="!props.filesOnly || encrypted" class="field">
      <span>{{ encrypted ? 'Management link or share link' : 'Share link' }}</span>
      <input v-model="linkText" required autocomplete="off" spellcheck="false" />
    </label>
    <label v-if="askPassword" class="field">
      <span>Password</span>
      <input v-model="password" type="password" autocomplete="off" />
    </label>
    <button v-if="!props.filesOnly || encrypted" class="button" :disabled="busy">Open</button>
    <label v-if="!chosen" class="field">
      <span>{{ props.filesOnly ? 'Profile file' : 'Or use a profile file' }}</span>
      <input type="file" accept=".json,application/json" @change="pickFile" />
    </label>
    <p role="alert" class="small">{{ message }}</p>
  </form>
</template>
