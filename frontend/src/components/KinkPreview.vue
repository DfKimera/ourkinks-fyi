<script setup lang="ts">
import { ref } from 'vue'
import type { Kink } from '@/domain/catalogue'

/** A small photo and the explanation. The information button has the credit of the photo. */
defineProps<{ kink: Kink }>()
const failed = ref(false)
</script>

<template>
  <div v-if="kink.explanation || kink.image" class="kink-preview">
    <img
      v-if="kink.image && !failed"
      :src="kink.image.src"
      :alt="kink.image.alt"
      width="96"
      height="96"
      loading="lazy"
      @error="failed = true"
    />
    <p class="small">{{ kink.explanation }}</p>
  </div>
</template>
