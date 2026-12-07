/**
 * Owner identity for the registration gate.
 *
 * This is a *display/UI* guard only until Auth is wired. The real owner check
 * must also be enforced in Postgres (see supabase/migrations). Keeping the
 * address in one place stops the UI from treating every admin as the owner.
 */
export const OWNER_EMAIL = (
  import.meta.env.VITE_OWNER_EMAIL ?? 'admin@besttimelearn.com'
).toLowerCase()

export function isOwnerEmail(email?: string | null): boolean {
  return Boolean(email) && email!.toLowerCase() === OWNER_EMAIL
}
