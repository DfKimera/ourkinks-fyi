<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import ProfileSummary from '@/components/ProfileSummary.vue'
import ProfileTag from '@/components/ProfileTag.vue'
import SourcePicker, { type Source } from '@/components/SourcePicker.vue'
import { SCHEMA_VERSION } from '@/domain/profile'
import { useEditor } from '@/stores/editor'

const source = shallowRef<Source | null>(null)
const name = computed(
  () => source.value?.view.profile.sections.identity?.alias?.trim() || 'Profile file',
)
const editor = useEditor()
const router = useRouter()

function edit() {
  editor.reset(structuredClone(source.value!.view.profile))
  router.push({ path: '/new', query: { draft: '1' } })
}
</script>

<template>
  <div class="page stack wide">
    <template v-if="source">
      <header class="stack">
        <ProfileTag :name="name" :picture="source.view.profile.picture" size="large" as="h1" />
        <div class="actions">
          <button
            v-if="!source.view.hidden.length && source.view.profile.schemaVersion <= SCHEMA_VERSION"
            type="button"
            class="button"
            @click="edit"
          >
            Make a new profile from this file
          </button>
          <button type="button" class="button quiet" @click="source = null">Close file</button>
        </div>
      </header>
      <ProfileSummary :view="source.view" :name="name" />
    </template>
    <template v-else>
      <header>
        <h1>Open a file</h1>
        <p class="lead">The file stays on this device. This page works without a connection.</p>
      </header>
      <SourcePicker title="Profile file" files-only @pick="source = $event" />
    </template>
  </div>
</template>
