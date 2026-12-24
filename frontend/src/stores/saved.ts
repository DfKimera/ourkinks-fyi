import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { deriveLocalKey, openLocal, sealLocal, type LocalKey } from '@/crypto/local'
import {
  addItems,
  isSameItem,
  markGone,
  pictureIn,
  removeItem,
  removeProfileItems,
  savedItemsSchema,
  savedStateSchema,
  setMarks,
  type SavedItem,
  type SavedState,
} from '@/domain/saved'

const KEY = 'okf:saved'
/** Earlier versions kept a list of management links here. */
const OLD_KEY = 'okf:profiles'

function readState(): SavedState | null {
  try {
    return savedStateSchema.parse(JSON.parse(localStorage.getItem(KEY) ?? ''))
  } catch {
    return null
  }
}

function readOldItems(): SavedItem[] {
  try {
    const old = JSON.parse(localStorage.getItem(OLD_KEY) ?? '[]') as {
      alias: string
      link: string
    }[]
    return old.map(({ alias, link }) => ({
      kind: 'owner',
      link: link.slice(link.indexOf('#') + 1),
      name: alias,
      openedAt: new Date().toISOString(),
    }))
  } catch {
    return []
  }
}

/**
 * The list of profiles and comparisons on this device. It is here only if the user agrees.
 * With a password, the list is encrypted, and the key is only in the memory of this tab.
 */
export const useSaved = defineStore('saved', () => {
  const mode = ref<'undecided' | SavedState['mode']>('undecided')
  const items = shallowRef<SavedItem[]>([])
  const key = shallowRef<LocalKey | null>(null)
  /** Items from this visit that the list cannot take yet. They are only in memory. */
  const pending = shallowRef<SavedItem[]>([])
  const oldItems = shallowRef(readOldItems())
  /** Share links that stopped working in this visit. A locked list cannot change yet. */
  const gone = shallowRef<string[]>([])
  /** Shows the dialog again, also if the user made a choice before. */
  const asking = ref(false)

  const locked = computed(() => mode.value === 'password' && !key.value)
  const active = computed(() => mode.value === 'open' || (mode.value === 'password' && !!key.value))
  const has = (link: string) => items.value.some((item) => isSameItem(item.link, link))

  /** Other tabs can change the list at the same time, so each change reads it again. */
  const exclusive = <T>(action: () => Promise<T>): Promise<T> =>
    navigator.locks.request(KEY, action) as Promise<T>

  async function readItems(): Promise<void> {
    const state = readState()
    mode.value = state?.mode ?? 'undecided'
    if (state?.mode === 'open') {
      key.value = null
      items.value = state.items
    } else if (state?.mode === 'password' && key.value) {
      try {
        items.value = savedItemsSchema.parse(await openLocal(key.value, state.blob))
      } catch {
        // Another tab changed the password.
        key.value = null
        items.value = []
      }
    } else {
      key.value = null
      items.value = []
    }
  }

  async function writeItems(next: SavedItem[]) {
    const state: SavedState = key.value
      ? {
          v: 1,
          mode: 'password',
          iterations: key.value.iterations,
          salt: key.value.salt,
          blob: await sealLocal(key.value, next),
        }
      : { v: 1, mode: 'open', items: next }
    localStorage.setItem(KEY, JSON.stringify(state))
    mode.value = state.mode
    items.value = next
  }

  const withoutGone = (list: SavedItem[]) => gone.value.reduce(markGone, list)

  const change = (edit: (items: SavedItem[]) => SavedItem[]) =>
    exclusive(async () => {
      await readItems()
      if (!active.value) return
      const waiting = pending.value
      const stopped = gone.value
      await writeItems(withoutGone(edit(addItems(items.value, waiting))))
      gone.value = gone.value.filter((link) => !stopped.includes(link))
      pending.value = pending.value.filter((item) => !waiting.includes(item))
    })

  /** Adds a profile or a comparison that the user opened. */
  async function record(kind: SavedItem['kind'], link: string, name: string, pictures: string[]) {
    if (mode.value === 'off') return
    pending.value = addItems(pending.value, [
      { kind, link, name, pictures, openedAt: new Date().toISOString() },
    ])
    try {
      await change((list) => list)
    } catch {
      // The storage can be full or blocked. The page must still work.
    }
  }

  const pictureOf = (profileId: string) =>
    pictureIn(addItems(items.value, pending.value), profileId)

  const marksOf = (link: string) =>
    [...pending.value, ...items.value].find((item) => isSameItem(item.link, link))?.marks ?? []

  /** Keeps the marks with the saved profile. If the list does not have the profile, it does nothing. */
  async function mark(link: string, marks: string[]) {
    pending.value = setMarks(pending.value, link, marks)
    try {
      await change((list) => setMarks(list, link, marks))
    } catch {
      // The storage can be full or blocked. The page must still work.
    }
  }

  /** Call this only if the server says that the share link does not exist. */
  async function forgetShare(link: string) {
    gone.value = [...gone.value, link]
    pending.value = markGone(pending.value, link)
    try {
      await change((list) => list)
    } catch {
      // The storage can be full or blocked. The page must still work.
    }
  }

  /** Starts to save, or sets, changes or removes the password. */
  async function enable(password: string | null) {
    const nextKey = password ? await deriveLocalKey(password) : null
    await exclusive(async () => {
      await readItems()
      if (locked.value) throw new Error('The list is locked. Unlock it first.')
      const next = withoutGone(addItems(items.value, [...oldItems.value, ...pending.value]))
      const previous = key.value
      key.value = nextKey
      try {
        await writeItems(next)
      } catch (error) {
        key.value = previous
        throw error
      }
      localStorage.removeItem(OLD_KEY)
      oldItems.value = pending.value = []
      gone.value = []
    })
  }

  async function unlock(password: string) {
    await exclusive(async () => {
      const state = readState()
      if (state?.mode !== 'password') return
      const candidate = await deriveLocalKey(password, state.salt, state.iterations)
      try {
        await openLocal(candidate, state.blob)
      } catch {
        throw new Error('The password is wrong.')
      }
      key.value = candidate
    })
    await change((list) => list)
  }

  function lock() {
    key.value = null
    items.value = []
  }

  /** Deletes the list. With `askAgain`, the user can make a new choice. */
  const clear = (askAgain = false) =>
    exclusive(async () => {
      if (askAgain) localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, JSON.stringify({ v: 1, mode: 'off' } satisfies SavedState))
      localStorage.removeItem(OLD_KEY)
      oldItems.value = pending.value = []
      await readItems()
    })

  const forget = (link: string) => {
    pending.value = removeItem(pending.value, link)
    return change((list) => removeItem(list, link))
  }
  const forgetProfile = (profileId: string) => {
    pending.value = removeProfileItems(pending.value, profileId)
    return change((list) => removeProfileItems(list, profileId))
  }

  addEventListener('storage', (event) => {
    if (event.key === KEY || event.key === null) void exclusive(readItems)
  })
  // The first read needs no lock. The page then has the list at once.
  void readItems()

  return {
    mode,
    items,
    pending,
    oldItems,
    asking,
    locked,
    active,
    has,
    record,
    pictureOf,
    marksOf,
    mark,
    enable,
    unlock,
    lock,
    clear,
    forget,
    forgetShare,
    forgetProfile,
  }
})
