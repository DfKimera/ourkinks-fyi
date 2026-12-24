<script setup lang="ts">
import { computed, reactive, ref, shallowReactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { isNotFound, needsPassword } from '@/api/client'
import { loadShare } from '@/api/sources'
import ComparisonView from '@/components/ComparisonView.vue'
import ProfileTag from '@/components/ProfileTag.vue'
import PasswordPrompt from '@/components/PasswordPrompt.vue'
import ShareComparison, { type SharedSide } from '@/components/ShareComparison.vue'
import SourcePicker, { type Source } from '@/components/SourcePicker.vue'
import { errorText } from '@/components/text'
import {
  formatComparison,
  formatShare,
  parseComparison,
  parseShare,
  type ShareLink,
} from '@/crypto/links'
import { useSaved } from '@/stores/saved'

type Side = 'a' | 'b'
const SIDES: Side[] = ['a', 'b']
const TITLES: Record<Side, string> = { a: 'First profile', b: 'Second profile' }
const route = useRoute()
const saved = useSaved()
const router = useRouter()
const sharing = ref(false)
const sources = shallowReactive<Record<Side, Source | null>>({ a: null, b: null })
const waiting = reactive<Record<Side, { link: ShareLink; message: string } | null>>({
  a: null,
  b: null,
})
const message = ref('')
const loading = ref(false)

const url = computed(() =>
  sources.a?.link && sources.b?.link
    ? `${location.origin}/compare#${formatComparison(sources.a.link, sources.b.link)}`
    : null,
)
const nameOf = (source: Source) => source.view.profile.sections.identity?.alias?.trim() || 'Profile'

async function load(side: Side, link: ShareLink, password: string | null) {
  try {
    sources[side] = { link, view: await loadShare(link, password) }
    waiting[side] = null
  } catch (error) {
    if (needsPassword(error)) waiting[side] = { link, message: `${TITLES[side]}: ${error.message}` }
    else message.value = `${TITLES[side]}: ${errorText(error)}`
    if (isNotFound(error)) await saved.forgetShare(formatShare(link))
  }
}

function pick(side: Side, source: Source) {
  sources[side] = source
  message.value = ''
  if (url.value) router.replace({ path: '/compare', hash: url.value.slice(url.value.indexOf('#')) })
}

watch(
  () => route.hash,
  async (hash) => {
    if (route.path !== '/compare' || !hash) return
    if (url.value?.endsWith(hash)) return
    sharing.value = false
    sources.a = sources.b = waiting.a = waiting.b = null
    message.value = ''
    loading.value = true
    try {
      if (hash.includes('~')) {
        const [a, b] = parseComparison(hash)
        await Promise.all([load('a', a, null), load('b', b, null)])
      } else {
        await load('a', parseShare(hash), null)
      }
    } catch (error) {
      message.value = errorText(error)
    } finally {
      loading.value = false
    }
  },
  { immediate: true },
)
const same = computed(
  () => sources.a?.view.id !== undefined && sources.a.view.id === sources.b?.view.id,
)

/** Both profiles, if each one is on the server. A profile from a file has no link. */
const sides = computed((): [SharedSide, SharedSide] | null => {
  const [a, b] = SIDES.map((side) => {
    const source = sources[side]
    if (!source?.link && !source?.owner) return null
    const { view, link, owner } = source
    return { name: nameOf(source), picture: view.profile.picture, side, link, owner }
  })
  return a && b ? [a, b] : null
})

watch(url, () => {
  if (!sources.a?.link || !sources.b?.link || same.value) return
  const name = `${nameOf(sources.a)} and ${nameOf(sources.b)}`
  const pictures = [sources.a, sources.b].map((source) => source.view.profile.picture!)
  void saved.record('comparison', formatComparison(sources.a.link, sources.b.link), name, pictures)
})
</script>

<template>
  <div class="page stack wide">
    <template v-if="sources.a && sources.b">
      <p v-if="same" class="panel" role="alert">These are the same profile.</p>
      <ComparisonView :a="sources.a.view" :b="sources.b.view">
        <template v-if="!same" #actions>
          <div v-if="sides">
            <button type="button" class="button" @click="sharing = true">
              Share this comparison
            </button>
          </div>
          <p v-else class="muted">
            One of these profiles came from a file, so this comparison has no link. It is only on
            this device.
          </p>
        </template>
      </ComparisonView>
      <ShareComparison v-if="sharing && sides" :sides="sides" @close="sharing = false" />
    </template>
    <template v-else>
      <header>
        <h1>Compare two profiles</h1>
        <p class="lead">
          Pick a profile from this device, or use a share link or a file. Your browser does the
          comparison.
        </p>
      </header>
      <p v-if="message" role="alert" class="panel">{{ message }}</p>
      <p v-if="loading">Opening the profiles…</p>
      <div v-else class="answers">
        <template v-for="side in SIDES" :key="side">
          <div v-if="sources[side]" class="panel stack" :class="`side-${side}`">
            <ProfileTag
              :name="nameOf(sources[side]!)"
              :picture="sources[side]!.view.profile.picture"
              :side="side"
              size="large"
              as="h2"
            />
            <div>
              <button type="button" class="link" @click="sources[side] = null">
                Use a different profile
              </button>
            </div>
          </div>
          <PasswordPrompt
            v-else-if="waiting[side]"
            :message="waiting[side]!.message"
            @submit="load(side, waiting[side]!.link, $event)"
          />
          <SourcePicker
            v-else
            :title="TITLES[side]"
            :exclude="sources[side === 'a' ? 'b' : 'a']?.view.id"
            @pick="pick(side, $event)"
          />
        </template>
      </div>
    </template>
  </div>
</template>
