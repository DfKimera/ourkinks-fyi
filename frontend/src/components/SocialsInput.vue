<script setup lang="ts">
import type { Socials } from '@/domain/profile'
import { SOCIALS } from '@/domain/socials'

defineProps<{ section: Socials }>()
</script>

<template>
  <div class="stack">
    <p class="panel prose">
      These accounts can show who you are. Your share links hide this section until you select it
      for a link.
    </p>
    <label v-for="social in SOCIALS" :key="social.id" class="field">
      <span>{{ social.label }}</span>
      <!-- The section is a reactive part of the profile in the store. -->
      <!-- eslint-disable vue/no-mutating-props -->
      <input
        v-model="section[social.id]"
        maxlength="200"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        :inputmode="social.id === 'website' ? 'url' : undefined"
      />
      <!-- eslint-enable vue/no-mutating-props -->
    </label>
  </div>
</template>
