<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { addShare, type OwnedProfile } from '@/api/sources'
import { formatComparison, type ShareLink } from '@/crypto/links'
import { shareLinkFor } from '@/crypto/vault'
import { SECTION_IDS } from '@/domain/profile'
import { PRIVATE_SECTIONS, SECTION_INFO } from '@/domain/sections'
import { useEditor } from '@/stores/editor'
import { useSaved } from '@/stores/saved'
import ChoiceInput from './ChoiceInput.vue'
import CopyField from './CopyField.vue'
import ProfileTag from './ProfileTag.vue'
import { errorText } from './text'

export interface SharedSide {
  name: string
  picture?: string
  side: 'a' | 'b'
  link?: ShareLink
  /** The user can edit this profile. Its management link must never get into the comparison link. */
  owner?: OwnedProfile
}
const props = defineProps<{ sides: [SharedSide, SharedSide] }>()
const emit = defineEmits<{ close: [] }>()
const editor = useEditor()
const saved = useSaved()
const dialog = ref<HTMLDialogElement>()
const title = ref<HTMLElement>()
onMounted(() => dialog.value?.showModal())

const options = SECTION_IDS.map((id) => ({ id, label: SECTION_INFO[id].label }))
const others = computed(() => props.sides.filter((person) => !person.owner))
/** The share link to use for each profile that the user can edit. */
const forms = reactive(
  props.sides.flatMap((person, index) => {
    if (!person.owner) return []
    const label = `Comparison with ${props.sides[1 - index]!.name}`.slice(0, 80)
    const salt = person.owner.shares.find((share) => share.label === label)?.salt
    const sections: string[] | undefined = SECTION_IDS.filter(
      (id) => !PRIVATE_SECTIONS.includes(id),
    )
    return [{ side: person.side, choice: salt ?? 'new', label, sections }]
  }),
)
const personOf = (side: 'a' | 'b') => props.sides.find((person) => person.side === side)!
const hiddenIn = (sections: string[]) =>
  options.filter(({ id }) => !sections.includes(id)).map(({ label }) => label)

const link = ref('')
const locked = ref<string[]>([])
const message = ref('')
const busy = ref(false)
const copied = ref(false)
const canShare = 'share' in navigator

async function linkOf(person: SharedSide): Promise<ShareLink> {
  const { owner } = person
  if (!owner) return person.link!
  const form = forms.find(({ side }) => side === person.side)!
  if (form.choice === 'new') {
    const { share, updated } = await addShare(
      owner,
      form.label.trim() || 'Comparison',
      form.sections ?? [],
    )
    // If the next step fails, the user does not get a second new link.
    form.choice = share.salt
    editor.takeShares(owner.link, owner.shares, updated)
  }
  if (owner.protectedShares.includes(form.choice)) locked.value.push(person.name)
  return shareLinkFor(owner.link, form.choice)
}
async function make() {
  busy.value = true
  message.value = ''
  locked.value = []
  try {
    const [a, b] = props.sides
    const fragment = formatComparison(await linkOf(a), await linkOf(b))
    link.value = `${location.origin}/compare#${fragment}`
    void saved.record('comparison', fragment, `${a.name} and ${b.name}`, [a.picture!, b.picture!])
    await nextTick()
    title.value?.focus()
  } catch (error) {
    message.value = errorText(error)
  } finally {
    busy.value = false
  }
}
// Without a profile to choose a link for, the comparison link is ready at once.
if (!forms.length) void make()

async function send() {
  try {
    await navigator.share({ title: 'OurKinks.fyi comparison', url: link.value })
  } catch (error) {
    // The user can close the share menu without a choice.
    if ((error as Error).name !== 'AbortError')
      message.value = 'The share menu did not open. Copy the link.'
  }
}
async function copy() {
  message.value = ''
  try {
    await navigator.clipboard.writeText(link.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    message.value = 'The browser did not copy the link. Open “Show the link” and copy it there.'
  }
}
</script>

<template>
  <dialog ref="dialog" class="dialog" aria-labelledby="share-title" @close="emit('close')">
    <form class="stack" @submit.prevent="make">
      <h2 id="share-title" ref="title" tabindex="-1">
        {{ link ? 'Your comparison link' : 'Share this comparison' }}
      </h2>

      <template v-if="!link">
        <section v-for="form in forms" :key="form.side" class="stack">
          <p>
            Choose what the link shows of
            <ProfileTag v-bind="personOf(form.side)" size="small" />
          </p>
          <div class="link-choices">
            <label v-for="share in personOf(form.side).owner!.shares" :key="share.salt">
              <input v-model="form.choice" type="radio" :name="form.side" :value="share.salt" />
              <span>
                <strong>{{ share.label }}</strong>
                <small>
                  {{
                    hiddenIn(share.sections).length
                      ? `Does not show: ${hiddenIn(share.sections).join(', ')}`
                      : 'Shows all sections'
                  }}
                </small>
              </span>
            </label>
            <label v-if="!personOf(form.side).owner!.readOnly">
              <input v-model="form.choice" type="radio" :name="form.side" value="new" />
              <span>
                <strong>A new share link</strong>
                <small>You can remove it later, and your other links still work.</small>
              </span>
            </label>
          </div>
          <template v-if="form.choice === 'new'">
            <label class="field">
              <span>Name (only you see it)</span>
              <input v-model="form.label" maxlength="80" autocomplete="off" />
            </label>
            <ChoiceInput
              v-model="form.sections"
              legend="Sections in this link"
              :options="options"
            />
          </template>
        </section>
      </template>

      <div class="panel locked stack">
        <p>
          Anyone with this link can open <strong>both profiles</strong>, not only the comparison.
        </p>
        <p v-if="others.length">
          Before you send it, ask
          <template v-for="(person, index) in others" :key="person.side"
            >{{ index ? ' and ' : '' }}<ProfileTag v-bind="person" size="small"
          /></template>
          if that is OK.
        </p>
      </div>

      <template v-if="link">
        <p v-if="locked.length">
          The link of {{ locked.join(' and ') }} has a password. The other person also needs the
          password.
        </p>
        <div class="actions">
          <button v-if="canShare" type="button" class="button" @click="send">Send…</button>
          <button type="button" class="button" :class="{ quiet: canShare }" @click="copy">
            {{ copied ? 'Copied' : 'Copy link' }}
          </button>
          <button type="button" class="button quiet" @click="dialog?.close()">Close</button>
        </div>
        <details>
          <summary>Show the link</summary>
          <CopyField label="Comparison link" :value="link" />
        </details>
        <p v-if="forms.length" class="muted small">
          To stop this link, open your profile, go to “Links and files” and remove the share link.
        </p>
      </template>
      <div v-else class="actions">
        <button
          class="button"
          :disabled="busy || forms.some((form) => form.choice === 'new' && !form.sections?.length)"
        >
          {{ busy ? 'Making the link…' : 'Make the link' }}
        </button>
        <button type="button" class="button quiet" @click="dialog?.close()">Cancel</button>
      </div>
      <p v-if="message" role="alert" class="warning">{{ message }}</p>
    </form>
  </dialog>
</template>
