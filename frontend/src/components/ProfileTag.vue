<script setup lang="ts">
import ProfileAvatar from './ProfileAvatar.vue'

/** The animal and the name of a profile. Use it each time that the page refers to a person. */
withDefaults(
  defineProps<{
    name: string
    /** Not there if the profile came from an old file. */
    picture?: string
    size?: 'small' | 'medium' | 'large'
    /** The color of the person in a comparison. */
    side?: 'a' | 'b'
    /** The element for the name. */
    as?: string
    /** Hides the text of the picture from screen readers, for example in a heading. */
    decorative?: boolean
  }>(),
  { picture: undefined, size: 'medium', side: undefined, as: 'span' },
)
</script>

<template>
  <span class="profile-tag" :class="size" :data-side="side">
    <ProfileAvatar v-if="picture" :picture="picture" :decorative="decorative || size === 'small'" />
    <span class="who">
      <component :is="as" class="who-name"
        ><slot>{{ name }}</slot></component
      >
      <slot name="after" />
    </span>
  </span>
</template>
