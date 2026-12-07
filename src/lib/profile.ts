/**
 * 15_Student_Dashboard.md Part 7 — shared profile-field validation.
 *
 * The same normalizer runs in the Account Settings form and in
 * `AuthContext.updateProfile`, so the UI can never drift from the persisted
 * rules. Optional fields distinguish "not submitted" (`undefined`, keep the
 * current value) from "submitted empty" (clear the value).
 */

export const PROFILE_NAME_MIN = 3
export const PROFILE_NAME_MAX = 60
export const PROFILE_USERNAME_MIN = 3
export const PROFILE_USERNAME_MAX = 32
export const PROFILE_BIO_MAX = 200
export const PROFILE_WEBSITE_MAX = 200

export interface ProfileInput {
  name: string
  username?: string
  bio?: string
  website?: string
}

export interface ProfileValues {
  name: string
  username?: string
  bio?: string
  website?: string
}

export interface ProfileErrors {
  name?: string
  username?: string
  bio?: string
  website?: string
}

/**
 * Reject terminal/control characters without a control-character regex.
 * Bios may keep real line breaks; names and hostnames may not.
 */
function hasControlCharacters(value: string, allowLineBreaks = false): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0
    if (code === 0x7f) return true
    if (code >= 0x20) continue
    if (allowLineBreaks && (code === 0x0a || code === 0x0d)) continue
    return true
  }
  return false
}

/** Allow values like `example.com/path` by adding an https scheme first. */
export function normalizeWebsite(
  raw: string,
): { value?: string; error?: string } {
  const trimmed = raw.trim()
  if (!trimmed) return { value: undefined }
  if (trimmed.length > PROFILE_WEBSITE_MAX) {
    return {
      error: `Website must be ${PROFILE_WEBSITE_MAX} characters or fewer.`,
    }
  }
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return { error: 'Website must use an http:// or https:// address.' }
    }
    if (!url.hostname || hasControlCharacters(url.hostname)) {
      return { error: 'Enter a valid website address.' }
    }
    return { value: url.toString() }
  } catch {
    return { error: 'Enter a valid website address.' }
  }
}

/** Only ever hand a safe http(s) URL to an anchor or window.open. */
export function safeWebsiteHref(raw?: string): string | undefined {
  if (!raw) return undefined
  const result = normalizeWebsite(raw)
  return result.error ? undefined : result.value
}

export function validateProfileInput(input: ProfileInput): {
  values: ProfileValues
  errors: ProfileErrors
} {
  const errors: ProfileErrors = {}

  const name = input.name.trim().replace(/\s+/g, ' ')
  if (name.length < PROFILE_NAME_MIN) {
    errors.name = `Full name must be at least ${PROFILE_NAME_MIN} characters.`
  } else if (name.length > PROFILE_NAME_MAX) {
    errors.name = `Full name must be ${PROFILE_NAME_MAX} characters or fewer.`
  } else if (hasControlCharacters(name)) {
    errors.name = 'Full name contains unsupported characters.'
  }

  let username: string | undefined
  if (input.username !== undefined) {
    const candidate = input.username.trim().toLowerCase()
    if (!candidate) {
      errors.username = 'Username is required.'
    } else if (
      candidate.length < PROFILE_USERNAME_MIN ||
      candidate.length > PROFILE_USERNAME_MAX
    ) {
      errors.username = `Username must be ${PROFILE_USERNAME_MIN}–${PROFILE_USERNAME_MAX} characters.`
    } else if (!/^[a-z0-9][a-z0-9_-]*$/.test(candidate)) {
      errors.username =
        'Username can use lowercase letters, numbers, hyphens and underscores only.'
    } else {
      username = candidate
    }
  }

  let bio: string | undefined
  if (input.bio !== undefined) {
    const candidate = input.bio.trim()
    if (candidate.length > PROFILE_BIO_MAX) {
      errors.bio = `Bio must be ${PROFILE_BIO_MAX} characters or fewer.`
    } else if (hasControlCharacters(candidate, true)) {
      errors.bio = 'Bio contains unsupported characters.'
    } else {
      bio = candidate || undefined
    }
  }

  let website: string | undefined
  if (input.website !== undefined) {
    const result = normalizeWebsite(input.website)
    if (result.error) errors.website = result.error
    else website = result.value
  }

  return { values: { name, username, bio, website }, errors }
}

export function firstProfileError(errors: ProfileErrors): string | null {
  return (
    errors.name ??
    errors.username ??
    errors.bio ??
    errors.website ??
    null
  )
}
