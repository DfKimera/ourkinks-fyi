<script setup lang="ts">
import { computed, ref } from 'vue'
import { BODY_SEGMENTS, type BodyLevel, type BodyView, type SegmentId } from '@/domain/body'
import type { BodyMap, Stroke } from '@/domain/profile'
import { NECK, SHAPES, VIEW_SIZE } from './bodyShapes'

export type BodyTool = 'fill' | 'draw' | 'erase'

const props = defineProps<{
  view: BodyView
  map: BodyMap | undefined
  colors: Record<BodyLevel, string>
  levelLabels: Record<BodyLevel, string>
  tool?: BodyTool
  level?: BodyLevel | null
  brush?: number
}>()
const emit = defineEmits<{ fill: [SegmentId]; stroke: [Stroke]; erase: [Stroke] }>()

const size = computed(() => VIEW_SIZE[props.view])
const svg = ref<SVGSVGElement>()
const current = ref<Stroke | null>(null)
let erasing = false

const strokes = computed(() => [
  ...(props.map?.strokes ?? []).filter((stroke) => stroke.view === props.view),
  ...(current.value ? [current.value] : []),
])
const name = (id: SegmentId) => BODY_SEGMENTS.find((segment) => segment.id === id)!.label
const levelOf = (id: SegmentId) => props.map?.segments?.[id]
const mirror = computed(() => `translate(${size.value.width} 0) scale(-1 1)`)

const clamp = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 1000) / 1000
function position(event: PointerEvent): [number, number] {
  const box = svg.value!.getBoundingClientRect()
  return [
    clamp((event.clientX - box.left) / box.width),
    clamp((event.clientY - box.top) / box.height),
  ]
}
function pairs(points: number[]) {
  const out: [number, number][] = []
  for (let i = 0; i + 1 < points.length; i += 2) out.push([points[i]!, points[i + 1]!])
  return out
}
const toPolyline = (points: number[]) =>
  pairs(points)
    .map(([x, y]) => `${x * size.value.width},${y * size.value.height}`)
    .join(' ')

function eraseAt([x, y]: [number, number]) {
  const { width, height } = size.value
  for (const stroke of props.map?.strokes ?? []) {
    if (stroke.view !== props.view) continue
    const reach = (stroke.width * width) / 2 + 4
    if (
      pairs(stroke.points).some(([a, b]) => Math.hypot((a - x) * width, (b - y) * height) < reach)
    ) {
      emit('erase', stroke)
    }
  }
}

function down(event: PointerEvent) {
  if (props.tool !== 'draw' && props.tool !== 'erase') return
  event.preventDefault()
  svg.value!.setPointerCapture(event.pointerId)
  const point = position(event)
  if (props.tool === 'erase') {
    erasing = true
    eraseAt(point)
  } else if (props.level) {
    // Two equal points make a dot.
    current.value = {
      view: props.view,
      level: props.level,
      width: props.brush ?? 0.05,
      points: [...point, ...point],
    }
  }
}
function move(event: PointerEvent) {
  if (erasing) return eraseAt(position(event))
  const stroke = current.value
  if (!stroke) return
  const [x, y] = position(event)
  const [lastX, lastY] = stroke.points.slice(-2) as [number, number]
  if (Math.hypot(x - lastX, y - lastY) > 0.008) stroke.points.push(x, y)
}
function up() {
  erasing = false
  if (current.value) emit('stroke', current.value)
  current.value = null
}
</script>

<template>
  <figure class="figure" :class="`figure-${view}`">
    <svg
      ref="svg"
      :viewBox="`0 0 ${size.width} ${size.height}`"
      :class="[tool && `tool-${tool}`]"
      role="img"
      :aria-label="`${size.label} of the body. The list has the same information.`"
      @pointerdown="down"
      @pointermove="move"
      @pointerup="up"
      @pointercancel="up"
    >
      <path v-if="view !== 'soles'" :d="NECK" class="neck" />
      <g
        v-for="shape in SHAPES[view]"
        :key="shape.segment"
        class="segment"
        :data-segment="shape.segment"
        :style="{ fill: levelOf(shape.segment) && colors[levelOf(shape.segment)!] }"
        @click="tool === 'fill' && emit('fill', shape.segment)"
      >
        <title>
          {{ name(shape.segment) }}:
          {{ levelOf(shape.segment) ? levelLabels[levelOf(shape.segment)!] : 'Not answered' }}
        </title>
        <path :d="shape.path" />
        <path v-if="shape.mirror" :d="shape.path" :transform="mirror" />
      </g>
      <polyline
        v-for="(stroke, i) in strokes"
        :key="i"
        class="stroke"
        :points="toPolyline(stroke.points)"
        :style="{ stroke: colors[stroke.level] }"
        :stroke-width="stroke.width * size.width"
      />
    </svg>
    <figcaption>{{ size.label }}</figcaption>
  </figure>
</template>
