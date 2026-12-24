<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Kink } from '@/domain/catalogue'
import { isBlank, isKinkAnswered } from '@/domain/profile'
import { useCatalogue } from '@/stores/catalogue'
import { useEditor } from '@/stores/editor'
import KinkRow from './KinkRow.vue'
import NotesDialog from './NotesDialog.vue'

type Show = 'all' | 'open' | 'answered' | 'notes'
const store = useCatalogue()
const editor = useEditor()
const categoryId = ref('')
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

const groups = computed(() =>
  store.catalogue.categories
    .filter((category) => !categoryId.value || category.id === categoryId.value)
    .map((category) => ({
      id: category.id,
      label: category.label,
      kinks: category.kinks.filter(
        (kink) => !kink.archived && (!shown.value || shown.value.has(kink.id)),
      ),
    }))
    .filter((group) => group.kinks.length),
)
const count = (kinks: Kink[]) => {
  const current = answers()
  return kinks.filter((kink) => isKinkAnswered(current[kink.id])).length
}
</script>

<template>
  <div class="stack">
    <div class="browse-bar full-filters">
      <label class="field inline">
        <span>Category</span>
        <select v-model="categoryId">
          <option value="">All categories</option>
          <option v-for="c in store.catalogue.categories" :key="c.id" :value="c.id">
            {{ c.label }}
          </option>
        </select>
      </label>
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
    <p class="muted small">
      Drag a number up or down to change it, or click it to add one. On a touch screen, drag
      sideways. Drag below 0 to remove the answer.
    </p>
    <p class="full-legend small" aria-hidden="true">
      <span><i />Not answered</span>
      <span><i class="answered" />Answered</span>
      <span><i class="noted" />Has notes</span>
    </p>
    <p v-if="!groups.length">No kinks to show here.</p>
    <section v-for="group in groups" :key="group.id" class="full-group">
      <h2>
        {{ group.label }}
        <small class="muted">{{ count(group.kinks) }} of {{ group.kinks.length }} answered</small>
      </h2>
      <div class="full-head" aria-hidden="true">
        <span>Kink</span><span>Interest</span><span>Willing</span><span>Experience</span
        ><span>Limit</span><span>Position</span><span>Partners</span><span>Notes</span>
      </div>
      <ul class="full-list">
        <KinkRow v-for="kink in group.kinks" :key="kink.id" :kink="kink" @notes="noteFor = kink" />
      </ul>
    </section>
    <NotesDialog v-if="noteFor" :key="noteFor.id" :kink="noteFor" @close="noteFor = null" />
  </div>
</template>
