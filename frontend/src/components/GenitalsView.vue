<script setup lang="ts">
import { computed } from 'vue'
import {
  COMFORT_LABELS,
  GENITAL_PARTS,
  ORIGIN_LABELS,
  PART_LABELS,
  PARTNER_LABELS,
} from '@/domain/genitals'
import type { Genitals } from '@/domain/profile'
import BadgeList, { type Badge } from './BadgeList.vue'

const props = defineProps<{ section: Genitals }>()
const TONES = { comfortable: 'good', uncomfortable: 'stop', unsure: 'care' } as const
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1)
const parts = computed(() =>
  GENITAL_PARTS.flatMap((part) => {
    const answer = props.section.parts?.[part]
    if (!answer) return []
    const { origin, comfort } = answer
    const badges: Badge[] = [
      ...(origin ? [{ label: capital(ORIGIN_LABELS[origin].view) }] : []),
      ...(comfort ? [{ label: capital(COMFORT_LABELS[comfort].view), tone: TONES[comfort] }] : []),
    ]
    return { label: PART_LABELS[part], badges }
  }),
)
const PARTNER_TONES = { yes: 'good', maybe: 'care', no: 'stop' } as const
const partners = computed(() =>
  GENITAL_PARTS.flatMap((part) => {
    const answer = props.section.partners?.[part]
    if (!answer) return []
    return { label: `${PART_LABELS[part]}: ${PARTNER_LABELS[answer]}`, tone: PARTNER_TONES[answer] }
  }),
)
</script>

<template>
  <dl class="pairs">
    <div v-for="part in parts" :key="part.label">
      <dt>{{ part.label }}</dt>
      <dd><BadgeList v-if="part.badges.length" :badges="part.badges" /></dd>
    </div>
    <div v-if="partners.length">
      <dt>Comfortable with a partner’s</dt>
      <dd><BadgeList :badges="partners" /></dd>
    </div>
  </dl>
</template>
