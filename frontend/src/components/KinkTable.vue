<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  groupKinks,
  isInSection,
  matchesSearch,
  type Kink,
  type KinkSection,
} from '@/domain/catalogue'
import { isBlank, isKinkAnswered } from '@/domain/profile'
import { useCatalogue } from '@/stores/catalogue'
import { useEditor } from '@/stores/editor'
import KinkRow from './KinkRow.vue'
import KinkSections from './KinkSections.vue'
import NotesDialog from './NotesDialog.vue'
import ListDensity from './ListDensity.vue'
import SectionSelect from './SectionSelect.vue'

type Show = 'all' | 'open' | 'answered' | 'notes'
const store = useCatalogue()
const editor = useEditor()
const query = ref('')
const place = ref('')
const show = ref<Show>('all')
const noteFor = ref<Kink | null>(null)

const answers = () => editor.profile.sections.kinks?.answers ?? {}
const TESTS: Record<Show, (id: string) => boolean> = {
  all: () => true,
  open: (id) => !isKinkAnswered(answers()[id]),
  answered: (id) => isKinkAnswered(answers()[id]),
  notes: (id) => !isBlank(answers()[id]?.notes),
}
/** The filter runs only when the user selects it. A row must not go away during an answer. */
const shown = ref<Set<string> | null>(null)
function filter() {
  const ids = store.catalogue.categories.flatMap((category) => category.kinks.map(({ id }) => id))
  shown.value = show.value === 'all' ? null : new Set(ids.filter(TESTS[show.value]))
}

const isOpen = (kink: Kink) => !kink.archived
const all = computed(() => groupKinks(store.catalogue, isOpen))
const sections = computed(() =>
  groupKinks(
    store.catalogue,
    (kink, category) =>
      isOpen(kink) &&
      (!shown.value || shown.value.has(kink.id)) &&
      isInSection(kink, category, place.value) &&
      matchesSearch(kink, category, query.value),
  ),
)
const count = (section: KinkSection) => {
  const current = answers()
  const kinks = section.groups.flatMap((group) => group.kinks)
  return kinks.filter((kink) => isKinkAnswered(current[kink.id])).length
}
</script>

<template>
  <div class="stack">
    <div class="browse-bar full-filters">
      <label class="field inline">
        <span>Search</span>
        <input v-model="query" type="search" autocomplete="off" />
      </label>
      <SectionSelect v-model="place" :sections="all" />
      <label class="field inline">
        <span>Show</span>
        <select v-model="show" @change="filter">
          <option value="all">All kinks</option>
          <option value="open">Not answered</option>
          <option value="answered">Answered</option>
          <option value="notes">With notes</option>
        </select>
      </label>
    </div>
    <ListDensity />
    <p class="muted small">
      Drag a number up or down to change it, or click it to add one. On a touch screen, drag
      sideways. Drag below 0 to remove the answer.
    </p>
    <p class="full-legend small" aria-hidden="true">
      <span><i />Not answered</span>
      <span><i class="answered" />Answered</span>
      <span><i class="noted" />Has notes</span>
    </p>
    <p v-if="!sections.length">No kinks to show here.</p>
    <KinkSections :sections="sections">
      <template #count="{ section }">
        {{ count(section) }} of {{ section.count }} answered
      </template>
      <template #row="{ kink }"><KinkRow :kink="kink" @notes="noteFor = kink" /></template>
    </KinkSections>
    <NotesDialog v-if="noteFor" :key="noteFor.id" :kink="noteFor" @close="noteFor = null" />
  </div>
</template>
