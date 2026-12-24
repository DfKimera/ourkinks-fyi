<script setup lang="ts">
import type { Kink } from '@/domain/catalogue'
import { useCatalogue } from '@/stores/catalogue'
import DropdownChoices from './DropdownChoices.vue'
import NumberDrag from './NumberDrag.vue'
import { useKinkAnswer } from './useKinkAnswer'

const props = defineProps<{ kink: Kink }>()
defineEmits<{ notes: [] }>()
const { parameters } = useCatalogue()
const { answered, hasNotes, interest, willingness, experience, limit, position, presentations } =
  useKinkAnswer(() => props.kink)
</script>

<template>
  <li class="full-row" :class="{ answered, noted: hasNotes }" :aria-label="kink.label">
    <span class="full-name" :title="kink.description ?? undefined"
      >{{ kink.label }}<span class="sr">, {{ answered ? 'answered' : 'not answered' }}</span></span
    >
    <span class="cell">
      <small aria-hidden="true">Interest</small>
      <NumberDrag
        v-model="interest"
        :label="`Interest, ${kink.label}`"
        :steps="parameters.scales.interest"
        allow-na
      />
    </span>
    <span class="cell">
      <small aria-hidden="true">Willingness</small>
      <NumberDrag
        :model-value="willingness"
        :label="`Willingness, ${kink.label}`"
        :steps="parameters.scales.willingness"
        @update:model-value="willingness = $event as number | undefined"
      />
    </span>
    <span class="cell">
      <small aria-hidden="true">Experience</small>
      <NumberDrag
        :model-value="experience"
        :label="`Experience, ${kink.label}`"
        :steps="parameters.scales.experience"
        @update:model-value="experience = $event as number | undefined"
      />
    </span>
    <select
      v-model="limit"
      class="pick"
      :class="{ set: limit }"
      :aria-label="`Limit, ${kink.label}`"
    >
      <option :value="undefined">No limit</option>
      <option v-for="option in parameters.limits" :key="option.id" :value="option.id">
        {{ option.label }}
      </option>
    </select>
    <select
      v-model="position"
      class="pick"
      :class="{ set: position }"
      :aria-label="`Position, ${kink.label}`"
    >
      <option :value="undefined">Position</option>
      <option v-for="option in parameters.kinkPositions" :key="option.id" :value="option.id">
        {{ option.label }}
      </option>
    </select>
    <DropdownChoices
      v-model="presentations"
      :label="`Partners, ${kink.label}`"
      :options="parameters.presentations"
      placeholder="Any partner"
    />
    <button
      type="button"
      class="note-button"
      :aria-label="`${hasNotes ? 'Edit notes' : 'Add notes'}, ${kink.label}`"
      @click="$emit('notes')"
    >
      {{ hasNotes ? 'Edit notes' : 'Add notes' }}
    </button>
  </li>
</template>
