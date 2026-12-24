import { loadProfile, type LoadedProfile } from './migrations'
import { PROFILE_FORMAT, SCHEMA_VERSION, SECTION_IDS, type Profile } from './profile'

interface StoredSection {
  v: number
  data: unknown
}

/** Makes the plaintext of each section. All sections are always there, also if they are blank. */
export function toStoredSections(profile: Profile): Record<string, StoredSection> {
  const names = new Set<string>([...SECTION_IDS, ...Object.keys(profile.sections)])
  const sections = profile.sections as Record<string, unknown>
  return Object.fromEntries(
    [...names].map((name) => [name, { v: profile.schemaVersion, data: sections[name] ?? null }]),
  )
}

export function fromStoredSections(
  stored: Record<string, unknown>,
  picture?: string,
): LoadedProfile {
  const entries = Object.entries(stored) as [string, StoredSection][]
  return loadProfile({
    format: PROFILE_FORMAT,
    schemaVersion: entries[0]?.[1].v ?? SCHEMA_VERSION,
    ...(picture && { picture }),
    sections: Object.fromEntries(
      entries.filter(([, section]) => section.data !== null).map(([name, s]) => [name, s.data]),
    ),
  })
}
