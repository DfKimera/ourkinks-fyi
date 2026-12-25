<script setup lang="ts">
import { computed, ref } from 'vue'
import { KINK_FILTERS, passesFilter, type KinkFilter } from '@/compare'
import { groupKinks, matchesSearch, withUnknownKinks } from '@/domain/catalogue'
import { isKinkAnswered, type KinkAnswer } from '@/domain/profile'
import { useCatalogue } from '@/stores/catalogue'
import BookmarkIcon from './BookmarkIcon.vue'
import KinkAnswerRow from './KinkAnswerRow.vue'
import KinkSections from './KinkSections.vue'
import ScaleHelp from './ScaleHelp.vue'

/** The kinks of a profile that you read. It looks like the full list of the editor. */
const props = defineProps<{ answers: Record<string, KinkAnswer> }>()
const marks = defineModel<string[]>('marks', { required: true })
const store = useCatalogue()

const FILTERS: Record<KinkFilter, { label: string; hint: string }> = {
  favorites: { label: 'Favorites', hint: 'An interest of 4 or 5.' },
  likes: { label: 'Likes', hint: 'An interest of 2 or more.' },
  try: {
    label: 'Wants to try',
    hint: 'A willingness of 3 or more, with little or no experience.',
  },
  dislikes: { label: 'Dislikes and limits', hint: 'A soft or hard limit, or no interest.' },
}
const query = ref('')
const filter = ref<KinkFilter | 'all'>('all')

const catalogue = computed(() => withUnknownKinks(store.catalogue, props.answers))
const passes = (id: string, name: KinkFilter) =>
  passesFilter(props.answers[id]!, name, store.parameters.comparison)
const all = computed(() =>
  groupKinks(catalogue.value, (kink) => isKinkAnswered(props.answers[kink.id])),
)
const kinks = computed(() => all.value.flatMap((section) => section.groups.flatMap((g) => g.kinks)))
const choices = computed(() => [
  { id: 'all' as const, label: 'All kinks', count: kinks.value.length },
  ...KINK_FILTERS.map((id) => ({
    id,
    label: FILTERS[id].label,
    count: kinks.value.filter((kink) => passes(kink.id, id)).length,
  })),
])
const sections = computed(() =>
  groupKinks(
    catalogue.value,
    (kink, category) =>
      isKinkAnswered(props.answers[kink.id]) &&
      (filter.value === 'all' || passes(kink.id, filter.value)) &&
      matchesSearch(kink, category, query.value),
  ),
)
const total = computed(() => sections.value.reduce((sum, section) => sum + section.count, 0))
const toggle = (id: string) =>
  (marks.value = marks.value.includes(id)
    ? marks.value.filter((mark) => mark !== id)
    : [...marks.value, id])
function reset() {
  query.value = ''
  filter.value = 'all'
}
</script>

<template>
  <div class="stack kink-answers">
    <p class="mark-hint">
      <BookmarkIcon />
      <span
        >Select this bookmark, in the “Talk” column, for each kink that you want to talk about. Your
        talking points are at the bottom of this page. The owner of the profile does not see
        them.</span
      >
    </p>
    <ScaleHelp />
    <KinkSections :sections="sections" :searching="!!query.trim()" last-column="Talk">
      <template #filters>
        <input
          v-model="query"
          type="search"
          autocomplete="off"
          placeholder="Search kinks"
          aria-label="Search kinks"
        />
        <select v-model="filter" aria-label="Show">
          <option v-for="choice in choices" :key="choice.id" :value="choice.id">
            {{ choice.label }} ({{ choice.count }})
          </option>
        </select>
      </template>
      <p v-if="filter !== 'all'" class="muted small">{{ FILTERS[filter].hint }}</p>
      <p role="status" :class="total ? 'sr' : undefined">
        {{ total ? `${total} kinks` : 'No kinks to show here.' }}
        <button v-if="!total" type="button" class="link" @click="reset">Show all</button>
      </p>
      <template #row="{ kink }">
        <KinkAnswerRow
          :kink="kink"
          :answer="answers[kink.id]!"
          :favorite="passes(kink.id, 'favorites')"
          :marked="marks.includes(kink.id)"
          @mark="toggle(kink.id)"
        />
      </template>
    </KinkSections>
  </div>
</template>
