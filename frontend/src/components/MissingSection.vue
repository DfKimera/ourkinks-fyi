<script setup lang="ts">
import ProfileTag from './ProfileTag.vue'

/** Tells why a comparison cannot show a section. */
defineProps<{ people: { name: string; picture?: string; side: 'a' | 'b' }[] }>()
</script>

<template>
  <p class="muted">
    <template v-if="people.length">
      Not shared by
      <template v-for="(person, index) in people" :key="person.side"
        >{{ index ? ' and ' : '' }}<ProfileTag v-bind="person" size="small"
      /></template>
    </template>
    <template v-else>At least one of you did not answer this section.</template>
  </p>
</template>
