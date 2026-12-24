<script setup lang="ts">
import SavedList from '@/components/SavedList.vue'
import UnlockForm from '@/components/UnlockForm.vue'
import { useSaved } from '@/stores/saved'

const saved = useSaved()
</script>

<template>
  <div class="page stack wide">
    <header class="stack">
      <h1>My Profiles</h1>
      <p class="lead">
        The profiles and comparisons that you opened in this browser. Only this device has this
        list.
      </p>
      <div class="actions">
        <RouterLink class="button" to="/new">Make a profile</RouterLink>
        <RouterLink class="button quiet" to="/compare">Compare two profiles</RouterLink>
      </div>
    </header>

    <div v-if="saved.locked" class="panel locked stack">
      <h2><span class="icon" aria-hidden="true">🔒</span>Your saved list is locked</h2>
      <UnlockForm />
    </div>
    <SavedList v-else-if="saved.items.length" />
    <div v-else class="panel stack">
      <h2>There is nothing here yet</h2>
      <p v-if="saved.active">
        Make a profile, or open a link that another person sent you. It then shows here, so that you
        do not need the link again.
      </p>
      <p v-else>
        This browser does not save what you open. If you let it save, you can find your profiles
        here without the links.
      </p>
    </div>

    <section v-if="!saved.locked" class="stack" aria-label="Saving on this device">
      <h2>Saving on this device</h2>
      <p>
        {{
          !saved.active
            ? 'This browser does not save what you open.'
            : saved.mode === 'password'
              ? 'This browser saves what you open. A password protects the list.'
              : 'This browser saves what you open. The list has no password, so anyone who uses this browser can open it.'
        }}
      </p>
      <div class="actions">
        <button type="button" class="button quiet" @click="saved.asking = true">Change this</button>
        <button
          v-if="saved.active && saved.mode === 'password'"
          type="button"
          class="button quiet"
          @click="saved.lock()"
        >
          Lock the list
        </button>
      </div>
    </section>
  </div>
</template>
