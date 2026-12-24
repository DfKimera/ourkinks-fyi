<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { Kink } from '@/domain/catalogue'
import CommentInput from './CommentInput.vue'
import { useKinkAnswer } from './useKinkAnswer'

const props = defineProps<{ kink: Kink }>()
const emit = defineEmits<{ close: [] }>()
const { notes } = useKinkAnswer(() => props.kink)
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())
</script>

<template>
  <dialog ref="dialog" class="dialog" aria-labelledby="notes-title" @close="emit('close')">
    <form class="stack" @submit.prevent="dialog?.close()">
      <h2 id="notes-title">{{ kink.label }}</h2>
      <CommentInput v-model="notes" label="Notes" :rows="6" />
      <div class="actions">
        <button class="button">Done</button>
        <button v-if="notes" type="button" class="link danger" @click="notes = undefined">
          Remove notes
        </button>
      </div>
    </form>
  </dialog>
</template>
