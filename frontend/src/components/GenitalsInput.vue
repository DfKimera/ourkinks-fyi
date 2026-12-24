<script setup lang="ts">
import {
  COMFORT_LABELS,
  GENITAL_COMFORTS,
  GENITAL_ORIGINS,
  GENITAL_PARTS,
  ORIGIN_LABELS,
  PART_LABELS,
  PARTNER_ANSWERS,
  PARTNER_LABELS,
  type GenitalPart,
} from '@/domain/genitals'
import type { Genitals } from '@/domain/profile'
import ChoiceInput from './ChoiceInput.vue'

const props = defineProps<{ section: Genitals }>()

const ORIGINS = GENITAL_ORIGINS.map((id) => ({ id, label: ORIGIN_LABELS[id].form }))
const COMFORTS = GENITAL_COMFORTS.map((id) => ({ id, label: COMFORT_LABELS[id].form }))
const ANSWERS = PARTNER_ANSWERS.map((id) => ({ id, label: PARTNER_LABELS[id] }))
/** The page does not ask who has an anus. */
const OWN_PARTS = ['penis', 'vagina'] as const

// The section is a reactive part of the profile in the store.
function toggle(part: GenitalPart) {
  const section = props.section
  const parts = { ...section.parts }
  if (parts[part]) delete parts[part]
  else parts[part] = {}
  section.parts = parts
}
function setDetail(part: GenitalPart, key: 'origin' | 'comfort', value?: string) {
  const answer = props.section.parts![part] as Record<string, unknown>
  if (value) answer[key] = value
  else delete answer[key]
}
function setAnus(value?: string) {
  const section = props.section
  const parts = { ...section.parts } as Record<string, unknown>
  if (value) parts.anus = { ...section.parts?.anus, comfort: value }
  else delete parts.anus
  section.parts = parts as Genitals['parts']
}
function setPartner(part: GenitalPart, value?: string) {
  const section = props.section
  const partners = { ...section.partners } as Record<string, unknown>
  if (value) partners[part] = value
  else delete partners[part]
  section.partners = partners as Genitals['partners']
}
const list = (value: string | undefined) => (value ? [value] : [])
</script>

<template>
  <div class="stack">
    <div class="panel prose stack">
      <p>
        This information may help a potential playmate to understand you, respect your boundaries,
        and to see if you're compatible or attracted to each other. However, you absolutely do not
        have to answer these questions if you do not feel comfortable or safe doing so. If you opt
        out, the section will simply not appear in your profile, and will not be used in any
        comparisons. Nothing else is affected.
      </p>
      <p class="muted small">
        You can hide this section from specific share links, so not everyone you share with can see
        it.
      </p>
    </div>
    <h2>Your body</h2>
    <div
      v-for="part in OWN_PARTS"
      :key="part"
      class="role"
      :class="{ picked: section.parts?.[part] }"
    >
      <label class="choice big">
        <input type="checkbox" :checked="!!section.parts?.[part]" @change="toggle(part)" />
        <span>{{ PART_LABELS[part] }}</span>
      </label>
      <template v-if="section.parts?.[part]">
        <ChoiceInput
          single
          :model-value="list(section.parts[part]!.origin)"
          :legend="`${PART_LABELS[part]}: how I got it`"
          :options="ORIGINS"
          @update:model-value="setDetail(part, 'origin', $event?.[0])"
        />
        <ChoiceInput
          single
          :model-value="list(section.parts[part]!.comfort)"
          :legend="`${PART_LABELS[part]}: how I feel about it`"
          :options="COMFORTS"
          @update:model-value="setDetail(part, 'comfort', $event?.[0])"
        />
      </template>
    </div>
    <div class="role" :class="{ picked: section.parts?.anus }">
      <ChoiceInput
        single
        :model-value="list(section.parts?.anus?.comfort)"
        legend="Anus: how I feel about it"
        :options="COMFORTS"
        @update:model-value="setAnus($event?.[0])"
      />
    </div>
    <h2>A partner’s body</h2>
    <p>Are you comfortable with these parts of a partner?</p>
    <ChoiceInput
      v-for="part in GENITAL_PARTS"
      :key="part"
      single
      :model-value="list(section.partners?.[part])"
      :legend="`A partner’s ${PART_LABELS[part].toLowerCase()}`"
      :options="ANSWERS"
      @update:model-value="setPartner(part, $event?.[0])"
    />
  </div>
</template>
