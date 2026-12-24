<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ScaleStep } from '@/domain/catalogue'

type Value = number | 'na' | undefined
/** A number that the user drags up or down. A click adds one. */
const props = defineProps<{ label: string; steps: ScaleStep[]; allowNa?: boolean }>()
const model = defineModel<Value>()

const PIXELS_PER_STEP = 16
const options = computed<Value[]>(() => [
  ...(props.allowNa ? (['na'] as const) : []),
  undefined,
  ...props.steps.map((step) => step.value),
])
const blank = computed(() => options.value.indexOf(undefined))
const index = computed(() => options.value.indexOf(model.value))
const step = computed(() => props.steps.find((item) => item.value === model.value))
const text = computed(() => {
  if (model.value === 'na') return 'Does not apply to me'
  return step.value ? `${step.value.value}: ${step.value.label}` : 'Not answered'
})

function pick(next: number) {
  const value = options.value[Math.min(options.value.length - 1, Math.max(0, next))]
  if (value !== model.value) model.value = value
}

const drag = ref<{ x: number; y: number; from: number; moved: boolean } | null>(null)
function start(event: PointerEvent) {
  if (event.button !== 0) return
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  drag.value = { x: event.clientX, y: event.clientY, from: index.value, moved: false }
}
function move(event: PointerEvent) {
  if (!drag.value) return
  const distance = event.clientX - drag.value.x + (drag.value.y - event.clientY)
  if (Math.abs(distance) > 5) drag.value.moved = true
  if (drag.value.moved) pick(drag.value.from + Math.round(distance / PIXELS_PER_STEP))
}
function end() {
  if (drag.value && !drag.value.moved) {
    pick(index.value === options.value.length - 1 ? blank.value : index.value + 1)
  }
  drag.value = null
}
/** The browser started to scroll the page, so this was not a drag. */
function cancel() {
  if (drag.value) pick(drag.value.from)
  drag.value = null
}

function onKey(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const { key } = event
  if (key === 'ArrowUp' || key === 'ArrowRight') pick(index.value + 1)
  else if (key === 'ArrowDown' || key === 'ArrowLeft') pick(index.value - 1)
  else if (key === 'Home') pick(blank.value + 1)
  else if (key === 'End') pick(options.value.length - 1)
  else if (key === 'Backspace' || key === 'Delete') pick(blank.value)
  else if (key === 'n' && props.allowNa) pick(0)
  else if (/^\d$/.test(key) && options.value.includes(Number(key))) model.value = Number(key)
  else return
  event.preventDefault()
}
</script>

<template>
  <div
    class="number"
    :class="{ dragging: drag?.moved, set: model !== undefined }"
    role="slider"
    tabindex="0"
    :aria-label="label"
    :aria-valuemin="0"
    :aria-valuemax="options.length - 1"
    :aria-valuenow="index"
    :aria-valuetext="text"
    :title="text"
    :style="{ '--c': step?.color, '--h': step ? `${(step.value / 5) * 100}%` : '0%' }"
    @pointerdown="start"
    @pointermove="move"
    @pointerup="end"
    @pointercancel="cancel"
    @keydown="onKey"
  >
    <span>{{ model === 'na' ? 'N/A' : (model ?? '–') }}</span>
  </div>
</template>
