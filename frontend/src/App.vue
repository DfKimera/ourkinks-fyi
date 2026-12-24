<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import SaveDialog from './components/SaveDialog.vue'
import UnlockForm from './components/UnlockForm.vue'
import { useCatalogue } from './stores/catalogue'
import { useDevice } from './stores/device'
import { useSaved } from './stores/saved'

const source = 'https://github.com/DfKimera/ourkinks-fyi'

const device = useDevice()
const saved = useSaved()
const route = useRoute()
useCatalogue().refresh()

/** The user closed the dialog without a choice. The next visit asks again. */
const later = ref(false)
/** The question has a meaning only after the user starts or opens a profile. */
const hasProfile = computed(
  () => route.path === '/new' || saved.pending.length > 0 || saved.oldItems.length > 0,
)
const askToSave = computed(
  () =>
    saved.asking ||
    (device.adult &&
      saved.mode === 'undecided' &&
      !later.value &&
      hasProfile.value &&
      route.path !== '/about'),
)
function closeDialog() {
  later.value = true
  saved.asking = false
}
</script>

<template>
  <header class="top">
    <RouterLink to="/" class="brand">OurKinks<span>.fyi</span></RouterLink>
    <nav aria-label="Main">
      <RouterLink to="/compare">Compare</RouterLink>
      <RouterLink to="/open">Open a file</RouterLink>
      <RouterLink to="/about">Privacy</RouterLink>
      <a :href="`${source}/blob/main/AI-DISCLAIMER.md`" target="_blank" rel="noopener noreferrer"
        >AI disclaimer</a
      >
      <a :href="source" target="_blank" rel="noopener noreferrer">GitHub</a>
    </nav>
  </header>
  <SaveDialog v-if="askToSave" @close="closeDialog" />
  <main>
    <details
      v-if="saved.locked && saved.pending.length && $route.path !== '/'"
      class="panel locked"
    >
      <summary>
        <span class="icon" aria-hidden="true">🔒</span>Your saved list is locked. Unlock it to add
        this page.
      </summary>
      <UnlockForm />
    </details>
    <div v-if="!device.adult && $route.path !== '/about'" class="panel narrow stack gate">
      <h1>This site is for adults</h1>
      <p>
        It has explicit words about sex and kink. You must be 18 or older, and an adult where you
        live.
      </p>
      <div class="actions">
        <button type="button" class="button" @click="device.adult = true">I am 18 or older</button>
        <a class="button quiet" href="https://www.wikipedia.org/" rel="noreferrer">Leave</a>
      </div>
    </div>
    <RouterView v-else />
  </main>
  <footer class="credit">
    Made in <span role="img" aria-label="the Netherlands">🇳🇱</span> with
    <span role="img" aria-label="love">❤️</span> by
    <a href="https://alyx.cx" target="_blank" rel="noopener noreferrer">Alyx</a>
    <span aria-hidden="true"> 🦊</span>
  </footer>
</template>
