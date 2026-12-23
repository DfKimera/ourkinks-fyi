<script setup lang="ts">
import { useDevice } from '@/stores/device'
const device = useDevice()
const path = (link: string) => ({ path: '/manage', hash: link.slice(link.indexOf('#')) })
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

    <section v-if="device.remembered.length" class="stack">
      <h2>On this device</h2>
      <ul class="kink-list">
        <li v-for="item in device.remembered" :key="item.link" class="remembered">
          <RouterLink :to="path(item.link)">{{ item.alias }}</RouterLink>
          <button type="button" class="link" @click="device.forget(item.link)">
            Forget<span class="sr"> {{ item.alias }}</span>
          </button>
        </li>
      </ul>
    </section>

    <section class="facts">
      <div>
        <h2>We cannot read it</h2>
        <p>Your browser encrypts your profile before it sends it. The key is only in your link.</p>
      </div>
      <div>
        <h2>No account</h2>
        <p>
          There is no email and no sign-up. Your link opens your profile. Keep it safe, because we
          cannot recover it.
        </p>
      </div>
      <div>
        <h2>You choose what they see</h2>
        <p>Make a different link for each person, hide sections, and remove a link at any time.</p>
      </div>
    </section>
  </div>
</template>
