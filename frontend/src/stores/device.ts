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
  const remembered = (name: string) => {
    const value = ref(read(`okf:${name}`, false))
    watch(value, (next) => localStorage.setItem(`okf:${name}`, JSON.stringify(next)))
    return value
  }
  return {
    adult: remembered('adult'),
    /** The kink lists show a photo and an explanation in each row. */
    detailed: remembered('detailed'),
    /** The kink lists show one category at a time. */
    oneCategory: remembered('one-category'),
    /** The kink list of the editor has only the common kinks. */
    shortList: remembered('short-list'),
  }
})
