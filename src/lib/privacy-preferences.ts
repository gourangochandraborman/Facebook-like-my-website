/**
 * 15_Student_Dashboard.md Part 7 — enforceable privacy preferences.
 *
 * The demo only has one privacy surface that can be enforced consistently:
 * whether the member appears in the Members directory and the global member
 * search. Activity history is already owner-only, contact details are never
 * exposed to non-admins, and post visibility is enforced by `canSeePost`.
 * We therefore expose exactly one switch instead of a visual-only settings
 * page that would claim controls the app cannot honour.
 */
import { readStorage, writeStorage } from '@/lib/storage'

const KEY_PREFIX = 'privacy-prefs-'

export interface PrivacyPreferences {
  /** Show this member in the Members directory and global member search. */
  discoverable: boolean
}

export const DEFAULT_PRIVACY_PREFERENCES: PrivacyPreferences = {
  discoverable: true,
}

/** Same-tab change signal for surfaces that are already mounted (topbar search). */
export const PRIVACY_PREFERENCES_CHANGED_EVENT = 'btl:privacy-preferences-changed'

function readPreferences(userId: string): PrivacyPreferences {
  const stored = readStorage<Partial<PrivacyPreferences>>(
    `${KEY_PREFIX}${userId}`,
    {},
  )
  return {
    // Only a literal `false` opts out; malformed rows fall back to the default.
    discoverable: stored.discoverable !== false,
  }
}

export const privacyPreferencesStore = {
  list: (userId: string): PrivacyPreferences => readPreferences(userId),
  save: (userId: string, preferences: PrivacyPreferences): PrivacyPreferences => {
    const next: PrivacyPreferences = {
      discoverable: preferences.discoverable === true,
    }
    writeStorage(`${KEY_PREFIX}${userId}`, next)
    try {
      window.dispatchEvent(new Event(PRIVACY_PREFERENCES_CHANGED_EVENT))
    } catch {
      /* storage-less environments */
    }
    return readPreferences(userId)
  },
}

export function isDiscoverable(userId: string): boolean {
  return readPreferences(userId).discoverable
}
