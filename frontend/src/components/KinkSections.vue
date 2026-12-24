<script setup lang="ts">
import { ref } from 'vue'
import type { Kink, KinkSection } from '@/domain/catalogue'

/** The layout of a long kink list: links to the categories, then categories with groups. */
defineProps<{ sections: KinkSection[] }>()
defineSlots<{
  row(props: { kink: Kink }): unknown
  count(props: { section: KinkSection }): unknown
}>()
const root = ref<HTMLElement>()

function jump(id: string) {
  const target = root.value?.querySelector<HTMLDetailsElement>(`[data-category="${id}"]`)
  if (!target) return
  target.open = true
  target.scrollIntoView()
  target.querySelector('summary')?.focus({ preventScroll: true })
}
</script>

<template>
  <div ref="root" class="stack">
    <nav v-if="sections.length > 1" class="jump" aria-label="Jump to">
      <button v-for="section in sections" :key="section.id" type="button" @click="jump(section.id)">
        {{ section.label }}
      </button>
    </nav>
    <div v-if="sections.length" class="full-head" aria-hidden="true">
      <span>Kink</span><span>Giving</span><span>Receiving</span><span>Willing</span
      ><span>Exp.</span><span>Limit</span><span>Position</span><span>Partners</span
      ><span>Notes</span>
    </div>
    <details
      v-for="section in sections"
      :key="section.id"
      class="full-group"
      :data-category="section.id"
      open
    >
      <summary>
        <h2>{{ section.label }}</h2>
        <small class="muted"><slot name="count" :section="section" /></small>
      </summary>
      <template v-for="group in section.groups" :key="group.label ?? ''">
        <h3 v-if="group.label" class="full-sub">{{ group.label }}</h3>
        <ul class="full-list">
          <template v-for="kink in group.kinks" :key="kink.id">
            <slot name="row" :kink="kink" />
          </template>
        </ul>
      </template>
    </details>
  </div>
</template>
