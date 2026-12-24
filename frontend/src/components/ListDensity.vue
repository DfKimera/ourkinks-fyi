<script setup lang="ts">
import { useDevice } from '@/stores/device'

const device = useDevice()
const VIEWS = [
  { label: 'Compact', detailed: false },
  { label: 'Detailed', detailed: true },
]
</script>

<template>
  <fieldset class="segmented">
    <legend class="sr">View</legend>
    <label v-for="view in VIEWS" :key="view.label">
      <input
        v-model="device.detailed"
        type="radio"
        class="sr"
        name="list-density"
        :value="view.detailed"
      />
      <span>{{ view.label }}</span>
    </label>
  </fieldset>
</template>
