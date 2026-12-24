<script setup lang="ts">
import { computed, type WritableComputedRef } from 'vue'
import type { Kink } from '@/domain/catalogue'
import { useCatalogue } from '@/stores/catalogue'
import ChoiceInput from './ChoiceInput.vue'
import NotesInput from './NotesInput.vue'
import KinkInfo from './KinkInfo.vue'
import KinkPreview from './KinkPreview.vue'
import ScaleInput from './ScaleInput.vue'
import { SIDE_NAMES } from './sides'
import { useKinkAnswer } from './useKinkAnswer'

const props = defineProps<{ kink: Kink; category: string }>()
const store = useCatalogue()
const answer = useKinkAnswer(() => props.kink)
const names = computed(() => SIDE_NAMES[props.kink.sides].form)
const { answered, interest, interestGiving, interestReceiving, experience, willingness } = answer
const { variants, presentations, notes, clear } = answer

const single = (source: WritableComputedRef<string | undefined>) =>
  computed<string[] | undefined>({
    get: () => (source.value ? [source.value] : []),
    set: (value) => (source.value = value?.[0]),
  })
const limit = single(answer.limit as WritableComputedRef<string | undefined>)
const position = single(answer.position as WritableComputedRef<string | undefined>)
</script>

<template>
  <article class="kink-card" :aria-label="kink.label">
    <header>
      <div>
        <div class="named">
          <h2>{{ kink.label }}</h2>
          <KinkInfo :kink="kink" />
        </div>
        <p v-if="kink.description" class="small">{{ kink.description }}</p>
        <p class="muted small">
          {{ category }}<template v-if="kink.group">, {{ kink.group }}</template>
        </p>
      </div>
      <button v-if="answered" type="button" class="link" @click="clear">Remove my answer</button>
      <span v-else class="muted small">Not answered</span>
    </header>
    <KinkPreview :kink="kink" />
    <ChoiceInput
      v-if="kink.variants.length"
      v-model="variants"
      legend="Which types?"
      :options="kink.variants"
    />
    <div class="scales">
      <ScaleInput
        v-if="kink.sides === 'one'"
        v-model="interest"
        legend="Interest"
        :steps="store.parameters.scales.interest"
        allow-na
      />
      <ScaleInput
        v-if="kink.sides !== 'one'"
        v-model="interestGiving"
        :legend="names.question[0]"
        :steps="store.parameters.scales.interest"
        allow-na
      />
      <ScaleInput
        v-if="kink.sides !== 'one'"
        v-model="interestReceiving"
        :legend="names.question[1]"
        :steps="store.parameters.scales.interest"
        allow-na
      />
      <ScaleInput
        v-model="willingness"
        legend="Willingness"
        :steps="store.parameters.scales.willingness"
      />
      <ScaleInput
        v-model="experience"
        legend="Experience"
        :steps="store.parameters.scales.experience"
      />
    </div>
    <ChoiceInput
      v-model="limit"
      legend="Is this a limit?"
      :options="store.parameters.limits"
      single
    />
    <ChoiceInput
      v-if="kink.hasPosition"
      v-model="position"
      legend="Your position"
      :options="store.parameters.kinkPositions"
      single
    />
    <ChoiceInput
      v-model="presentations"
      legend="With which partners?"
      :options="store.parameters.presentations"
      any="Any partners"
    />
    <NotesInput v-model="notes" label="Notes" :rows="2" />
  </article>
</template>
