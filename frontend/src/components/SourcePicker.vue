<script setup lang="ts">
import { ref } from 'vue'
import { needsPassword } from '@/api/client'
import { loadShare, openEncryptedFile, openReadableFile } from '@/api/sources'
import type { ProfileView } from '@/compare'
import { parseShare, type ShareLink } from '@/crypto/links'
import { isEncryptedFile } from '@/domain/files'
import { errorText } from './text'

export interface Source {
  view: ProfileView
  /** Not there if the profile came from a file. */
  link?: ShareLink
}
const props = defineProps<{ title: string; filesOnly?: boolean }>()
const emit = defineEmits<{ pick: [Source] }>()

const linkText = ref('')
const password = ref('')
const askPassword = ref(false)
const encrypted = ref<unknown>(null)
const message = ref('')
const busy = ref(false)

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
    const link = parseShare(linkText.value)
    return { link, view: await loadShare(link, password.value || null) }
  })

async function pickFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  encrypted.value = null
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
    <label v-if="!props.filesOnly || encrypted" class="field">
      <span>{{ encrypted ? 'Management link or share link' : 'Share link' }}</span>
      <input v-model="linkText" required autocomplete="off" spellcheck="false" />
    </label>
    <label v-if="askPassword" class="field">
      <span>Password</span>
      <input v-model="password" type="password" autocomplete="off" />
    </label>
    <button v-if="!props.filesOnly || encrypted" class="button" :disabled="busy">Open</button>
    <label class="field">
      <span>{{ props.filesOnly ? 'Profile file' : 'Or use a profile file' }}</span>
      <input type="file" accept=".json,application/json" @change="pickFile" />
    </label>
    <p role="alert" class="small">{{ message }}</p>
  </form>
</template>
