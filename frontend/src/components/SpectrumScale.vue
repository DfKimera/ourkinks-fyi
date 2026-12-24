<script setup lang="ts">
import type { Range } from '@/domain/profile'
import { describePoint, NAME_BORDERS } from '@/domain/spectrum'

export interface Mark {
  label?: string
  tone?: string
  points?: number[]
  ranges?: Range[]
}
defineProps<{ marks: Mark[] }>()
const width = (range: Range) => `${Math.max(1, Math.abs(range.to - range.from))}%`
const describe = ({ points = [], ranges = [] }: Mark) =>
  [
    ...points.map(describePoint),
    ...ranges.map(({ from, to }) => `${describePoint(from)} to ${describePoint(to).toLowerCase()}`),
  ].join(', ')
</script>

<template>
  <div class="spectrum">
    <div v-for="(mark, i) in marks" :key="i" class="spectrum-row">
      <span v-if="mark.label" class="spectrum-name">{{ mark.label }}</span>
      <div class="track" :data-tone="mark.tone">
        <span class="sr">{{ describe(mark) }}</span>
        <i v-for="border in NAME_BORDERS" :key="border" :style="{ left: `${border}%` }" />
        <span
          v-for="(range, j) in mark.ranges"
          :key="`r${j}`"
          class="range"
          :style="{ left: `${Math.min(range.from, range.to)}%`, width: width(range) }"
        />
        <span
          v-for="(p, j) in mark.points"
          :key="`p${j}`"
          class="point"
          :style="{ left: `${p}%` }"
        />
      </div>
    </div>
    <div class="spectrum-row" aria-hidden="true">
      <span v-if="marks.some((m) => m.label)" class="spectrum-name" />
      <div class="ends">
        <span>Hyper masculine</span><span>Androgynous</span><span>Hyper feminine</span>
      </div>
    </div>
  </div>
</template>
