<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import type { Kink, KinkSection } from '@/domain/catalogue'
import { useDevice } from '@/stores/device'
import CategoryIcon from './CategoryIcon.vue'
import KinkSettings from './KinkSettings.vue'
import MenuIcon from './MenuIcon.vue'

/** The layout of a long kink list: a bar with filters and categories, then the categories. */
const props = withDefaults(
  defineProps<{
    sections: KinkSection[]
    /** The number of answers for each category. Without it, the list shows only the totals. */
    progress?: Record<string, { done: number; total: number }>
    /** Shows the results in all categories, also if the user wants to see one category. */
    searching?: boolean
    lastColumn?: string
  }>(),
  { progress: undefined, lastColumn: 'Notes' },
)
defineSlots<{
  filters(): unknown
  /** Between the bar and the list. */
  default?(): unknown
  row(props: { kink: Kink }): unknown
  foot?(props: { section: KinkSection }): unknown
}>()
const device = useDevice()
const root = useTemplateRef('root')
const bar = useTemplateRef('bar')
const filters = useTemplateRef('filters')
const menuButton = useTemplateRef('menuButton')
const menuOpen = ref(false)
const settingsOpen = ref(false)

const currentId = ref('')
const current = computed(
  () => props.sections.find(({ id }) => id === currentId.value) ?? props.sections[0],
)
const nextOf = (section?: KinkSection) =>
  section && props.sections[props.sections.indexOf(section) + 1]
const next = computed(() => nextOf(current.value))
const alone = computed(() => device.oneCategory && !props.searching)
const shown = computed(() => (alone.value && current.value ? [current.value] : props.sections))

const count = (section: KinkSection, word = '') => {
  const item = props.progress?.[section.id]
  if (item) return `${item.done} of ${item.total}${word}`
  return word ? `${section.count} ${section.count === 1 ? 'kink' : 'kinks'}` : `${section.count}`
}
const done = (section: KinkSection) => {
  const item = props.progress?.[section.id]
  return { '--done': item?.total ? `${(item.done / item.total) * 100}%` : '0%' }
}

const elementOf = (id: string) =>
  root.value?.querySelector<HTMLDetailsElement>(`[data-category="${id}"]`)
/** The place of the page after a jump. The last categories cannot always go to the top. */
let jumpedTo: number | undefined
async function jump(id: string) {
  menuOpen.value = false
  currentId.value = id
  await nextTick()
  const target = elementOf(id)
  if (!target) return
  target.open = true
  target.scrollIntoView()
  target.querySelector('summary')?.focus({ preventScroll: true })
  jumpedTo = scrollY
}
function follow() {
  if (alone.value) return
  if (jumpedTo !== undefined && Math.abs(scrollY - jumpedTo) < 8) return
  jumpedTo = undefined
  let id = props.sections[0]?.id
  for (const section of props.sections) {
    const element = elementOf(section.id)
    if (!element) continue
    const line = parseFloat(getComputedStyle(element).scrollMarginTop) + 40
    if (element.getBoundingClientRect().top > line) break
    id = section.id
  }
  if (id) currentId.value = id
}

function leaveMenu(event: FocusEvent) {
  const nav = event.currentTarget as HTMLElement
  if (!nav.contains(event.relatedTarget as Node | null)) menuOpen.value = false
}
function escape() {
  if (!menuOpen.value) return
  menuOpen.value = false
  menuButton.value?.focus()
}

let frame = 0
function schedule() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(follow)
}
const sizes = new ResizeObserver(() => {
  root.value?.style.setProperty('--bar', `${bar.value?.offsetHeight ?? 0}px`)
  // This includes the border of the bar.
  const height = (filters.value?.offsetHeight ?? 0) + (bar.value?.clientTop ?? 0)
  root.value?.style.setProperty('--filters', `${height}px`)
})
onMounted(() => {
  sizes.observe(bar.value!)
  sizes.observe(filters.value!)
  addEventListener('scroll', schedule, { passive: true })
  follow()
})
onBeforeUnmount(() => {
  sizes.disconnect()
  cancelAnimationFrame(frame)
  removeEventListener('scroll', schedule)
})
</script>

<template>
  <div ref="root" class="kink-sections">
    <div ref="bar" class="kink-bar">
      <div ref="filters" class="kink-filters">
        <slot name="filters" />
        <button
          type="button"
          class="icon-button"
          aria-label="List settings"
          title="List settings"
          @click="settingsOpen = true"
        >
          <MenuIcon name="settings" />
        </button>
      </div>
      <!-- With a tab index, a click on the edge of the menu does not close it. -->
      <nav
        v-if="current"
        class="kink-nav"
        aria-label="Categories"
        tabindex="-1"
        @focusout="leaveMenu"
        @keydown.esc="escape"
      >
        <button
          ref="menuButton"
          type="button"
          class="icon-button"
          aria-label="All categories"
          title="All categories"
          :aria-expanded="menuOpen"
          @click="menuOpen = !menuOpen"
        >
          <MenuIcon name="menu" />
        </button>
        <ul v-if="menuOpen" class="kink-menu">
          <li v-for="section in sections" :key="section.id">
            <button
              type="button"
              :aria-current="section.id === current.id ? 'true' : undefined"
              @click="jump(section.id)"
            >
              <CategoryIcon :id="section.id" />{{ section.label }}
              <small>{{ count(section) }}</small>
            </button>
          </li>
        </ul>
        <button
          type="button"
          class="here"
          :style="done(current)"
          :title="`Go to the start of ${current.label}`"
          @click="jump(current.id)"
        >
          <CategoryIcon :id="current.id" /><span class="name">{{ current.label }}</span>
          <small>{{ count(current) }}</small>
        </button>
        <button v-if="next" type="button" class="button quiet next" @click="jump(next.id)">
          <span class="prefix">Next:</span><CategoryIcon :id="next.id" /><span class="name">{{
            next.label
          }}</span>
        </button>
      </nav>
    </div>
    <slot />
    <div class="kink-list">
      <details
        v-for="section in shown"
        :key="section.id"
        class="full-group"
        :data-category="section.id"
        open
      >
        <summary>
          <CategoryIcon :id="section.id" />
          <h2>{{ section.label }}</h2>
          <small>{{ count(section, ' answered') }}</small>
          <span v-if="progress" class="meter" :style="done(section)" />
        </summary>
        <!-- The names stay below the bar until their group ends. -->
        <div v-for="group in section.groups" :key="group.label ?? ''" class="full-part">
          <div class="full-head">
            <h3 v-if="group.label" class="where">
              <small aria-hidden="true">{{ section.label }}</small> {{ group.label }}
            </h3>
            <div v-else class="where" aria-hidden="true">{{ section.label }}</div>
            <span class="over" aria-hidden="true">Interest</span>
            <span class="center giving" aria-hidden="true">Giving</span>
            <span class="center" aria-hidden="true">Receiving</span>
            <span class="center" aria-hidden="true">Willing</span>
            <span class="center" aria-hidden="true">Exp.</span>
            <span aria-hidden="true">Limit</span>
            <span aria-hidden="true">Position</span>
            <span aria-hidden="true">Partners</span>
            <span :class="{ center: lastColumn === 'Talk' }" aria-hidden="true">{{
              lastColumn
            }}</span>
          </div>
          <ul class="full-list">
            <template v-for="kink in group.kinks" :key="kink.id">
              <slot name="row" :kink="kink" />
            </template>
          </ul>
        </div>
        <div class="full-foot">
          <slot name="foot" :section="section" />
          <button
            v-if="nextOf(section)"
            type="button"
            class="button quiet next"
            @click="jump(nextOf(section)!.id)"
          >
            Next: <CategoryIcon :id="nextOf(section)!.id" />{{ nextOf(section)!.label }}
          </button>
          <span v-else class="muted small">This is the last category.</span>
        </div>
      </details>
    </div>
    <KinkSettings v-if="settingsOpen" @close="settingsOpen = false" />
  </div>
</template>
