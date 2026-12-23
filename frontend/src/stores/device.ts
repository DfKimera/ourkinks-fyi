import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export interface RememberedProfile {
  alias: string
  link: string
}

const read = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '') as T
  } catch {
    return fallback
  }
}

/** Data on this device. Links are here only if the user agrees. */
export const useDevice = defineStore('device', () => {
  const adult = ref(read('okf:adult', false))
  const remembered = ref(read<RememberedProfile[]>('okf:profiles', []))
  watch(adult, (value) => localStorage.setItem('okf:adult', JSON.stringify(value)))
  watch(
    remembered,
    (value) => {
      if (value.length) localStorage.setItem('okf:profiles', JSON.stringify(value))
      else localStorage.removeItem('okf:profiles')
    },
    { deep: true },
  )
  const forget = (link: string) => {
    remembered.value = remembered.value.filter((item) => item.link !== link)
  }
  const remember = (alias: string, link: string) => {
    forget(link)
    remembered.value.push({ alias, link })
  }
  return { adult, remembered, remember, forget }
})
