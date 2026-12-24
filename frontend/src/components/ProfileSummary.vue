<script setup lang="ts">
import { computed } from 'vue'
import type { ProfileView } from '@/compare'
import type { Option } from '@/domain/catalogue'
import { SECTION_IDS, type SectionId } from '@/domain/profile'
import { DISCREET_SECTIONS, SECTION_INFO, viewLabel } from '@/domain/sections'
import { useCatalogue } from '@/stores/catalogue'
import BadgeList from './BadgeList.vue'
import BodyMapView from './BodyMapView.vue'
import DetailsView from './DetailsView.vue'
import GenitalsView from './GenitalsView.vue'
import KinkAnswers from './KinkAnswers.vue'
import RoleView from './RoleView.vue'
import SectionNav from './SectionNav.vue'
import SocialsView from './SocialsView.vue'
import SpectrumScale from './SpectrumScale.vue'
import TalkingPoints from './TalkingPoints.vue'
import { describePoint } from '@/domain/spectrum'
import { labelsWithCustom } from './text'

const props = defineProps<{ view: ProfileView; name: string; marksSaved?: boolean }>()
/** The IDs of the kinks that the reader wants to talk about. */
const marks = defineModel<string[]>('marks', { default: () => [] })
const store = useCatalogue()
const s = computed(() => props.view.profile.sections)
const p = computed(() => store.parameters)

const visible = computed(() =>
  SECTION_IDS.filter((id) => s.value[id] && !props.view.hidden.includes(id)),
)
const hidden = computed(() =>
  SECTION_IDS.filter((id) => props.view.hidden.includes(id) && !DISCREET_SECTIONS.includes(id)),
)

/** Short sections go side by side. The others need the full width. */
const WIDE: SectionId[] = ['presentationPreference', 'kinks', 'touchMap', 'painMap']
const wide = computed(() => {
  const result = new Set(WIDE)
  let row: SectionId[] = []
  for (const id of [...visible.value, null]) {
    if (id && !WIDE.includes(id)) row.push(id)
    else {
      // With an odd number, the first one gets a full row, so that there is no gap.
      if (row.length % 2) result.add(row[0]!)
      row = []
    }
  }
  return result
})
const nav = computed(() => [
  ...visible.value.map((id) => ({
    target: `section-${id}`,
    icon: SECTION_INFO[id].icon,
    label: viewLabel(id),
  })),
  ...(visible.value.includes('kinks')
    ? [{ target: 'section-talk', icon: '🔖', label: 'Talking points', count: marks.value.length }]
    : []),
])
const badges = (options: Option[], ids?: string[], custom?: string) =>
  labelsWithCustom(options, ids, custom).map((label) => ({ label }))
const looks = computed(() =>
  [
    ...new Set(
      s.value.identity?.presentations?.map(({ point, name }) =>
        name?.trim()
          ? `${name.trim()}: ${describePoint(point).toLowerCase()}`
          : describePoint(point),
      ),
    ),
  ].map((label) => ({ label })),
)
const preferenceMarks = computed(() => {
  const x = s.value.presentationPreference
  return [
    { label: 'Preferred', tone: 'preferred', ranges: x?.preferred },
    { label: 'Accepted', tone: 'accepted', ranges: x?.accepted },
    { label: 'Willing to try', tone: 'willing', ranges: x?.willing },
    { label: 'Not accepted', tone: 'not', ranges: x?.notAccepted },
  ].filter((mark) => mark.ranges?.length)
})
const comments = (id: SectionId) => (s.value[id] as { comments?: string }).comments
</script>

<template>
  <p v-if="!visible.length">This profile has no answers yet.</p>
  <div v-else class="editor reader">
    <SectionNav :items="nav" :name="name" :picture="view.profile.picture" />
    <div class="cards">
      <section
        v-for="id in visible"
        :id="`section-${id}`"
        :key="id"
        class="summary"
        :class="{ card: id !== 'kinks', full: wide.has(id) }"
        :data-section="id"
        :aria-label="viewLabel(id)"
        tabindex="-1"
      >
        <h2>
          <span class="icon" aria-hidden="true">{{ SECTION_INFO[id].icon }}</span>{{
            viewLabel(id)
          }}
        </h2>
        <template v-if="id === 'identity'">
          <div v-if="s.identity?.genders?.length" class="labeled">
            <h3>Gender</h3>
            <BadgeList :badges="badges(p.genders, s.identity.genders, s.identity.customGender)" />
          </div>
          <div v-if="s.identity?.presentations?.length" class="labeled">
            <h3>Gender presentation</h3>
            <BadgeList :badges="looks" />
            <SpectrumScale
              :marks="[{ points: s.identity.presentations.map(({ point }) => point) }]"
            />
          </div>
        </template>
        <BadgeList
          v-else-if="id === 'orientation'"
          :badges="
            badges(p.orientations, s.orientation?.orientations, s.orientation?.customOrientation)
          "
        />
        <GenitalsView v-else-if="id === 'genitals'" :section="s.genitals!" />
        <SpectrumScale v-else-if="id === 'presentationPreference'" :marks="preferenceMarks" />
        <RoleView
          v-else-if="id === 'dominance' || id === 'position'"
          :section="s[id]!"
          :roles="id === 'dominance' ? p.dominanceRoles : p.positionRoles"
          :presentations="p.presentations"
        />
        <BodyMapView v-else-if="id === 'touchMap'" :map="s.touchMap!" kind="touch" />
        <BodyMapView v-else-if="id === 'painMap'" :map="s.painMap!" kind="pain" />
        <KinkAnswers
          v-else-if="id === 'kinks'"
          v-model:marks="marks"
          :answers="s.kinks?.answers ?? {}"
        />
        <SocialsView v-else-if="id === 'socials'" :section="s.socials!" />
        <DetailsView v-else :id="id" :section="s[id]!" />
        <p v-if="comments(id) && id !== 'touchMap' && id !== 'painMap'" class="notes quote">
          {{ comments(id) }}
        </p>
      </section>
      <p v-if="hidden.length" class="panel full">
        This link does not show: {{ hidden.map((id) => viewLabel(id)).join(', ') }}. Ask the owner
        if you need to know more.
      </p>
      <TalkingPoints
        v-if="visible.includes('kinks')"
        id="section-talk"
        v-model="marks"
        class="full"
        :answers="s.kinks?.answers ?? {}"
        :saved="marksSaved"
      />
    </div>
  </div>
</template>
