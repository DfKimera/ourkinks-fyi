<script setup lang="ts">
import SavedList from '@/components/SavedList.vue'
import UnlockForm from '@/components/UnlockForm.vue'
import { useSaved } from '@/stores/saved'

const saved = useSaved()
// An example of two people who answer the same question.
const example = [
  { name: 'Rope', a: 5, b: 4 },
  { name: 'Blindfolds', a: 4, b: 5 },
  { name: 'Tickling', a: 0, b: 4 },
  { name: 'Massage', a: 3, b: 3 },
]
</script>

<template>
  <div class="home">
    <section v-if="saved.locked || saved.items.length" class="stack wide">
      <h1>Your profiles and comparisons</h1>
      <div class="actions">
        <RouterLink class="button" to="/new">Make a profile</RouterLink>
        <RouterLink class="button quiet" to="/compare">Compare two profiles</RouterLink>
      </div>
      <div v-if="saved.locked" class="panel locked stack">
        <h2><span class="icon" aria-hidden="true">🔒</span>Your saved list is locked</h2>
        <UnlockForm />
      </div>
      <SavedList v-else />
    </section>
    <section v-else class="hero">
      <div class="stack">
        <h1>Talk about what you both want</h1>
        <p class="lead">
          Write down your kinks, your limits and your curiosities. Share them with a private link.
          Then compare, and see where you meet.
        </p>
        <div class="actions">
          <RouterLink class="button" to="/new">Make my profile</RouterLink>
          <RouterLink class="button quiet" to="/compare">Compare two profiles</RouterLink>
        </div>
      </div>
      <div
        class="meet"
        role="img"
        aria-label="An example comparison of four kinks between two people."
      >
        <div v-for="row in example" :key="row.name" class="meet-row">
          <span class="meet-side a"
            ><i v-for="n in 5" :key="n" :class="{ on: 6 - n <= row.a }"
          /></span>
          <span class="meet-name">{{ row.name }}</span>
          <span class="meet-side b"><i v-for="n in 5" :key="n" :class="{ on: n <= row.b }" /></span>
        </div>
      </div>
    </section>

    <p v-if="saved.active" class="muted small">
      {{
        saved.mode === 'password'
          ? 'This browser saves what you open. A password protects the list.'
          : 'This browser saves what you open. The list has no password.'
      }}
      <button type="button" class="link" @click="saved.asking = true">Change this</button>
      {{ ' ' }}
      <button v-if="saved.mode === 'password'" type="button" class="link" @click="saved.lock()">
        Lock the list
      </button>
    </p>
    <p v-else-if="!saved.locked" class="muted small">
      This browser does not save what you open.
      <button type="button" class="link" @click="saved.asking = true">Change this</button>
    </p>

    <section class="facts">
      <div>
        <h2>We cannot read it</h2>
        <p>Your browser encrypts your profile before it sends it. The key is only in your link.</p>
      </div>
      <div>
        <h2>No account</h2>
        <p>
          There is no email and no sign-up. Your link opens your profile. Save it in a password
          manager, because we cannot recover it.
        </p>
      </div>
      <div>
        <h2>You choose what they see</h2>
        <p>Make a different link for each person, hide sections, and remove a link at any time.</p>
      </div>
    </section>
  </div>
</template>
