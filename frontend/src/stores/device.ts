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
  return { adult }
})
