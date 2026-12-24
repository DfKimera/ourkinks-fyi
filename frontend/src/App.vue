<script setup lang="ts">
import { useCatalogue } from './stores/catalogue'
import { useDevice } from './stores/device'

const source = 'https://github.com/DfKimera/ourkinks-fyi'

const device = useDevice()
useCatalogue().refresh()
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
  <main>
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
</template>
