import { changeDetails } from './migrateDetails'
import { splitInterestAndJoinKinks } from './migrateKinks'
import { profileSchema, SCHEMA_VERSION, type Profile } from './profile'

type Raw = Record<string, unknown>
export type Migration = (profile: Raw) => Raw

/** `migrations[n]` changes a profile from version n to version n + 1. */
export const migrations: Record<number, Migration> = {
  1: splitInterestAndJoinKinks,
  2: changeDetails,
}

export class ProfileFormatError extends Error {}

export interface LoadedProfile {
  profile: Profile
  /** A newer application made this profile. Do not save it. */
  readOnly: boolean
}

export function migrate(raw: Raw, target: number, steps: Record<number, Migration>): Raw {
  let current = raw
  for (let version = Number(raw.schemaVersion); version < target; version++) {
    const step = steps[version]
    if (!step) throw new ProfileFormatError(`There is no migration from version ${version}.`)
    current = { ...step(current), schemaVersion: version + 1 }
  }
  return current
}

export function loadProfile(input: unknown): LoadedProfile {
  const raw = input as Raw | null
  if (typeof raw !== 'object' || raw === null || !Number.isInteger(raw.schemaVersion)) {
    throw new ProfileFormatError('This is not an OurKinks profile.')
  }
  const result = profileSchema.safeParse(migrate(raw, SCHEMA_VERSION, migrations))
  if (!result.success) {
    const where = result.error.issues[0]?.path.join('.') || 'the file'
    throw new ProfileFormatError(`The profile is not valid. Problem in: ${where}.`)
  }
  return { profile: result.data, readOnly: result.data.schemaVersion > SCHEMA_VERSION }
}
