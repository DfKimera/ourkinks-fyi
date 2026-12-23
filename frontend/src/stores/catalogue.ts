import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import { api } from '@/api/client'
import { catalogueSchema, type Catalogue } from '@/domain/catalogue'
import snapshot from '@/domain/catalogue.snapshot.json'

const KEY = 'okf:catalogue'

function initial(): Catalogue {
  const bundled = catalogueSchema.parse(snapshot)
  try {
    const cached = catalogueSchema.parse(JSON.parse(localStorage.getItem(KEY) ?? ''))
    return cached.version >= bundled.version ? cached : bundled
  } catch {
    return bundled
  }
}

export const useCatalogue = defineStore('catalogue', () => {
  const catalogue = shallowRef(initial())
  const parameters = computed(() => catalogue.value.parameters)

  /** Gets the latest catalogue. If there is no network, the current one stays. */
  async function refresh() {
    try {
      const latest = catalogueSchema.parse(await api.catalogue())
      if (latest.version <= catalogue.value.version) return
      catalogue.value = latest
      localStorage.setItem(KEY, JSON.stringify(latest))
    } catch {
      // The application works with the catalogue that it has.
    }
  }
  return { catalogue, parameters, refresh }
})
