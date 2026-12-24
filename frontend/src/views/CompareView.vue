<script setup lang="ts">
import { computed, reactive, ref, shallowReactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { needsPassword } from '@/api/client'
import { loadShare } from '@/api/sources'
import ComparisonView from '@/components/ComparisonView.vue'
import CopyField from '@/components/CopyField.vue'
import PasswordPrompt from '@/components/PasswordPrompt.vue'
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
  () =>
    sources.a?.link &&
    sources.b?.link &&
    formatShare(sources.a.link) === formatShare(sources.b.link),
)

watch(url, () => {
  if (!sources.a?.link || !sources.b?.link || same.value) return
  const name = `${nameOf(sources.a)} and ${nameOf(sources.b)}`
  void saved.record('comparison', formatComparison(sources.a.link, sources.b.link), name)
})
</script>

<template>
  <div class="page stack wide">
    <template v-if="sources.a && sources.b">
      <p v-if="same" class="panel" role="alert">Both links are the same profile.</p>
      <ComparisonView :a="sources.a.view" :b="sources.b.view" />
      <section v-if="url" class="stack">
        <h2>Share this comparison</h2>
        <p>Anyone with this link can open both profiles.</p>
        <CopyField label="Comparison link" :value="url" />
      </section>
    </template>
    <template v-else>
      <header>
        <h1>Compare two profiles</h1>
        <p class="lead">
          Use a share link or a file for each profile. Your browser does the comparison.
        </p>
      </header>
      <p v-if="message" role="alert" class="panel">{{ message }}</p>
      <p v-if="loading">Opening the profiles…</p>
      <div v-else class="answers">
        <template v-for="side in SIDES" :key="side">
          <div v-if="sources[side]" class="panel stack" :class="`side-${side}`">
            <h2>{{ nameOf(sources[side]!) }}</h2>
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
          <SourcePicker v-else :title="TITLES[side]" @pick="pick(side, $event)" />
        </template>
      </div>
    </template>
  </div>
</template>
