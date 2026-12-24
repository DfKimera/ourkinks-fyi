import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const read = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '') as T
  } catch {
    return fallback
  }
}

export const useDevice = defineStore('device', () => {
  const adult = ref(read('okf:adult', false))
  watch(adult, (value) => localStorage.setItem('okf:adult', JSON.stringify(value)))
  /** The kink lists show a photo and an explanation in each row. */
  const detailed = ref(read('okf:detailed', false))
  watch(detailed, (value) => localStorage.setItem('okf:detailed', JSON.stringify(value)))
  return { adult, detailed }
})
