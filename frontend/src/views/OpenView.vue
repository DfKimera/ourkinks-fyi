<script setup lang="ts">
import { shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import ProfileAvatar from '@/components/ProfileAvatar.vue'
import ProfileSummary from '@/components/ProfileSummary.vue'
import SourcePicker, { type Source } from '@/components/SourcePicker.vue'
import { SCHEMA_VERSION } from '@/domain/profile'
import { useEditor } from '@/stores/editor'

const source = shallowRef<Source | null>(null)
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
        <div class="named">
          <ProfileAvatar v-if="source.view.id" :id="source.view.id" size="large" />
          <h1>{{ source.view.profile.sections.identity?.alias || 'Profile file' }}</h1>
        </div>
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
      <ProfileSummary :view="source.view" />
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
