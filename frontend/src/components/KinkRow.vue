<script setup lang="ts">
import { computed } from 'vue'
import type { Kink } from '@/domain/catalogue'
import { useCatalogue } from '@/stores/catalogue'
import DropdownChoices from './DropdownChoices.vue'
import KinkInfo from './KinkInfo.vue'
import KinkPreview from './KinkPreview.vue'
import NumberDrag from './NumberDrag.vue'
import { SIDE_NAMES } from './sides'
import { useDevice } from '@/stores/device'
import { useKinkAnswer } from './useKinkAnswer'

const props = defineProps<{ kink: Kink }>()
defineEmits<{ notes: [] }>()
const { parameters } = useCatalogue()
const device = useDevice()
const names = computed(() => SIDE_NAMES[props.kink.sides].form)
const {
  interest,
  answered,
  hasNotes,
  interestGiving,
  interestReceiving,
  willingness,
  experience,
  variants,
  limit,
  position,
  presentations,
} = useKinkAnswer(() => props.kink)
</script>

<template>
  <li
    class="full-row"
    :class="{ answered, noted: hasNotes, short: !kink.hasPosition }"
    :aria-label="kink.label"
  >
    <div class="full-name">
      {{ kink.label }}<span class="sr">, {{ answered ? 'answered' : 'not answered' }}</span> {{ ' '
      }}<KinkInfo :kink="kink" />
      <small v-if="kink.description" class="muted">{{ kink.description }}</small>
      <DropdownChoices
        v-if="kink.variants.length"
        v-model="variants"
        class="types"
        :label="`Types, ${kink.label}`"
        :options="kink.variants"
        placeholder="Which types?"
      />
    </div>
    <span v-if="kink.sides === 'one'" class="cell one">
      <small aria-hidden="true">Interest</small>
      <NumberDrag
        v-model="interest"
        :label="`Interest, ${kink.label}`"
        :steps="parameters.scales.interest"
        allow-na
      />
    </span>
    <span v-if="kink.sides !== 'one'" class="cell" :class="kink.sides">
      <small aria-hidden="true">{{ names.short[0] }}</small>
      <NumberDrag
        v-model="interestGiving"
        :label="`${names.long[0]}, ${kink.label}`"
        :steps="parameters.scales.interest"
        allow-na
      />
    </span>
    <span v-if="kink.sides !== 'one'" class="cell" :class="kink.sides">
      <small aria-hidden="true">{{ names.short[1] }}</small>
      <NumberDrag
        v-model="interestReceiving"
        :label="`${names.long[1]}, ${kink.label}`"
        :steps="parameters.scales.interest"
        allow-na
      />
    </span>
    <span class="cell">
      <small aria-hidden="true">Willing</small>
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
      v-if="kink.hasPosition"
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
    <span v-else class="gap" aria-hidden="true" />
    <DropdownChoices
      v-model="presentations"
      :label="`Partners, ${kink.label}`"
      :options="parameters.presentations"
      placeholder="Any partners"
      any
    />
    <button
      type="button"
      class="note-button"
      :aria-label="`${hasNotes ? 'Edit notes' : 'Add notes'}, ${kink.label}`"
      @click="$emit('notes')"
    >
      {{ hasNotes ? 'Edit notes' : 'Add notes' }}
    </button>
    <KinkPreview v-if="device.detailed" :kink="kink" />
  </li>
</template>
