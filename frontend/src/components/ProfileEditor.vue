<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import { formatOwner, LINK_PATHS } from '@/crypto/links'
import { HEALTH_OPTIONS } from '@/domain/health'
import { pruneProfile, SECTION_IDS, type SectionId } from '@/domain/profile'
import { ROLE_HELP, SECTION_INFO } from '@/domain/sections'
import { useCatalogue } from '@/stores/catalogue'
import { useEditor } from '@/stores/editor'
import BodyMapInput from './BodyMapInput.vue'
import ChoiceInput from './ChoiceInput.vue'
import CustomChoice from './CustomChoice.vue'
import NotesInput from './NotesInput.vue'
import GenitalsInput from './GenitalsInput.vue'
import KinksInput from './KinksInput.vue'
import LinksPanel from './LinksPanel.vue'
import PointsInput from './PointsInput.vue'
import PictureInput from './PictureInput.vue'
import ProfileTag from './ProfileTag.vue'
import RangesInput from './RangesInput.vue'
import RoleInput from './RoleInput.vue'
import SocialsInput from './SocialsInput.vue'
import { errorText } from './text'

type Step = SectionId | 'links'
const props = defineProps<{ start?: Step }>()
const editor = useEditor()
const { parameters } = useCatalogue()
const router = useRouter()
const step = ref<Step>(props.start ?? 'identity')
const message = ref('')
const heading = ref<HTMLElement>()

const steps = computed(() => [
  ...SECTION_IDS.map((id) => ({
    id: id as Step,
    icon: SECTION_INFO[id].icon,
    label: SECTION_INFO[id].label,
  })),
  { id: 'links' as Step, icon: '🔗', label: 'Links and files' },
])
const filled = computed(() => new Set(Object.keys(pruneProfile(editor.profile).sections)))
const position = computed(() => steps.value.findIndex((item) => item.id === step.value))

function go(id: Step) {
  step.value = id
  message.value = ''
  requestAnimationFrame(() => heading.value?.focus())
}
const move = (by: number) => go(steps.value[position.value + by]!.id)

async function save() {
  message.value = ''
  const first = !editor.link
  try {
    await editor.save()
    message.value = 'Saved.'
    if (first) {
      go('links')
      await router.replace({ path: LINK_PATHS.owner, hash: `#${formatOwner(editor.link!)}` })
    }
  } catch (error) {
    message.value = `Not saved. ${errorText(error)}`
  }
}

const warn = (event: BeforeUnloadEvent) => {
  if (editor.dirty) event.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', warn))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warn))
onBeforeRouteLeave((to) => {
  if (to.path === LINK_PATHS.owner || !editor.dirty) return true
  return confirm('You have changes that are not saved. Leave this page?')
})

const PREFERENCES = [
  { key: 'preferred', label: 'Preferred', tone: 'preferred' },
  { key: 'accepted', label: 'Accepted', tone: 'accepted' },
  { key: 'willing', label: 'Willing to try', tone: 'willing' },
  { key: 'notAccepted', label: 'Not accepted', tone: 'not' },
] as const
const TEXT_STEPS: Step[] = ['aftercare', 'triggers']
</script>

<template>
  <div class="editor">
    <nav class="steps" aria-label="Profile sections">
      <button
        v-for="item in steps"
        :key="item.id"
        type="button"
        :aria-current="step === item.id ? 'step' : undefined"
        @click="go(item.id)"
      >
        <span class="icon" aria-hidden="true">{{ item.icon }}</span>{{ item.label
        }}<span v-if="filled.has(item.id)" class="tick" title="Has answers"
          ><span class="sr">, has answers</span></span
        >
      </button>
    </nav>

    <div class="step">
      <p v-if="editor.readOnly" class="panel" role="alert">
        A newer version of OurKinks made this profile. You can read it, but you cannot save it.
        Reload the page to update.
      </p>
      <header class="step-head">
        <h1 ref="heading" tabindex="-1">
          <span class="icon" aria-hidden="true">{{ steps[position]!.icon }}</span>{{
            steps[position]!.label
          }}
        </h1>
        <p class="muted">
          {{
            step === 'links'
              ? 'Choose who can see your profile, and keep a copy for yourself.'
              : SECTION_INFO[step].hint
          }}
        </p>
      </header>

      <div v-if="step === 'identity'" class="stack">
        <PictureInput />
        <label class="field">
          <span>Alias</span>
          <input v-model="editor.section('identity').alias" maxlength="80" autocomplete="off" />
          <small class="muted"
            >Do not use your real name. Use a nickname that does not identify you.</small
          >
        </label>
        <CustomChoice
          v-model="editor.section('identity').genders"
          v-model:custom="editor.section('identity').customGender"
          legend="Gender"
          :options="parameters.genders"
        />
        <fieldset>
          <legend>Gender presentation</legend>
          <p class="muted small">
            This is how you perceive and present yourself. If you have different presentations, you
            can add multiple of them.
          </p>
          <PointsInput v-model="editor.section('identity').presentations" />
        </fieldset>
        <NotesInput v-model="editor.section('identity').comments" label="Bio / Intro" />
      </div>

      <div v-else-if="step === 'orientation'" class="stack">
        <CustomChoice
          v-model="editor.section('orientation').orientations"
          v-model:custom="editor.section('orientation').customOrientation"
          legend="Sexual orientation"
          hide-legend
          :options="parameters.orientations"
        />
        <NotesInput v-model="editor.section('orientation').comments" />
      </div>

      <GenitalsInput v-else-if="step === 'genitals'" :section="editor.section('genitals')" />

      <div v-else-if="step === 'presentationPreference'" class="stack">
        <RangesInput
          v-for="item in PREFERENCES"
          :key="item.key"
          v-model="editor.section('presentationPreference')[item.key]"
          :legend="item.label"
          :tone="item.tone"
        />
        <NotesInput v-model="editor.section('presentationPreference').comments" />
      </div>

      <RoleInput
        v-else-if="step === 'dominance'"
        key="dominance"
        :help="ROLE_HELP.dominance"
        :section="editor.section('dominance')"
        :roles="parameters.dominanceRoles"
        :presentations="parameters.presentations"
      />
      <RoleInput
        v-else-if="step === 'position'"
        key="position"
        :help="ROLE_HELP.position"
        :section="editor.section('position')"
        :roles="parameters.positionRoles"
        :presentations="parameters.presentations"
      />
      <KinksInput v-else-if="step === 'kinks'" />
      <BodyMapInput
        v-else-if="step === 'touchMap'"
        key="touch"
        :map="editor.section('touchMap')"
        kind="touch"
      />
      <BodyMapInput
        v-else-if="step === 'painMap'"
        key="pain"
        :map="editor.section('painMap')"
        kind="pain"
      />
      <div v-else-if="step === 'safety' || step === 'medical'" :key="step" class="stack">
        <ChoiceInput
          v-model="editor.section(step).checks"
          legend="What applies to you?"
          :options="HEALTH_OPTIONS[step]!"
        />
        <label v-if="step === 'safety'" class="field">
          <span>How often do you test for STIs?</span>
          <input v-model="editor.section('safety').stiTesting" maxlength="200" autocomplete="off" />
        </label>
        <NotesInput v-model="editor.section(step).text" label="Other details" :rows="6" />
      </div>
      <NotesInput
        v-else-if="TEXT_STEPS.includes(step)"
        :key="step"
        v-model="editor.section(step as 'aftercare').text"
        :label="SECTION_INFO[step as SectionId].label"
        :rows="10"
      />
      <SocialsInput v-else-if="step === 'socials'" :section="editor.section('socials')" />
      <LinksPanel v-else-if="editor.link" />
      <p v-else>Save your profile first. You then get your management link here.</p>

      <div v-if="step !== 'links'" class="actions step-nav">
        <button type="button" class="button quiet" :disabled="position === 0" @click="move(-1)">
          Back
        </button>
        <button type="button" class="button quiet" @click="move(1)">
          {{ filled.has(step) ? 'Continue' : 'Skip this section' }}
        </button>
      </div>
    </div>

    <div class="save-bar">
      <ProfileTag :name="editor.alias" :picture="editor.profile.picture" decorative />
      <p role="status">
        {{
          message ||
          (editor.dirty
            ? 'You have changes that are not saved.'
            : editor.link
              ? 'All changes are saved.'
              : 'Nothing to save yet.')
        }}
      </p>
      <button
        type="button"
        class="button"
        :disabled="editor.saving || editor.readOnly || !editor.dirty"
        @click="save"
      >
        {{ editor.saving ? 'Encrypting…' : editor.link ? 'Save' : 'Save and get my links' }}
      </button>
    </div>
  </div>
</template>
