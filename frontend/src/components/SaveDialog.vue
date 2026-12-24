<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useSaved } from '@/stores/saved'
import { errorText } from './text'

const emit = defineEmits<{ close: [] }>()
const saved = useSaved()
const dialog = ref<HTMLDialogElement>()
const usePassword = ref(saved.mode === 'password')
const password = ref('')
const message = ref('')
const busy = ref(false)
onMounted(() => dialog.value?.showModal())

async function run(action: () => Promise<unknown>) {
  busy.value = true
  message.value = ''
  try {
    await action()
    dialog.value?.close()
  } catch (error) {
    message.value = errorText(error)
  } finally {
    busy.value = false
  }
}
const accept = () => run(() => saved.enable(usePassword.value ? password.value : null))
function decline() {
  const losesLinks = saved.items.length > 0 || saved.oldItems.length > 0
  if (
    losesLinks &&
    !confirm(
      'Delete the list on this device? If you have no other copy of a management link, you cannot open that profile again.',
    )
  )
    return
  run(() => saved.clear())
}
</script>

<template>
  <dialog ref="dialog" class="dialog" aria-labelledby="save-title" @close="emit('close')">
    <form class="stack" @submit.prevent="accept">
      <h2 id="save-title">Save your links on this device?</h2>
      <p>
        This browser can keep a list of the profiles and comparisons that you open. You then find
        them again without the links.
      </p>
      <h3>What this means for your privacy</h3>
      <ul class="bullets">
        <li>
          The list has names, full links and your talking points. This includes the management links
          of your own profiles, which give full control.
        </li>
        <li>
          Without a password, anyone who uses this browser can open everything in the list. On a
          shared device, do not save.
        </li>
        <li>
          The list is stored only in this browser, on this device. We never receive it. Other people
          can see a profile only if they have a link to it.
        </li>
        <li>
          If you clear your browser data, the list is gone. Always save your management link in a
          password manager too.
        </li>
      </ul>
      <p v-if="saved.oldItems.length" class="warning">
        This browser already remembers {{ saved.oldItems.length }} of your profiles. If you do not
        save, it forgets them.
      </p>
      <label class="choice big">
        <input v-model="usePassword" type="checkbox" />
        <span>Protect the list with a password</span>
      </label>
      <template v-if="usePassword">
        <label class="field">
          <span>Password for this list</span>
          <input
            v-model="password"
            type="password"
            minlength="8"
            maxlength="200"
            required
            autocomplete="new-password"
          />
        </label>
        <p class="muted small">
          The password encrypts the list. You enter it each time you open the site. Save it in your
          password manager, because nobody can recover it. It does not replace the password of a
          profile.
        </p>
      </template>
      <p v-if="message" role="alert" class="warning">{{ message }}</p>
      <div class="actions">
        <button class="button" :disabled="busy">Save on this device</button>
        <button type="button" class="button quiet" :disabled="busy" @click="decline">
          Do not save
        </button>
      </div>
      <p class="muted small">You can change this at any time in My Profiles.</p>
    </form>
  </dialog>
</template>
