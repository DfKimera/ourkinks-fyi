<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import ProfileTag from './ProfileTag.vue'

export interface NavItem {
  /** The ID of the element to show. */
  target: string
  icon: string
  label: string
  count?: number
}

/** Moves the page to a section, and shows which section is on the screen. */
const props = defineProps<{ items: NavItem[]; name: string; picture?: string }>()
const root = ref<HTMLElement>()
const current = ref<string | undefined>(props.items[0]?.target)
/** The name at the top of the page is not on the screen now. */
const past = ref(false)
const text = ({ label, count }: NavItem) => (count ? `${label} (${count})` : label)

function update() {
  const line = innerHeight * 0.3
  const passed = props.items.filter(
    ({ target }) => (document.getElementById(target)?.getBoundingClientRect().top ?? 1e9) <= line,
  )
  const end = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  current.value = (end ? props.items.at(-1) : (passed.at(-1) ?? props.items[0]))?.target
  past.value = (root.value?.getBoundingClientRect().top ?? 0) <= 16 && scrollY > 0
}
/** The fragment of the address is the key of the profile, so a normal link cannot be used. */
function go(target: string) {
  const element = document.getElementById(target)
  element?.scrollIntoView()
  element?.focus({ preventScroll: true })
}

let frame = 0
function schedule() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(update)
}
onMounted(() => {
  addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', schedule)
  update()
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  removeEventListener('scroll', schedule)
  removeEventListener('resize', schedule)
})
</script>

<template>
  <div ref="root" class="section-nav">
    <nav class="steps" aria-label="Sections of this profile">
      <button
        v-for="item in items"
        :key="item.target"
        type="button"
        :aria-current="current === item.target ? 'true' : undefined"
        @click="go(item.target)"
      >
        <span class="icon" aria-hidden="true">{{ item.icon }}</span>{{ text(item) }}
      </button>
    </nav>
    <ProfileTag :name="name" :picture="picture" size="small" :class="{ past }" />
    <!-- On a small screen, this replaces the buttons. -->
    <label class="section-select">
      <span class="sr">Go to section</span>
      <select :value="current" @change="go(($event.target as HTMLSelectElement).value)">
        <option v-for="item in items" :key="item.target" :value="item.target">
          {{ item.icon }} {{ text(item) }}
        </option>
      </select>
    </label>
  </div>
</template>
