<script setup lang="ts">
import { computed, reactive, ref, watchEffect } from 'vue'
import { groupKinks, matchesSearch, withUnknownKinks, type Kink } from '@/domain/catalogue'
import { isBlank, isKinkAnswered } from '@/domain/profile'
import { useCatalogue } from '@/stores/catalogue'
import { useDevice } from '@/stores/device'
import { useEditor } from '@/stores/editor'
import KinkRow from './KinkRow.vue'
import KinkSections from './KinkSections.vue'
import NotesDialog from './NotesDialog.vue'
import ScaleHelp from './ScaleHelp.vue'

type Show = 'all' | 'open' | 'answered' | 'notes'
const store = useCatalogue()
const editor = useEditor()
const device = useDevice()
const query = ref('')
const show = ref<Show>('all')
const noteFor = ref<Kink | null>(null)

const answers = () => editor.profile.sections.kinks?.answers ?? {}
const TESTS: Record<Show, (id: string) => boolean> = {
  all: () => true,
  open: (id) => !isKinkAnswered(answers()[id]),
  answered: (id) => isKinkAnswered(answers()[id]),
  notes: (id) => !isBlank(answers()[id]?.notes),
}
/** The kinks that had an answer on this page. Their rows stay if the user removes the answer. */
const seen = reactive(new Set<string>())
watchEffect(() => {
  for (const [id, answer] of Object.entries(answers())) if (isKinkAnswered(answer)) seen.add(id)
})
const catalogue = computed(() => {
  const old = Object.entries(answers()).filter(([id]) => seen.has(id))
  return withUnknownKinks(store.catalogue, Object.fromEntries(old))
})
/** The filter runs only when the user selects it. A row must not go away during an answer. */
const passed = ref<Set<string> | null>(null)
function filter() {
  const ids = catalogue.value.categories.flatMap((category) => category.kinks.map(({ id }) => id))
  passed.value = show.value === 'all' ? null : new Set(ids.filter(TESTS[show.value]))
}

/** The user can see an answer to an archived kink, and remove it. */
const isAvailable = (kink: Kink) => !kink.archived || seen.has(kink.id)
/** The categories in which the user wants to see more than the short list. */
const longer = reactive(new Set<string>())
const isShort = (id: string) => device.shortList && !longer.has(id)
const isListed = (kink: Kink, id: string) =>
  isAvailable(kink) && (!isShort(id) || kink.common || seen.has(kink.id))

const sections = computed(() => {
  const found = groupKinks(
    catalogue.value,
    (kink, category) =>
      // The search always looks in the full list.
      (query.value.trim() ? isAvailable(kink) : isListed(kink, category.id)) &&
      (!passed.value || passed.value.has(kink.id)) &&
      matchesSearch(kink, category, query.value),
  )
  // Groups with one or two kinks do not help in the short list.
  return found.map((section) =>
    isShort(section.id)
      ? {
          ...section,
          groups: [{ label: null, kinks: section.groups.flatMap((group) => group.kinks) }],
        }
      : section,
  )
})
const progress = computed(() => {
  const current = answers()
  return Object.fromEntries(
    catalogue.value.categories.map(({ id, kinks }) => {
      const available = kinks.filter(isAvailable)
      const listed = available.filter((kink) => isListed(kink, id))
      const done = listed.filter((kink) => isKinkAnswered(current[kink.id])).length
      return [id, { done, total: listed.length, more: available.length - listed.length }]
    }),
  )
})
const more = (id: string) => (query.value.trim() ? 0 : (progress.value[id]?.more ?? 0))
const LISTS = [
  { label: 'Full list', short: false },
  { label: 'Short list', short: true },
]
function reset() {
  query.value = ''
  show.value = 'all'
  filter()
}
</script>

<template>
  <div class="stack">
    <ScaleHelp editing />
    <KinkSections :sections="sections" :progress="progress" :searching="!!query.trim()">
      <template #filters>
        <fieldset class="segmented">
          <legend class="sr">List</legend>
          <label v-for="list in LISTS" :key="list.label">
            <input
              v-model="device.shortList"
              type="radio"
              class="sr"
              name="short-list"
              :value="list.short"
              @change="longer.clear()"
            />
            <span>{{ list.label }}</span>
          </label>
        </fieldset>
        <input
          v-model="query"
          type="search"
          autocomplete="off"
          placeholder="Search all kinks"
          aria-label="Search all kinks"
        />
        <select v-model="show" aria-label="Show" @change="filter">
          <option value="all">All kinks</option>
          <option value="open">Not answered</option>
          <option value="answered">My answers</option>
          <option value="notes">With notes</option>
        </select>
      </template>
      <p v-if="!sections.length" role="status">
        No kinks to show here.
        <button type="button" class="link" @click="reset">Show all</button>
      </p>
      <template #row="{ kink }"><KinkRow :kink="kink" @notes="noteFor = kink" /></template>
      <template #foot="{ section }">
        <button
          v-if="more(section.id)"
          type="button"
          class="button quiet"
          @click="longer.add(section.id)"
        >
          Show {{ more(section.id) }} more in {{ section.label }}
        </button>
      </template>
    </KinkSections>
    <p v-if="device.shortList && !query.trim()">
      The short list has only the most common kinks. Use the full list to set limits for the others.
      <button type="button" class="link" @click="device.shortList = false">
        Show the full list
      </button>
    </p>
    <NotesDialog v-if="noteFor" :key="noteFor.id" :kink="noteFor" @close="noteFor = null" />
  </div>
</template>
