# Summary-16-User_Profile.md

## Overview
The User Profile module lets authenticated users view and manage their profile, account information, security, and privacy settings in "Best Time Learn" (BTLDiT). It covers profile viewing/editing, avatar management, email and password flows through the authentication provider, privacy controls, role/subscription display, RLS-protected database access, responsive/accessible UI, and testing. It integrates with Authentication, Student Dashboard, Admin CMS, and Paid Student features.

## Core Rules
- **Identity from auth context**: never trust a client-provided `user_id`; ownership comes from the authenticated session.
- **Least privilege**: users edit only their own permitted fields; role, paid entitlement, ownership and system fields are immutable from the profile form.
- **Server-side validation**: client validation is UX only; all input is re-validated and authorized on the server.
- **RLS + grants**: database-level policies enforce read/insert/update/delete; hiding UI is not access control.
- **Auth provider owns credentials**: no plaintext passwords, no custom password store, email changes use the provider's verification flow.
- **Privacy by default**: private fields never returned to unauthorized clients, including through search, activity, logs or errors.
- **Audit sensitive actions**: administrative and security-relevant operations are logged without secrets or unnecessary personal data.
- **Reuse existing stack**: follow the project's authentication, design system and data-access conventions.

## Key Points

### Roles & Capabilities
- **Admin**: own-profile edits, authorized account settings, limited management of other profiles, suspension/deactivation only via approved CMS features. No automatic access to passwords/secrets.
- **Paid Student**: own-profile edits, password change, privacy prefs, enrollment/paid status display, student dashboard access. Paid status must come from trusted server data.
- **User**: own-profile view/edit, account settings, privacy, password change/recovery, own account status, sign out.
- **Forbidden for all**: changing own role, granting paid access, editing another user's private profile.

### Profile Page
- **Sections**: header (avatar, display name, username, role, paid status, created date), personal info, account info, profile image, role/enrollment, privacy, security, account actions.
- **Routes** (illustrative): `/profile`, `/profile/edit`, `/settings/account`, `/settings/privacy`, `/settings/security` — reuse existing routes, no duplicates.
- **Data fields**: `id`, `user_id`, `display_name`, `username`, `avatar_url`, `bio`, `phone`, `country`, `preferred_language`, `created_at`, `updated_at`. Logical proposal, not verified schema.
- **Viewing**: validate session → load own profile → apply authorization → show allowed fields, role/status, handle missing data, loading and errors.

### Editing & Validation
- **Editable**: display name, username, avatar, bio, phone, country, preferred language (per policy).
- **Non-editable**: user id, auth ownership, timestamps, role, admin privileges, paid status, payment verification, other access fields.
- **Save flow**: load values → edit → client validation → server validation → authorization → persist → refresh → success/error message.
- **Validation**: required/length rules, username uniqueness/characters, bio max length, phone format, country/language allow-lists, image type/size/content. Preserve valid input on recoverable errors.

### Avatar / Media
- Approved formats only, configurable size limit, content/type validation (not just extension), safe generated storage names, replace restricted to owner, default avatar fallback, failed uploads don't corrupt profile, storage visibility matches profile policy.

### Account & Security
- **Email**: display own email + verification status; changes via provider flow with re-verification; duplicates/failures handled; no tokens exposed.
- **Password**: require current password/re-auth where supported, apply policy, use provider, rotate/invalidate sessions as configured, notify user, never log plaintext.
- **Reset**: secure time-limited provider flow, avoid account enumeration, no passwords via support.
- **Sessions**: protected routes, graceful expiry, sign-out, invalidation after sensitive events, no tokens in insecure client storage, no server secrets in browser.
- **Account deletion vs deactivation**: distinct operations, clear consequences, confirmation/re-auth, retention policy, related records (posts, comments, saved, enrollment) handled, admin-only deletion rules (see RuleOfThisWev trust-draft concept).

### Privacy & Role Status
- **Controls**: profile visibility, bio/avatar/contact visibility, username visibility, optional discovery.
- **Enforcement**: DB queries and API responses; consistent with search, activity and notifications; not just hidden elements.
- **Role/subscription**: display from trusted source, distinguish role vs enrollment status, handle pending/expired/suspended, refresh after changes, never trust browser values.

### Database, API & RLS
- **Model**: one auth account ↔ at most one primary profile; roles managed separately; enrollment in its own module; timestamps system-managed.
- **DB rules**: keys/constraints, required fields, consistent timestamps, ownership immutability, reviewed indexes, grants/RLS, reproducible migrations.
- **RLS intent**: read per visibility policy, insert only own identity, update own permitted fields, delete only approved workflow; public profile exposes only public fields.
- **RLS tests**: unauthenticated, own read, other-user read, other-user update, change own `user_id`/role, authorized admin action, insufficient grants.
- **API ops**: read/update own profile, upload avatar, change email/password, request deletion, admin management — authenticated, server-validated, minimal responses, consistent errors, rate limits, no stack traces.

### UI States, Responsive & Accessibility
- **States**: loading, empty, validation error, network error with retry, permission error, expired session redirect, success only after backend confirmation, failure preserves input.
- **Responsive**: desktop/tablet/mobile, no overflow, image scaling, visible messages, accessible account actions.
- **Accessibility**: labels, keyboard nav, visible focus, accessible icon buttons, errors tied to fields, contrast, alt text, no color-only status, accessible dialogs.

### Testing & Acceptance
- **Functional**: view, valid update, invalid rejection, avatar upload/rejection, network failure, persistence after reload, password/email via provider, sign-out/expiry.
- **Authorization**: blocked signed-out access, no cross-user edit, no self-granted paid/admin role, ownership immutability, admin permissions enforced.
- **Privacy**: private fields not returned, settings change behavior, no leaks via search/activity/errors.
- **Regression**: auth, dashboard, CMS, enrollment, related modules still work.
- **Acceptance**: functionality + permissions/security + quality/evidence all verified before release.

## Dependencies
- `03_Authentication.md` — sessions, password/email flows
- `04_Database.md` — schema, RLS, migrations
- `05_Roles.md` — role and permission model
- `14_Admin_CMS.md` — admin profile management
- `15_Student_Dashboard.md` — account settings integration
- `17_Roadmap.md`, `18_Testing.md`, `19_Deployment.md`, `20_Future_Features.md`, `21_Changelog.md`

## Must Follow For Coding
- **Derive identity from the trusted auth context**; ignore client-supplied ownership/role fields.
- **Write explicit RLS policies** for SELECT/INSERT/UPDATE/DELETE and test allowed + denied cases.
- **Keep auth-managed fields out of the profile form**; use provider APIs for email/password.
- **Validate and sanitize** every field server-side; enforce length/format/allow-lists.
- **Secure uploads**: type+content+size checks, safe names, owner-only replace, storage policies.
- **Never expose** tokens, secrets, internal errors, or private fields in APIs/logs.
- **Protect ownership**: block updates that change `user_id` or role, even via crafted requests.
- **Handle all UI states** and confirm success only after backend persistence.
- **Accessibility & responsiveness** are release requirements, not optional polish.
- **Maintain integration integrity**: profile changes must reflect consistently in dashboard, feed, search and CMS.
- **No false completion**: mark Verified only with executed tests and recorded evidence.
