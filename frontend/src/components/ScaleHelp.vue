<script setup lang="ts">
import { useCatalogue } from '@/stores/catalogue'

/** `editing`: also explains how to change the list. */
defineProps<{ editing?: boolean }>()
const store = useCatalogue()
</script>

<template>
  <details class="explain">
    <summary><i aria-hidden="true">i</i>What do the numbers mean?</summary>
    <p>
      <strong>Giving</strong> means that you do it to or for another person.
      <strong>Receiving</strong> means that another person does it to you. A kink without sides has
      one number. For things that a person wears, the two numbers are for you (<strong>On me</strong
      >) and for a partner.
    </p>
    <div class="scale-help">
      <div
        v-for="(steps, id) in {
          'Interest (giving and receiving)': store.parameters.scales.interest,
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
    <template v-if="editing">
      <p>
        Drag a number up or down to change it, or click it to add one. On a touch screen, drag
        sideways. Drag below 0 to remove the answer. Drag more for “N/A”, if the kink does not apply
        to you.
      </p>
      <p class="full-legend">
        <span><i />Not answered</span>
        <span><i class="answered" />Answered</span>
        <span><i class="noted" />Has notes</span>
      </p>
    </template>
  </details>
</template>
