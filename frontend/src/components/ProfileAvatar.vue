<script setup lang="ts">
import { computed } from 'vue'
import { avatarOf, describeAvatar } from '@/domain/avatar'
import {
  ACCENT_COLORS,
  ANIMAL_PARTS,
  BACKDROP_COLORS,
  COAT_COLORS,
  EXTRA_PARTS,
  FIXED_COLORS,
  type Paint,
} from './avatarShapes'

/** The animal of a profile. Use `ProfileTag` to show it with the name. */
const props = defineProps<{ picture: string; decorative?: boolean }>()
const avatar = computed(() => avatarOf(props.picture))
const parts = computed(() => [
  ...ANIMAL_PARTS[avatar.value.animal],
  ...EXTRA_PARTS[avatar.value.extra],
])
const colors = computed<Record<Paint, string>>(() => ({
  ...COAT_COLORS[avatar.value.coat],
  ...FIXED_COLORS,
  accent: ACCENT_COLORS[avatar.value.accent]!,
}))
const label = computed(() => describeAvatar(avatar.value))
</script>

<template>
  <svg
    class="avatar"
    viewBox="0 0 100 100"
    :role="decorative ? undefined : 'img'"
    :aria-label="decorative ? undefined : label"
    :aria-hidden="decorative || undefined"
  >
    <title v-if="!decorative">{{ label }}</title>
    <rect width="100" height="100" :fill="BACKDROP_COLORS[avatar.backdrop]" />
    <template v-for="(part, index) in parts" :key="index">
      <path
        v-for="side in part.mirror ? 2 : 1"
        :key="side"
        :d="part.d"
        :fill="part.fill ? colors[part.fill] : 'none'"
        :stroke="part.line && colors[part.line]"
        :stroke-width="part.line && 2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        :transform="side === 2 ? 'matrix(-1 0 0 1 100 0)' : undefined"
      />
    </template>
  </svg>
</template>
