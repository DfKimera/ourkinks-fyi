<script setup lang="ts">
import { computed } from 'vue'
import { BODY_LEVELS, BODY_SEGMENTS, BODY_VIEWS } from '@/domain/body'
import type { BodyMap } from '@/domain/profile'
import BadgeList from './BadgeList.vue'
import BodyFigure from './BodyFigure.vue'
import { useBodyLevels } from './useBodyLevels'

const props = defineProps<{ map: BodyMap; kind: 'touch' | 'pain' }>()
const { colors, labels } = useBodyLevels(() => props.kind)
const rows = computed(() =>
  BODY_LEVELS.map((level) => ({
    level,
    segments: BODY_SEGMENTS.filter((segment) => props.map.segments?.[segment.id] === level).map(
      ({ label }) => ({ label }),
    ),
  })).filter((row) => row.segments.length),
)
</script>

<template>
  <div class="stack body-view">
    <div class="figures compact">
      <BodyFigure
        v-for="view in BODY_VIEWS"
        :key="view"
        :view="view"
        :map="map"
        :colors="colors"
        :level-labels="labels"
      />
    </div>
    <ul class="body-legend">
      <li v-for="row in rows" :key="row.level">
        <strong><i :style="{ background: colors[row.level] }" />{{ labels[row.level] }}</strong>
        <BadgeList :badges="row.segments" small :style="{ '--tone': colors[row.level] }" />
      </li>
      <li v-if="map.strokes?.length" class="muted">The map also has drawings.</li>
    </ul>
    <p v-if="map.comments" class="notes quote">{{ map.comments }}</p>
  </div>
</template>
