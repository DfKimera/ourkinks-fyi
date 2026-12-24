import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, type OwnerResponse } from '@/api/client'
import { formatOwner, formatShare, LINK_PATHS, type OwnerLink } from '@/crypto/links'
import {
  accessTokenHash,
  newOwnerLink,
  openAsOwner,
  sealVault,
  shareLinkFor,
  type ShareSettings,
} from '@/crypto/vault'
import { defaultPicture, newPicture } from '@/domain/avatar'
import { fromStoredSections, toStoredSections } from '@/domain/convert'
import { ENCRYPTED_FORMAT, type EncryptedFile } from '@/domain/files'
import {
  emptyProfile,
  pruneProfile,
  type Profile,
  type SectionId,
  type Sections,
} from '@/domain/profile'
import { useSaved } from './saved'

const fingerprint = (profile: Profile) => JSON.stringify(pruneProfile(profile))

export const useEditor = defineStore('editor', () => {
  const saved = useSaved()
  const link = ref<OwnerLink | null>(null)
  const profile = ref<Profile>({ ...emptyProfile(), picture: newPicture() })
  const shares = ref<ShareSettings[]>([])
  const protectedShares = ref<string[]>([])
  const hasPassword = ref(false)
  const readOnly = ref(false)
  const saving = ref(false)
  let revision = 0
  let password: string | null = null
  const savedPrint = ref(fingerprint(profile.value))

  const dirty = computed(() => !readOnly.value && fingerprint(profile.value) !== savedPrint.value)
  const alias = computed(() => profile.value.sections.identity?.alias?.trim() || 'My profile')

  function reset(draft: Profile = emptyProfile()) {
    link.value = null
    profile.value = { ...draft, picture: draft.picture ?? newPicture() }
    shares.value = []
    protectedShares.value = []
    hasPassword.value = false
    readOnly.value = false
    revision = 0
    password = null
    // The first picture is not a change that the user made.
    savedPrint.value = fingerprint({ ...emptyProfile(), picture: profile.value.picture })
  }

  const recordProfile = () =>
    void saved.record('owner', formatOwner(link.value!), alias.value, [profile.value.picture!])

  function applyServerState(response: OwnerResponse) {
    revision = response.revision
    hasPassword.value = response.hasPassword
    protectedShares.value = response.shares.filter((s) => s.hasPassword).map((s) => s.salt)
  }

  /**
   * Another page added a share link to the profile that is open here. Changes that are not saved
   * stay. If this copy was already old, the next save shows the usual conflict.
   */
  function takeShares(owner: OwnerLink, next: ShareSettings[], response: OwnerResponse) {
    if (link.value?.profileId !== owner.profileId || revision !== response.revision - 1) return
    shares.value = next
    applyServerState(response)
  }

  async function load(owner: OwnerLink, typedPassword: string | null) {
    const response = await api.read(owner, typedPassword)
    const opened = await openAsOwner(owner, response, response.ownerEnvelope)
    const loaded = fromStoredSections(
      opened.sections,
      opened.picture ?? defaultPicture(owner.profileId),
    )
    reset(loaded.profile)
    link.value = owner
    password = typedPassword
    shares.value = opened.shares
    readOnly.value = loaded.readOnly
    savedPrint.value = fingerprint(profile.value)
    applyServerState(response)
    recordProfile()
  }

  /** Saves the profile with the given shares. The first save makes the profile. */
  async function save(nextShares: ShareSettings[] = shares.value) {
    if (readOnly.value) throw new Error('A newer version made this profile. Reload the page.')
    saving.value = true
    try {
      const pruned = pruneProfile(profile.value)
      const print = JSON.stringify(pruned)
      const owner = link.value ?? newOwnerLink()
      const vault = await sealVault(
        owner,
        revision + 1,
        toStoredSections(pruned),
        nextShares,
        pruned.picture,
      )
      const response = link.value
        ? await api.update(owner, password, revision, vault)
        : await api.create(owner, await accessTokenHash(owner), vault)
      link.value = owner
      shares.value = nextShares
      savedPrint.value = print
      applyServerState(response)
      recordProfile()
    } finally {
      saving.value = false
    }
  }

  const removeShare = (salt: string) => save(shares.value.filter((share) => share.salt !== salt))

  const updateShare = (next: ShareSettings) =>
    save(shares.value.map((share) => (share.salt === next.salt ? next : share)))

  async function setPassword(next: string | null, salt?: string) {
    await api.setPassword(link.value!, password, next, salt)
    if (salt) {
      const others = protectedShares.value.filter((item) => item !== salt)
      protectedShares.value = next ? [...others, salt] : others
    } else {
      password = next
      hasPassword.value = next !== null
    }
  }

  async function remove() {
    const { profileId } = link.value!
    await api.remove(link.value!, password)
    await saved.forgetProfile(profileId)
    reset()
  }

  const manageUrl = () => `${location.origin}${LINK_PATHS.owner}#${formatOwner(link.value!)}`
  const shareUrl = async (salt: string) =>
    `${location.origin}${LINK_PATHS.share}#${formatShare(await shareLinkFor(link.value!, salt))}`

  async function encryptedFile(): Promise<EncryptedFile> {
    const owner = link.value!
    const sections = toStoredSections(pruneProfile(profile.value))
    const vault = await sealVault(owner, revision, sections, shares.value, profile.value.picture)
    return {
      format: ENCRYPTED_FORMAT,
      fileVersion: 1,
      id: owner.profileId,
      cryptoVersion: vault.cryptoVersion,
      revision,
      ownerEnvelope: vault.ownerEnvelope,
      shares: vault.shares.map(({ salt, envelope }) => ({ salt, envelope })),
      sections: vault.sections,
    }
  }

  /** Gives a section to edit, and makes it if it is not there. */
  function section<K extends SectionId>(id: K): NonNullable<Sections[K]> {
    const sections = profile.value.sections as Record<string, unknown>
    sections[id] ??= {}
    return sections[id] as NonNullable<Sections[K]>
  }

  return {
    link,
    profile,
    shares,
    protectedShares,
    hasPassword,
    readOnly,
    saving,
    dirty,
    alias,
    reset,
    takeShares,
    load,
    save,
    removeShare,
    updateShare,
    setPassword,
    remove,
    manageUrl,
    shareUrl,
    encryptedFile,
    section,
  }
})
