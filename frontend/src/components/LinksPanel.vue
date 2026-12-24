<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { download } from '@/api/sources'
import { SECTION_IDS } from '@/domain/profile'
import { pruneProfile } from '@/domain/profile'
import { PRIVATE_SECTIONS, SECTION_INFO } from '@/domain/sections'
import { useEditor } from '@/stores/editor'
import { useSaved } from '@/stores/saved'
import ChoiceInput from './ChoiceInput.vue'
import { formatOwner } from '@/crypto/links'
import { newShare } from '@/crypto/vault'
import CopyField from './CopyField.vue'
import PasswordSetting from './PasswordSetting.vue'
import ProfileTag from './ProfileTag.vue'
import { errorText } from './text'

const editor = useEditor()
const saved = useSaved()
const router = useRouter()

const urls = ref<Record<string, string>>({})
watchEffect(async () => {
  const salts = editor.shares.map((share) => share.salt)
  urls.value = Object.fromEntries(
    await Promise.all(salts.map(async (s) => [s, await editor.shareUrl(s)])),
  )
})
const manageUrl = computed(() => editor.manageUrl())

const template = computed(() => {
  const share = editor.shares[0]
  return [
    `OurKinks.fyi profile: ${editor.alias}`,
    '',
    'Management link. Keep it private, for example in a password manager. It cannot be recovered:',
    manageUrl.value,
    ...(share
      ? [
          '',
          `Share link (${share.label}). Send this one to other people:`,
          urls.value[share.salt] ?? '',
        ]
      : []),
  ].join('\n')
})

const options = SECTION_IDS.map((id) => ({ id, label: SECTION_INFO[id].label }))
const label = ref('')
const sections = ref<string[] | undefined>(
  SECTION_IDS.filter((id) => !PRIVATE_SECTIONS.includes(id)),
)
const message = ref('')

async function run(action: () => Promise<unknown>, done: string) {
  message.value = ''
  try {
    await action()
    message.value = done
  } catch (error) {
    message.value = errorText(error)
  }
}
const add = () =>
  run(async () => {
    const name = label.value.trim() || `Link ${editor.shares.length + 1}`
    await editor.save([...editor.shares, newShare(name, [...(sections.value ?? [])])])
    label.value = ''
  }, 'The link is ready.')

const removeShare = (salt: string, name: string) => {
  if (
    confirm(
      `Remove the link “${name}”? It stops working at once. This cannot take back what a person already saw or copied.`,
    )
  ) {
    run(() => editor.removeShare(salt), 'The link is removed.')
  }
}

const isSaved = computed(() => saved.has(formatOwner(editor.link!)))

const exportReadable = () => {
  if (confirm('Anyone who gets this file can read your full profile. Download it?')) {
    download('ourkinks-profile.json', pruneProfile(editor.profile))
  }
}
const exportEncrypted = () =>
  run(
    async () => download('ourkinks-profile.encrypted.json', await editor.encryptedFile()),
    'The file is downloaded.',
  )

const removeProfile = () => {
  if (!confirm('Delete this profile and all its links? You cannot undo this.')) return
  run(async () => {
    await editor.remove()
    await router.push('/')
  }, '')
}
</script>

<template>
  <div class="stack wide">
    <div class="named">
      <ProfileTag :name="editor.alias" :picture="editor.profile.picture" size="large" />
      <p>
        Everyone with a link sees you like this. You can change your animal in “{{
          SECTION_INFO.identity.label
        }}”.
      </p>
    </div>
    <section class="panel stack private-link">
      <h2><span class="icon" aria-hidden="true">🔒</span>Your management link</h2>
      <p class="link-tag">Only for you. Do not send it.</p>
      <p>
        <strong>Save this link in your password manager now.</strong> It is the only way to open and
        change your profile. Nobody can recover it, and anyone who has it has full control.
      </p>
      <CopyField label="Management link" :value="manageUrl" />
      <p>
        Or drag this link to your bookmarks bar:
        <a :href="manageUrl">Manage {{ editor.alias }} (private)</a>
      </p>
      <p class="muted small">
        If your browser copies your bookmarks to other devices, those devices also get the link.
      </p>
      <details class="panel">
        <summary>Copy a note with your links for your password manager</summary>
        <CopyField label="Note" :value="template" multiline />
      </details>
      <p v-if="isSaved">This profile is in the saved list of this browser.</p>
      <p v-else>
        This profile is not in a saved list in this browser.
        <button v-if="!saved.locked" type="button" class="link" @click="saved.asking = true">
          Save my links on this device
        </button>
      </p>
      <PasswordSetting :active="editor.hasPassword" what="the management link" />
      <p class="muted small">
        Let your password manager make and save this password, together with the link. If you lose
        it, nobody can recover it.
      </p>
    </section>

    <section class="stack">
      <h2>Share links</h2>
      <p v-if="!editor.shares.length">
        Make a link for each person. You can then remove one link and keep the others.
      </p>
      <article v-for="share in editor.shares" :key="share.salt" class="panel stack share">
        <h3><span class="icon" aria-hidden="true">📤</span>{{ share.label }}</h3>
        <p class="link-tag">Send this one to other people.</p>
        <CopyField label="Share link" :value="urls[share.salt] ?? ''" />
        <details>
          <summary>Shows {{ share.sections.length }} of {{ options.length }} sections</summary>
          <ChoiceInput
            legend="Sections in this link"
            :options="options"
            :model-value="share.sections"
            @update:model-value="
              run(
                () => editor.updateShare({ ...share, sections: $event ?? [] }),
                'The link is changed.',
              )
            "
          />
        </details>
        <PasswordSetting
          :active="editor.protectedShares.includes(share.salt)"
          :salt="share.salt"
          what="this link"
        />
        <button type="button" class="link danger" @click="removeShare(share.salt, share.label)">
          Remove this link
        </button>
      </article>

      <form class="panel stack" @submit.prevent="add">
        <h3>Make a share link</h3>
        <label class="field">
          <span>Name (only you see it)</span>
          <input v-model="label" maxlength="80" placeholder="For example: Sam" autocomplete="off" />
        </label>
        <ChoiceInput v-model="sections" legend="Sections in this link" :options="options" />
        <p class="muted small">A change to your links also saves your profile.</p>
        <button class="button" :disabled="editor.saving || editor.readOnly || !sections?.length">
          Make link
        </button>
      </form>
    </section>
    <p role="status" class="status">{{ message }}</p>

    <section class="stack">
      <h2>Files</h2>
      <p>Use a file as a backup, or to view and compare profiles without a connection.</p>
      <div class="actions">
        <button type="button" class="button quiet" @click="exportEncrypted">
          Download encrypted file
        </button>
        <button type="button" class="button quiet" @click="exportReadable">
          Download readable file
        </button>
      </div>
      <p class="muted small">
        You need your management link or a share link to open the encrypted file.
      </p>
    </section>

    <section class="stack">
      <h2>Delete profile</h2>
      <p>This removes your profile and all links from the server.</p>
      <div>
        <button type="button" class="button danger" @click="removeProfile">Delete profile</button>
      </div>
    </section>
  </div>
</template>
