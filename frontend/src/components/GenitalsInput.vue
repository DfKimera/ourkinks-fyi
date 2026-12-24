<script setup lang="ts">
import { useId } from 'vue'
import {
  COMFORT_LABELS,
  GENITAL_COMFORTS,
  GENITAL_ORIGINS,
  GENITAL_PARTS,
  ORIGIN_LABELS,
  PART_LABELS,
  type GenitalPart,
} from '@/domain/genitals'
import type { Genitals } from '@/domain/profile'

const props = defineProps<{ section: Genitals }>()
const name = useId()

const DETAILS = [
  {
    key: 'origin',
    legend: 'How I got it',
    options: GENITAL_ORIGINS.map((id) => ({ id, label: ORIGIN_LABELS[id].form })),
  },
  {
    key: 'comfort',
    legend: 'How I feel about it',
    options: GENITAL_COMFORTS.map((id) => ({ id, label: COMFORT_LABELS[id].form })),
  },
] as const

function toggle(part: GenitalPart) {
  // The section is a reactive part of the profile in the store.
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
    <div
      v-for="part in GENITAL_PARTS"
      :key="part"
      class="role"
      :class="{ picked: section.parts?.[part] }"
    >
      <label class="choice big">
        <input type="checkbox" :checked="!!section.parts?.[part]" @change="toggle(part)" />
        <span>{{ PART_LABELS[part] }}</span>
      </label>
      <template v-if="section.parts?.[part]">
        <fieldset v-for="detail in DETAILS" :key="detail.key" class="choices single">
          <legend>
            <span class="sr">{{ PART_LABELS[part] }}: </span>{{ detail.legend }}
            <small class="muted">Choose one</small>
          </legend>
          <label v-for="option in detail.options" :key="option.id" class="choice">
            <input
              type="radio"
              :name="`${name}-${part}-${detail.key}`"
              :checked="section.parts[part]![detail.key] === option.id"
              @change="setDetail(part, detail.key, option.id)"
            />
            <span>{{ option.label }}</span>
          </label>
          <label class="choice">
            <input
              type="radio"
              :name="`${name}-${part}-${detail.key}`"
              :checked="!section.parts[part]![detail.key]"
              @change="setDetail(part, detail.key)"
            />
            <span>No answer</span>
          </label>
        </fieldset>
      </template>
    </div>
  </div>
</template>
