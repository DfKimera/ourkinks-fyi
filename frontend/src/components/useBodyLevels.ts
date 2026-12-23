import { computed } from 'vue'
import type { BodyLevel } from '@/domain/body'
import { useCatalogue } from '@/stores/catalogue'

export function useBodyLevels(kind: () => 'touch' | 'pain') {
  const store = useCatalogue()
  const by = (pick: (level: { label: string; painLabel: string; color: string }) => string) =>
    Object.fromEntries(store.parameters.bodyLevels.map((l) => [l.id, pick(l)])) as Record<
      BodyLevel,
      string
    >
  return {
    colors: computed(() => by((level) => level.color)),
    labels: computed(() => by((level) => (kind() === 'pain' ? level.painLabel : level.label))),
  }
}
