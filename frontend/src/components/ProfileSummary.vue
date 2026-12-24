<script setup lang="ts">
import { computed } from 'vue'
import type { ProfileView } from '@/compare'
import { isKinkAnswered, SECTION_IDS, type SectionId } from '@/domain/profile'
import { DISCREET_SECTIONS, SECTION_INFO } from '@/domain/sections'
import { useCatalogue } from '@/stores/catalogue'
import AnswerView from './AnswerView.vue'
import BodyMapView from './BodyMapView.vue'
import DetailsView from './DetailsView.vue'
import GenitalsView from './GenitalsView.vue'
import SocialsView from './SocialsView.vue'
import SpectrumScale from './SpectrumScale.vue'
import { labelsOf } from './text'

const props = defineProps<{ view: ProfileView }>()
const store = useCatalogue()
const s = computed(() => props.view.profile.sections)
const p = computed(() => store.parameters)

const visible = computed(() =>
  SECTION_IDS.filter((id) => s.value[id] && !props.view.hidden.includes(id)),
)
const hidden = computed(() =>
  SECTION_IDS.filter((id) => props.view.hidden.includes(id) && !DISCREET_SECTIONS.includes(id)),
)

const roles = (id: 'dominance' | 'position') => {
  const options = id === 'dominance' ? p.value.dominanceRoles : p.value.positionRoles
  return Object.entries(s.value[id]?.roles ?? {}).map(([role, { appliesTo }]) => {
    const partners = labelsOf(p.value.presentations, appliesTo)
    return `${labelsOf(options, [role])[0]}${partners.length ? ` with ${partners.join(', ').toLowerCase()} partners` : ''}`
  })
}
const preferenceMarks = computed(() => {
  const x = s.value.presentationPreference
  return [
    { label: 'Preferred', tone: 'preferred', ranges: x?.preferred },
    { label: 'Accepted', tone: 'accepted', ranges: x?.accepted },
    { label: 'Willing to try', tone: 'willing', ranges: x?.willing },
    { label: 'Not accepted', tone: 'not', ranges: x?.notAccepted },
  ].filter((mark) => mark.ranges?.length)
})
const kinkGroups = computed(() => {
  const answers = s.value.kinks?.answers ?? {}
  const left = new Set(Object.keys(answers).filter((id) => isKinkAnswered(answers[id])))
  const groups = store.catalogue.categories.map((category) => ({
    label: category.label,
    kinks: category.kinks
      .filter((kink) => left.delete(kink.id))
      .map(({ id, label }) => ({ id, label })),
  }))
  groups.push({ label: 'Other', kinks: [...left].map((id) => ({ id, label: answers[id]!.label })) })
  return groups.filter((group) => group.kinks.length)
})
const comments = (id: SectionId) => (s.value[id] as { comments?: string }).comments
</script>

<template>
  <div class="stack wide">
    <p v-if="!visible.length">This profile has no answers yet.</p>
    <section v-for="id in visible" :key="id" class="summary" :aria-label="SECTION_INFO[id].label">
      <h2>
        <span class="icon" aria-hidden="true">{{ SECTION_INFO[id].icon }}</span
        >{{ SECTION_INFO[id].label }}
      </h2>
      <template v-if="id === 'identity'">
        <p v-if="s.identity?.genders?.length">
          {{ labelsOf(p.genders, s.identity.genders).join(', ') }}
        </p>
        <SpectrumScale
          v-if="s.identity?.presentations?.length"
          :marks="[{ points: s.identity.presentations }]"
        />
      </template>
      <p v-else-if="id === 'orientation'">
        {{ labelsOf(p.orientations, s.orientation?.orientations).join(', ') }}
      </p>
      <GenitalsView v-else-if="id === 'genitals'" :section="s.genitals!" />
      <SpectrumScale v-else-if="id === 'presentationPreference'" :marks="preferenceMarks" />
      <ul v-else-if="id === 'dominance' || id === 'position'">
        <li v-for="role in roles(id)" :key="role">{{ role }}</li>
      </ul>
      <BodyMapView v-else-if="id === 'touchMap'" :map="s.touchMap!" kind="touch" />
      <BodyMapView v-else-if="id === 'painMap'" :map="s.painMap!" kind="pain" />
      <template v-else-if="id === 'kinks'">
        <details v-for="group in kinkGroups" :key="group.label" class="panel" open>
          <summary>{{ group.label }} ({{ group.kinks.length }})</summary>
          <div v-for="kink in group.kinks" :key="kink.id" class="answer-row">
            <h3>{{ kink.label }}</h3>
            <AnswerView :answer="s.kinks!.answers![kink.id]!" />
          </div>
        </details>
      </template>
      <SocialsView v-else-if="id === 'socials'" :section="s.socials!" />
      <DetailsView v-else :id="id" :section="s[id]!" />
      <p v-if="comments(id) && id !== 'touchMap' && id !== 'painMap'" class="notes">
        {{ comments(id) }}
      </p>
    </section>
    <p v-if="hidden.length" class="panel">
      This link does not show: {{ hidden.map((id) => SECTION_INFO[id].label).join(', ') }}. Ask the
      owner if you need to know more.
    </p>
  </div>
</template>
