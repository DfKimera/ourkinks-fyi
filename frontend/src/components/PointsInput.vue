<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Presentation } from '@/domain/profile'
import { describePoint, LAST_STOP, pointOf, stopOf } from '@/domain/spectrum'
import SpectrumScale from './SpectrumScale.vue'

const model = defineModel<Presentation[] | undefined>()
const points = computed(() => model.value ?? [])

/** Most people have one name, so the page asks for this only if there is more than one point. */
const named = ref(points.value.some((item) => item.name))
const canName = computed(() => points.value.length > 1)
const update = (index: number, change: Partial<Presentation>) => {
  model.value = points.value.map((item, i) => (i === index ? { ...item, ...change } : item))
}
const withoutNames = () =>
  points.value.map((item) => {
    const rest = { ...item }
    delete rest.name
    return rest
  })
function setNamed(value: boolean) {
  named.value = value
  if (!value) model.value = withoutNames()
}
// Other people must not get a name that the page does not show here.
watch(canName, (value) => {
  if (!value && named.value) setNamed(false)
})
</script>

<template>
  <div>
    <SpectrumScale :marks="[{ points: points.map((item) => item.point) }]" />
    <div v-for="(item, i) in points" :key="i" class="slider-row">
      <input
        type="range"
        min="0"
        :max="LAST_STOP"
        :value="stopOf(item.point)"
        :aria-label="`Gender presentation ${i + 1}`"
        :aria-valuetext="describePoint(item.point)"
        @input="update(i, { point: pointOf(Number(($event.target as HTMLInputElement).value)) })"
      />
      <span class="slider-text">{{ describePoint(item.point) }}</span>
      <button type="button" class="link" @click="model = points.filter((_, j) => j !== i)">
        Remove
      </button>
      <label v-if="named && canName" class="field inline point-name">
        <span
          >Name<span class="sr"> for presentation {{ i + 1 }}</span></span
        >
        <input
          :value="item.name"
          maxlength="80"
          autocomplete="off"
          @input="update(i, { name: ($event.target as HTMLInputElement).value })"
        />
      </label>
    </div>
    <div class="actions">
      <button
        v-if="points.length < 5"
        type="button"
        class="button quiet"
        @click="model = [...points, { point: 50 }]"
      >
        {{ points.length ? 'Add another point' : 'Add a point' }}
      </button>
      <label v-if="canName" class="choice big">
        <input
          type="checkbox"
          :checked="named"
          @change="setNamed(($event.target as HTMLInputElement).checked)"
        />
        <span>I use different names for these</span>
      </label>
    </div>
  </div>
</template>
