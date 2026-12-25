<script setup lang="ts">
/** A simple icon for a category, in the color of the text. A new category gets the dots. */
const LINES: Record<string, string> = {
  intimacy: 'M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z',
  sex: 'M12 3c1 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.2 1-3.6 2.2-4.8.3 1.6 1 2.4 1.8 2.8 0-3.5.5-6.5 1.5-9z',
  'group-sex':
    'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6.5 19c0-3.5 2-5.5 5.5-5.5s5.5 2 5.5 5.5M5 12a2 2 0 1 1 0-4M1.5 17.5c0-2 .9-3.2 2.5-3.5M19 12a2 2 0 1 0 0-4M22.5 17.5c0-2-.9-3.2-2.5-3.5',
  'sexual-fluids': 'M12 3.5s6.5 6.7 6.5 11a6.5 6.5 0 0 1-13 0c0-4.3 6.5-11 6.5-11z',
  'scent-play':
    'M7 20c-2.5-3 2.5-5 0-8s2.5-5 0-8M12 20c-2.5-3 2.5-5 0-8s2.5-5 0-8M17 20c-2.5-3 2.5-5 0-8s2.5-5 0-8',
  bondage:
    'M10 13.5a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7L12 5.8M14 10.5a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7L12 18.2',
  sm: 'M13 3 5 14h6l-1 7 8-11h-6z',
  'breath-play': 'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2 2 0 1 1-2 2',
  'medical-play': 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5z',
  'power-play': 'M4 18h16l1.5-10-5 4L12 5l-4.5 7-5-4z',
  'role-play':
    'M4 6c5 2 11 2 16 0v6c0 5-4 8-8 8s-8-3-8-8zM8 11h2.5M13.5 11H16M9 15c2 1.5 4 1.5 6 0',
  'animal-play':
    'M12 11.5c-3 0-5.5 3-5.5 5.5 0 1.8 1.3 2.8 2.7 2.8 1.1 0 1.8-.6 2.8-.6s1.7.6 2.8.6c1.4 0 2.7-1 2.7-2.8 0-2.5-2.5-5.5-5.5-5.5zM4.2 12.3a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8M9 7.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8M15 7.4a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8M19.8 12.3a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8',
  fetish: 'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3c-.8 1.3-2.2 2-4 2s-3.2-.7-4-2z',
}
defineProps<{ id: string }>()
</script>

<template>
  <svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path
      :d="LINES[id] ?? 'M6 12h.01M12 12h.01M18 12h.01'"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>
