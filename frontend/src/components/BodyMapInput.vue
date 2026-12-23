<script setup lang="ts">
import { computed, ref } from 'vue'
import { BODY_SEGMENTS, BODY_VIEWS, type BodyLevel, type SegmentId } from '@/domain/body'
import type { BodyMap, Stroke } from '@/domain/profile'
import { useCatalogue } from '@/stores/catalogue'
import BodyFigure, { type BodyTool } from './BodyFigure.vue'
import CommentInput from './CommentInput.vue'
import { useBodyLevels } from './useBodyLevels'

const props = defineProps<{ map: BodyMap; kind: 'touch' | 'pain' }>()
const store = useCatalogue()
const { colors, labels } = useBodyLevels(() => props.kind)

const tool = ref<BodyTool>('fill')
const level = ref<BodyLevel | null>('ok')
const brush = ref(0.06)
const history = ref<string[]>([])
const groups = computed(() => [...new Set(BODY_SEGMENTS.map((segment) => segment.group))])

function change(update: (map: BodyMap) => void) {
  // The map is a reactive part of the profile in the store.
  const map = props.map
  history.value = [...history.value.slice(-49), JSON.stringify({ s: map.segments, k: map.strokes })]
  update(map)
}
function undo() {
  const last = history.value.pop()
  if (!last) return
  const map = props.map
  const { s, k } = JSON.parse(last) as { s?: BodyMap['segments']; k?: Stroke[] }
  map.segments = s ?? {}
  map.strokes = k ?? []
}
const setSegment = (id: SegmentId, value: BodyLevel | null) =>
  change((map) => {
    const segments = { ...map.segments }
    if (value) segments[id] = value
    else delete segments[id]
    map.segments = segments
  })
const fill = (id: SegmentId) =>
  setSegment(id, props.map.segments?.[id] === level.value ? null : level.value)
const addStroke = (stroke: Stroke) =>
  change((map) => (map.strokes = [...(map.strokes ?? []), stroke]))
const erase = (stroke: Stroke) =>
  change((map) => (map.strokes = (map.strokes ?? []).filter((item) => item !== stroke)))

const TOOLS: { id: BodyTool; label: string }[] = [
  { id: 'fill', label: 'Color a zone' },
  { id: 'draw', label: 'Draw' },
  { id: 'erase', label: 'Erase drawing' },
]
</script>

<template>
  <div class="stack">
    <div class="body-tools">
      <fieldset class="segmented">
        <legend class="sr">Tool</legend>
        <label v-for="item in TOOLS" :key="item.id">
          <input v-model="tool" type="radio" class="sr" :name="`tool-${kind}`" :value="item.id" />
          <span>{{ item.label }}</span>
        </label>
      </fieldset>
      <fieldset v-if="tool !== 'erase'" class="levels">
        <legend class="sr">Level</legend>
        <label v-for="item in store.parameters.bodyLevels" :key="item.id" class="level">
          <input v-model="level" type="radio" class="sr" :name="`level-${kind}`" :value="item.id" />
          <span><i :style="{ background: item.color }" />{{ labels[item.id] }}</span>
        </label>
      </fieldset>
      <label v-if="tool === 'draw'" class="brush">
        Brush size <input v-model.number="brush" type="range" min="0.02" max="0.15" step="0.01" />
      </label>
      <button type="button" class="button quiet" :disabled="!history.length" @click="undo">
        Undo
      </button>
    </div>
    <p v-if="tool === 'fill'" class="muted small">Select a zone again to remove its color.</p>
    <div class="figures">
      <BodyFigure
        v-for="view in BODY_VIEWS"
        :key="view"
        :view="view"
        :map="map"
        :colors="colors"
        :level-labels="labels"
        :tool="tool"
        :level="level"
        :brush="brush"
        @fill="fill"
        @stroke="addStroke"
        @erase="erase"
      />
    </div>
    <details class="panel">
      <summary>Use a list instead</summary>
      <div class="segment-lists">
        <fieldset v-for="group in groups" :key="group">
          <legend>{{ group }}</legend>
          <label
            v-for="s in BODY_SEGMENTS.filter((item) => item.group === group)"
            :key="s.id"
            class="segment-select"
          >
            <span>{{ s.label }}</span>
            <select
              :value="map.segments?.[s.id] ?? ''"
              @change="
                setSegment(
                  s.id,
                  (($event.target as HTMLSelectElement).value || null) as BodyLevel | null,
                )
              "
            >
              <option value="">Not answered</option>
              <option v-for="item in store.parameters.bodyLevels" :key="item.id" :value="item.id">
                {{ labels[item.id] }}
              </option>
            </select>
          </label>
        </fieldset>
      </div>
    </details>
    <!-- eslint-disable-next-line vue/no-mutating-props -->
    <CommentInput v-model="map.comments" />
  </div>
</template>
