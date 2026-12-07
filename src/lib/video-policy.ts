/**
 * Video posting permission (spec §17 addendum, v4) — THREE independent controls:
 *   - modes.upload:        videos picked from the user's computer gallery
 *   - modes.link:          direct media links pasted from ANY website (mp4/webm/…)
 *   - modes.platformEmbed: YouTube/Facebook/Vimeo/Dailymotion PAGE links may be
 *                          embedded inline via the platforms' OFFICIAL iframe
 *                          (the only legal way to play those videos in-app,
 *                          with BTL chrome around it). DEFAULT OFF — zero
 *                          third-party dependency unless the admin opts in.
 * Role grants are shared across all three (default Admin-only).
 * Enforced client-side (demo) at composer + publish.
 * Migrations: v3 { upload, link } and legacy { enabled } both upgrade here.
 */
export type VideoRoleKey = 'admin' | 'paid_student' | 'user'

export interface VideoPolicy {
  modes: {
    upload: { enabled: boolean }
    link: { enabled: boolean }
    platformEmbed: { enabled: boolean }
    /** "Watch on YouTube / Facebook" link-out button on the Course Player — OPTIONAL external escape hatch. */
    platformLinkOut: { enabled: boolean }
  }
  roles: Record<VideoRoleKey, boolean>
}

export const DEFAULT_VIDEO_POLICY: VideoPolicy = {
  modes: {
    upload: { enabled: true },
    link: { enabled: true },
    platformEmbed: { enabled: false }, // third-party OFF by default
    platformLinkOut: { enabled: true }, // link-out button ON by default (toggleable anytime)
  },
  roles: { admin: true, paid_student: false, user: false },
}

const KEY = 'btl.video-policy'

interface LegacyVideoPolicy {
  enabled?: boolean
  modes?: {
    upload?: { enabled?: boolean }
    link?: { enabled?: boolean }
    platformEmbed?: { enabled?: boolean }
    platformLinkOut?: { enabled?: boolean }
  } & Record<string, unknown>
  roles?: Partial<Record<VideoRoleKey, boolean>>
}

function cloneDefaults(): VideoPolicy {
  return {
    modes: {
      upload: { enabled: true },
      link: { enabled: true },
      platformEmbed: { enabled: false },
      platformLinkOut: { enabled: true },
    },
    roles: { ...DEFAULT_VIDEO_POLICY.roles },
  }
}

export function readVideoPolicy(): VideoPolicy {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return cloneDefaults()
    const parsed = JSON.parse(raw) as Partial<VideoPolicy> & LegacyVideoPolicy
    const roles: VideoPolicy['roles'] = {
      ...DEFAULT_VIDEO_POLICY.roles,
      ...(parsed.roles ?? {}),
    }

    // Legacy v2: { enabled: bool, roles } → both modes follow the flag, embed off
    if (!parsed.modes && typeof parsed.enabled === 'boolean') {
      const flag = parsed.enabled
      return {
        modes: {
          upload: { enabled: flag },
          link: { enabled: flag },
          platformEmbed: { enabled: false },
          platformLinkOut: { enabled: true },
        },
        roles,
      }
    }

    const upload = parsed.modes?.upload?.enabled
    const link = parsed.modes?.link?.enabled
    const platformEmbed = parsed.modes?.platformEmbed?.enabled
    const platformLinkOut = parsed.modes?.platformLinkOut?.enabled
    return {
      modes: {
        upload: { enabled: typeof upload === 'boolean' ? upload : true },
        link: { enabled: typeof link === 'boolean' ? link : true },
        platformEmbed: { enabled: typeof platformEmbed === 'boolean' ? platformEmbed : false },
        platformLinkOut: { enabled: typeof platformLinkOut === 'boolean' ? platformLinkOut : true },
      },
      roles,
    }
  } catch {
    return cloneDefaults()
  }
}

export function writeVideoPolicy(next: VideoPolicy): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* quota */
  }
}

export function resetVideoPolicy(): VideoPolicy {
  writeVideoPolicy(cloneDefaults())
  return readVideoPolicy()
}

function roleGranted(
  account: { role?: string | null } | null | undefined,
  policy: VideoPolicy,
): boolean {
  const role = account?.role
  if (role === 'admin') return policy.roles.admin
  if (role === 'paid_student') return policy.roles.paid_student
  return policy.roles.user
}

export function canUploadVideo(
  account: { role?: string | null } | null | undefined,
  policy?: VideoPolicy,
): boolean {
  const p = policy ?? readVideoPolicy()
  return p.modes.upload.enabled && roleGranted(account, p)
}

export function canLinkVideo(
  account: { role?: string | null } | null | undefined,
  policy?: VideoPolicy,
): boolean {
  const p = policy ?? readVideoPolicy()
  return p.modes.link.enabled && roleGranted(account, p)
}

/** May this account embed platform (YouTube/FB/…) page links in-app?
 *  Requires link mode ON + the platform-embed switch ON + role grant. */
export function canPlatformEmbed(
  account: { role?: string | null } | null | undefined,
  policy?: VideoPolicy,
): boolean {
  const p = policy ?? readVideoPolicy()
  return p.modes.platformEmbed.enabled && p.modes.link.enabled && roleGranted(account, p)
}

export function canPostVideo(
  account: { role?: string | null } | null | undefined,
  policy?: VideoPolicy,
): boolean {
  return canUploadVideo(account, policy) || canLinkVideo(account, policy)
}

/** Single source of truth for the "Watch on YouTube / Facebook" link-out button. */
export function isPlatformLinkOutEnabled(policy?: VideoPolicy): boolean {
  const p = policy ?? readVideoPolicy()
  return p.modes.platformLinkOut.enabled
}
