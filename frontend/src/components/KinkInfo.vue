<script setup lang="ts">
import { nextTick, ref } from 'vue'
import type { Kink } from '@/domain/catalogue'

/** A button that opens an explanation of the kink. */
defineProps<{ kink: Kink }>()
const open = ref(false)
const imageFailed = ref(false)
const dialog = ref<HTMLDialogElement>()

async function show() {
  imageFailed.value = false
  open.value = true
  await nextTick()
  dialog.value?.showModal()
}
</script>

<template>
  <span v-if="kink.explanation" class="info">
    <button type="button" class="info-button" :aria-label="`About ${kink.label}`" @click="show">
      <span aria-hidden="true">i</span>
    </button>
    <dialog
      v-if="open"
      ref="dialog"
      class="dialog"
      :aria-label="kink.label"
      @close="open = false"
      @click.self="dialog?.close()"
    >
      <div class="stack">
        <h2>{{ kink.label }}</h2>
        <!-- Images are not kept for offline use. -->
        <figure v-if="kink.image && !imageFailed" class="info-image">
          <img :src="kink.image.src" :alt="kink.image.alt" @error="imageFailed = true" />
          <figcaption class="muted small">
            Photo:
            <a :href="kink.image.source" target="_blank" rel="noopener noreferrer">{{
              kink.image.credit
            }}</a>, {{ kink.image.license }}, resized
          </figcaption>
        </figure>
        <p>{{ kink.explanation }}</p>
        <p v-if="kink.variants.length">
          <strong>Types:</strong> {{ kink.variants.map((variant) => variant.label).join(', ') }}.
        </p>
        <div class="actions">
          <button type="button" class="button" @click="dialog?.close()">Close</button>
        </div>
      </div>
    </dialog>
  </span>
</template>
