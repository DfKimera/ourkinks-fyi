<script setup lang="ts">
import { ref } from 'vue'
import { newPicture } from '@/domain/avatar'
import { useEditor } from '@/stores/editor'
import ProfileTag from './ProfileTag.vue'

const editor = useEditor()
/** The earlier pictures of this visit, so that the user can go back to one. */
const earlier = ref<string[]>([])

function next() {
  const current = editor.profile.picture!
  earlier.value.push(current)
  editor.profile.picture = newPicture(current)
}
const back = () => (editor.profile.picture = earlier.value.pop())
</script>

<template>
  <section class="panel picture-input" aria-label="Your animal">
    <!-- A screen reader tells the new animal after each change. -->
    <div role="status">
      <ProfileTag :name="editor.alias" :picture="editor.profile.picture" size="large" />
    </div>
    <div class="stack">
      <p class="small">
        This is how other people see you. Everyone with a link gets the same animal, also if the
        link does not show this section.
      </p>
      <div v-if="!editor.readOnly" class="actions">
        <button type="button" class="button" @click="next">Try another animal</button>
        <button type="button" class="button quiet" :disabled="!earlier.length" @click="back">
          Previous animal
        </button>
      </div>
    </div>
  </section>
</template>
