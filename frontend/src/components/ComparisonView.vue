<script setup lang="ts">
import { computed } from 'vue'
import {
  compareProfiles,
  type KinkGroup,
  type PreferenceLevel,
  type ProfileView,
  type RolePair,
} from '@/compare'
import { findKink } from '@/domain/catalogue'
import type { SectionId } from '@/domain/profile'
import { PART_LABELS } from '@/domain/genitals'
import { SECTION_INFO } from '@/domain/sections'
import { describePoint } from '@/domain/spectrum'
import { useCatalogue } from '@/stores/catalogue'
import AnswerView from './AnswerView.vue'
import BodyMapView from './BodyMapView.vue'
import DetailsView from './DetailsView.vue'
import GenitalsView from './GenitalsView.vue'
import KinkInfo from './KinkInfo.vue'
import MissingSection from './MissingSection.vue'
import ProfileTag from './ProfileTag.vue'

const props = defineProps<{ a: ProfileView; b: ProfileView }>()
const store = useCatalogue()
const result = computed(() => compareProfiles(props.a, props.b, store.catalogue))

const names = computed(() => {
  const a = props.a.profile.sections.identity?.alias?.trim() || 'First profile'
  const b = props.b.profile.sections.identity?.alias?.trim() || 'Second profile'
  return a === b ? { a: `${a} (1)`, b: `${b} (2)` } : { a, b }
})
const SIDES = ['a', 'b'] as const
const people = computed(() => ({
  a: { name: names.value.a, picture: props.a.profile.picture, side: 'a' as const },
  b: { name: names.value.b, picture: props.b.profile.picture, side: 'b' as const },
}))

const GROUPS: { id: KinkGroup; label: string; hint: string }[] = [
  {
    id: 'conflict',
    label: 'Conflicts',
    hint: 'A hard limit for one person, and a clear interest for the other.',
  },
  {
    id: 'discuss',
    label: 'Talk about these',
    hint: 'There is a limit, or you both want the same side.',
  },
  { id: 'strong', label: 'Strong matches', hint: 'You both really want these.' },
  { id: 'match', label: 'Matches', hint: 'You both like these.' },
  {
    id: 'explore',
    label: 'Explore together',
    hint: 'You are both willing, and it is new for at least one of you.',
  },
  {
    id: 'mismatch',
    label: 'Different interest',
    hint: 'One of you wants these much more than the other.',
  },
  { id: 'sharedLimit', label: 'Shared limits', hint: 'A limit for both of you.' },
  { id: 'neutral', label: 'Everything else', hint: 'No clear match and no clear problem.' },
]
const count = (id: KinkGroup) => result.value.kinks.groups[id].length

const kinkOf = (id: string) => findKink(store.catalogue, id)?.kink

const hiddenBy = (id: SectionId) => SIDES.filter((side) => props[side].hidden.includes(id))
const LEVELS: Record<PreferenceLevel, string> = {
  preferred: 'preferred',
  accepted: 'accepted',
  willing: 'willing to try',
  notAccepted: 'not accepted',
}
const presentation = computed(() => {
  const line = (
    who: 'a' | 'b',
    partner: 'a' | 'b',
    list: { point: number; level: PreferenceLevel | null }[],
  ) =>
    props[who].profile.sections.presentationPreference
      ? list.map(({ point, level }, i) => ({
          who,
          partner,
          bad: level === 'notAccepted',
          style: describePoint(point),
          name: props[partner].profile.sections.identity?.presentations?.[i]?.name?.trim(),
          level: level ? LEVELS[level] : 'no answer',
        }))
      : []
  const { aAboutB, bAboutA } = result.value.presentation
  return [...line('a', 'b', aAboutB), ...line('b', 'a', bAboutA)]
})
const toDiscuss = computed(() => result.value.bodyParts.filter((note) => note.discuss))
const FEELINGS = {
  no: 'is not comfortable with a partner’s',
  maybe: 'may be comfortable with a partner’s',
  yes: 'is comfortable with a partner’s',
}
const OWN_FEELINGS = {
  none: 'has one',
  comfortable: 'is comfortable using theirs',
  uncomfortable: 'is not comfortable using theirs',
  unsure: 'is unsure about theirs',
}
const FITS: Record<RolePair['fit'], string> = {
  complementary: 'These go together.',
  flexible: 'These can go together.',
  same: 'These are the same side. Talk about it.',
}
const ROLES = ['dominance', 'position'] as const
const MAPS = [
  { id: 'touchMap', kind: 'touch' },
  { id: 'painMap', kind: 'pain' },
] as const
const TEXTS = ['safety', 'aftercare', 'medical', 'triggers'] as const
const inUse = (id: SectionId) =>
  [props.a, props.b].some((view) => view.hidden.includes(id) || view.profile.sections[id])
const unused = computed(() => [...MAPS.map((map) => map.id), ...TEXTS].filter((id) => !inUse(id)))
</script>

<template>
  <div class="stack wide comparison">
    <header class="pair">
      <h1>
        <ProfileTag v-bind="people.a" size="large" decorative />{{ ' ' }}<span class="and">and</span
        >{{ ' ' }}<ProfileTag v-bind="people.b" size="large" decorative />
      </h1>
      <p>
        This page shows where to start a conversation. It is not consent. People can change their
        answers at any time.
      </p>
      <slot name="actions" />
    </header>

    <nav v-if="result.availability.kinks !== 'hidden'" class="tally" aria-label="Kink groups">
      <a
        v-for="group in GROUPS.filter((g) => count(g.id))"
        :key="group.id"
        :href="`#`"
        :data-group="group.id"
        @click.prevent="
          ($event.currentTarget as HTMLElement)
            .closest('.comparison')
            ?.querySelector(`#group-${group.id}`)
            ?.scrollIntoView()
        "
      >
        <strong>{{ count(group.id) }}</strong><span>{{ group.label }}</span>
      </a>
    </nav>

    <section class="summary">
      <h2>
        <span class="icon" aria-hidden="true">{{
          SECTION_INFO.presentationPreference.icon
        }}</span>Presentation
      </h2>
      <ul v-if="presentation.length" class="plain">
        <li v-for="(line, i) in presentation" :key="i" :class="{ warning: line.bad }">
          <ProfileTag v-bind="people[line.partner]" size="small" /> has a
          {{ line.style.toLowerCase() }} presentation<template v-if="line.name">
            ({{ line.name }})</template
          >: {{ line.level }} for
          <ProfileTag v-bind="people[line.who]" size="small" />
        </li>
      </ul>
      <p v-else class="muted">There are not enough answers to compare. Some may not be shared.</p>
    </section>

    <!-- If one person did not answer or share this section, the page does not mention it. -->
    <section v-if="result.availability.genitals === 'both'" class="summary">
      <h2>
        <span class="icon" aria-hidden="true">{{ SECTION_INFO.genitals.icon }}</span>{{
          SECTION_INFO.genitals.label
        }}
      </h2>
      <div v-if="toDiscuss.length" class="panel group stack" data-group="discuss">
        <h3>Talk about this first</h3>
        <ul class="plain">
          <li v-for="note in toDiscuss" :key="note.who + note.part">
            <ProfileTag v-bind="people[note.who]" size="small" /> {{ FEELINGS[note.answer] }}
            <strong>{{ PART_LABELS[note.part].toLowerCase() }}</strong>{{
              note.answer === 'yes' ? ', but' : ', and'
            }}
            <ProfileTag v-bind="people[note.who === 'a' ? 'b' : 'a']" size="small" />
            {{ OWN_FEELINGS[note.comfort ?? 'none'] }}.
          </li>
        </ul>
      </div>
      <div class="answers">
        <div v-for="side in SIDES" :key="side" :class="`side-${side}`">
          <ProfileTag v-bind="people[side]" size="small" />
          <GenitalsView :section="props[side].profile.sections.genitals!" />
        </div>
      </div>
    </section>

    <section v-for="id in ROLES" :key="id" class="summary">
      <h2>
        <span class="icon" aria-hidden="true">{{ SECTION_INFO[id].icon }}</span>{{
          SECTION_INFO[id].label
        }}
      </h2>
      <MissingSection
        v-if="result.availability[id] !== 'both'"
        :people="hiddenBy(id).map((side) => people[side])"
      />
      <p v-else-if="!result[id].length">
        No roles apply to each other’s presentation. Talk about this.
      </p>
      <ul v-else class="plain">
        <li
          v-for="pair in result[id]"
          :key="pair.a.id + pair.b.id"
          :data-fit="pair.fit"
          class="role-pair"
        >
          <span
            ><span class="person-a">{{ pair.a.label }}</span> with
            <span class="person-b">{{ pair.b.label }}</span></span
          >
          <span class="muted">
            {{ FITS[pair.fit]
            }}<template v-if="pair.uncertain">
              This depends on gender presentation, which is not known.</template
            >
          </span>
        </li>
      </ul>
    </section>

    <section class="summary">
      <h2>
        <span class="icon" aria-hidden="true">{{ SECTION_INFO.kinks.icon }}</span>Kinks
      </h2>
      <MissingSection
        v-if="result.availability.kinks !== 'both'"
        :people="hiddenBy('kinks').map((side) => people[side])"
      />
      <template v-for="group in GROUPS" :key="group.id">
        <details
          v-if="count(group.id)"
          :id="`group-${group.id}`"
          class="panel group"
          :data-group="group.id"
          :open="group.id !== 'neutral'"
        >
          <summary>{{ group.label }} ({{ count(group.id) }})</summary>
          <p class="muted small">{{ group.hint }}</p>
          <div v-for="kink in result.kinks.groups[group.id]" :key="kink.id" class="answer-row">
            <h3>
              {{ kink.label }} <small class="muted">{{ kink.category }}</small> {{ ' '
              }}<KinkInfo v-if="kinkOf(kink.id)" :kink="kinkOf(kink.id)!" />
            </h3>
            <p v-if="kink.positionsFit === false" class="warning small">
              You both have the same position.
            </p>
            <p v-else-if="kink.sameSide" class="warning small">
              {{
                kinkOf(kink.id)?.sides === 'worn'
                  ? 'You both like this, but you both want it on yourself, or both on the other person.'
                  : 'You both like this, but on the same side: both to give, or both to receive.'
              }}
            </p>
            <p v-if="kink.presentationFitsA === false" class="warning small">
              <ProfileTag v-bind="people.a" size="small" /> wants this with other gender
              presentations.
            </p>
            <p v-if="kink.presentationFitsB === false" class="warning small">
              <ProfileTag v-bind="people.b" size="small" /> wants this with other gender
              presentations.
            </p>
            <div class="answers">
              <AnswerView
                class="side-a"
                :answer="kink.a"
                :kink="kinkOf(kink.id)"
                :owner="people.a"
              />
              <AnswerView
                class="side-b"
                :answer="kink.b"
                :kink="kinkOf(kink.id)"
                :owner="people.b"
              />
            </div>
          </div>
        </details>
      </template>
      <details v-if="result.kinks.oneSided.length" class="panel">
        <summary>Only one of you answered ({{ result.kinks.oneSided.length }})</summary>
        <p class="muted small">No answer does not mean yes or no. Ask.</p>
        <div v-for="kink in result.kinks.oneSided" :key="kink.id" class="answer-row">
          <h3>
            {{ kink.label }} <small class="muted">{{ kink.category }}</small> {{ ' '
            }}<KinkInfo v-if="kinkOf(kink.id)" :kink="kinkOf(kink.id)!" />
          </h3>
          <AnswerView
            :class="`side-${kink.answeredBy}`"
            :answer="kink.answer"
            :kink="kinkOf(kink.id)"
            :owner="people[kink.answeredBy]"
          />
        </div>
      </details>
    </section>

    <section v-for="map in MAPS.filter((item) => inUse(item.id))" :key="map.id" class="summary">
      <h2>
        <span class="icon" aria-hidden="true">{{ SECTION_INFO[map.id].icon }}</span>{{
          SECTION_INFO[map.id].label
        }}
      </h2>
      <div class="answers">
        <div v-for="side in SIDES" :key="side" :class="`side-${side}`" class="stack">
          <ProfileTag v-bind="people[side]" size="small" />
          <BodyMapView
            v-if="props[side].profile.sections[map.id]"
            :map="props[side].profile.sections[map.id]!"
            :kind="map.kind"
          />
          <p v-else class="muted">
            {{ props[side].hidden.includes(map.id) ? 'Not shared.' : 'Not answered.' }}
          </p>
        </div>
      </div>
    </section>

    <section v-for="id in TEXTS.filter(inUse)" :key="id" class="summary">
      <h2>
        <span class="icon" aria-hidden="true">{{ SECTION_INFO[id].icon }}</span>{{
          SECTION_INFO[id].label
        }}
      </h2>
      <div class="answers">
        <div v-for="side in SIDES" :key="side" :class="`side-${side}`">
          <ProfileTag v-bind="people[side]" size="small" />
          <DetailsView
            v-if="props[side].profile.sections[id]"
            :id="id"
            :section="props[side].profile.sections[id]!"
          />
          <p v-else>{{ props[side].hidden.includes(id) ? 'Not shared.' : 'Not answered.' }}</p>
        </div>
      </div>
    </section>
    <p v-if="unused.length" class="muted">
      Neither of you answered: {{ unused.map((id) => SECTION_INFO[id].label).join(', ') }}.
    </p>
  </div>
</template>
