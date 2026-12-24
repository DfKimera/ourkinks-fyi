<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { findKink, searchKinks } from '@/domain/catalogue'
import { isKinkAnswered } from '@/domain/profile'
import { useCatalogue } from '@/stores/catalogue'
import { useEditor } from '@/stores/editor'
import KinkCard from './KinkCard.vue'
import KinkTable from './KinkTable.vue'

type Mode = 'browse' | 'full' | 'search' | 'answers'
const MODES: { id: Mode; label: string }[] = [
  { id: 'browse', label: 'One by one' },
  { id: 'full', label: 'Full list' },
  { id: 'search', label: 'Search' },
  { id: 'answers', label: 'My answers' },
]

const store = useCatalogue()
const editor = useEditor()
const mode = ref<Mode>('browse')
const categoryId = ref('')
const index = ref(0)
const query = ref('')
const open = ref<string | null>(null)

const answers = computed(() => editor.profile.sections.kinks?.answers ?? {})
const isAnswered = (id: string) => isKinkAnswered(answers.value[id])

const queue = computed(() =>
  store.catalogue.categories
    .filter((category) => !categoryId.value || category.id === categoryId.value)
    .flatMap((category) =>
      category.kinks.filter((k) => !k.archived).map((kink) => ({ kink, category })),
    ),
)
const current = computed(() => queue.value[index.value])
watch(categoryId, () => (index.value = 0))

const go = (step: number) => {
  index.value = Math.min(queue.value.length - 1, Math.max(0, index.value + step))
}
function nextOpen() {
  const next = queue.value.findIndex((item, i) => i > index.value && !isAnswered(item.kink.id))
  if (next >= 0) index.value = next
}

const list = computed(() => {
  if (mode.value === 'search') return searchKinks(store.catalogue, query.value).slice(0, 60)
  return Object.entries(answers.value)
    .filter(([id]) => isAnswered(id))
    .map(
      ([id, answer]) =>
        findKink(store.catalogue, id) ?? {
          kink: { id, label: answer.label, description: null },
          category: { label: 'Other' },
        },
    )
})
const answeredCount = computed(() => Object.keys(answers.value).filter(isAnswered).length)

function shortcut(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  if (
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    target.matches('textarea, select, input[type=search]')
  )
    return
  if (event.key === 'n') go(1)
  else if (event.key === 'p') go(-1)
  else return
  event.preventDefault()
}
</script>

<template>
  <div class="stack">
    <fieldset class="segmented">
      <legend class="sr">How to add kinks</legend>
      <label v-for="item in MODES" :key="item.id">
        <input v-model="mode" type="radio" class="sr" name="kink-mode" :value="item.id" />
        <span
          >{{ item.label
          }}<template v-if="item.id === 'answers'"> ({{ answeredCount }})</template></span
        >
      </label>
    </fieldset>

    <details class="panel">
      <summary>What do the numbers mean?</summary>
      <div class="scale-help">
        <div
          v-for="(steps, id) in {
            Interest: store.parameters.scales.interest,
            Willingness: store.parameters.scales.willingness,
            Experience: store.parameters.scales.experience,
          }"
          :key="id"
        >
          <h2>{{ id }}</h2>
          <p v-for="step in steps" :key="step.value">
            <i :style="{ background: step.color }" />{{ step.value }}: {{ step.label }}
          </p>
        </div>
      </div>
    </details>

    <div v-if="mode === 'browse' && current" class="stack" @keydown="shortcut">
      <div class="browse-bar">
        <label class="field inline">
          <span>Category</span>
          <select v-model="categoryId">
            <option value="">All categories</option>
            <option v-for="c in store.catalogue.categories" :key="c.id" :value="c.id">
              {{ c.label }}
            </option>
          </select>
        </label>
        <span class="muted">{{ index + 1 }} of {{ queue.length }}</span>
      </div>
      <KinkCard :key="current.kink.id" :kink="current.kink" :category="current.category.label" />
      <div class="actions">
        <button type="button" class="button quiet" :disabled="index === 0" @click="go(-1)">
          Previous
        </button>
        <button type="button" class="button" :disabled="index === queue.length - 1" @click="go(1)">
          {{ isAnswered(current.kink.id) ? 'Next' : 'Skip' }}
        </button>
        <button type="button" class="link" @click="nextOpen">
          Go to the next one without an answer
        </button>
      </div>
      <p class="muted small">Keyboard: N for next, P for previous, arrow keys for the scales.</p>
    </div>

    <KinkTable v-else-if="mode === 'full'" />

    <template v-else>
      <label v-if="mode === 'search'" class="field">
        <span>Search kinks</span>
        <input v-model="query" type="search" placeholder="For example: rope" autocomplete="off" />
      </label>
      <p v-if="mode === 'search' && query.trim() && !list.length">
        No kink has these words. Try a shorter word.
      </p>
      <p v-if="mode === 'answers' && !list.length">
        You have no answers yet. Use “One by one”, “Full list” or “Search” to add some.
      </p>
      <ul class="kink-list">
        <li v-for="item in list" :key="item.kink.id">
          <button
            type="button"
            class="kink-row"
            :aria-expanded="open === item.kink.id"
            @click="open = open === item.kink.id ? null : item.kink.id"
          >
            <span>{{ item.kink.label }}</span>
            <span class="muted small">{{
              isAnswered(item.kink.id) ? 'Answered' : 'Not answered'
            }}</span>
          </button>
          <KinkCard
            v-if="open === item.kink.id"
            :kink="item.kink"
            :category="item.category.label"
          />
        </li>
      </ul>
    </template>
  </div>
</template>
