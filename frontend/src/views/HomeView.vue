<script setup lang="ts">
import { computed } from 'vue'
import ProfileAvatar from '@/components/ProfileAvatar.vue'
import { profileIdsOf } from '@/domain/saved'
import { useSaved } from '@/stores/saved'

const saved = useSaved()
/** Some animals from the saved list. The latest is first. */
const recent = computed(() =>
  [...new Set(saved.items.flatMap((item) => profileIdsOf(item.link)))].slice(0, 3),
)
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
    <RouterLink v-if="saved.locked || saved.items.length" to="/profiles" class="saved-hint">
      <span v-if="saved.locked" class="icon" aria-hidden="true">🔒</span>
      <span v-else class="avatars">
        <ProfileAvatar v-for="id in recent" :key="id" :picture="saved.pictureOf(id)" decorative />
      </span>
      <span>
        <strong>{{ saved.locked ? 'Your saved list is locked' : 'Welcome back' }}</strong>
        <small>{{
          saved.locked ? 'Unlock it in My Profiles.' : 'Your saved profiles are in My Profiles.'
        }}</small>
      </span>
    </RouterLink>
    <section class="hero">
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
