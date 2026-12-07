# Summary-22-RuleOfThisWev.md

## Overview
`RuleOfThisWev.md` is the owner's handwritten master rule (in Bangla) for the website — not a feature spec, but a binding business/security policy. It defines a **master lock** controlled only by the owner, a **public registration toggle**, **manual admin approval of every account**, **identity verification (phone, password, passport image, 30-second video, NID)**, **traceability of bad content to a verified person**, and a **"Trust – Draft" retention rule** so a user cannot escape accountability by deleting their account. It overrides/extends the Authentication, Roles, Profile and Admin CMS modules wherever they conflict.

## Core Rules
- **Owner-only master lock**: only the owner can open public access/registration. No one else can enable or bypass it.
- **Registration toggle**: when ON, the public can create accounts; when OFF, no one can register and a modal/message explains that registration is closed.
- **No self-service activation**: every account is manually reviewed and approved by the Admin. Signing up alone never grants access.
- **Identity verification is mandatory**: phone number, password, passport image, a 30-second identity video, and NID must be submitted.
- **Identity must match**: the account name must match the NID; photo and video stay on record for identification.
- **Accountability by design**: because every user is verified, not every post needs pre-moderation — bad content can be traced back to a real, verified person.
- **Deletion cannot erase accountability**: if a user deletes their account after an offense, the account is preserved in **"Trust – Draft"** for the Admin.
- **Deletion requires a request form**: the user must state why they want deletion; the Admin reads it, audits, and deletes personally if appropriate.
- **Full admin audit view**: the Admin can see everything — the public-facing profile plus everything the user sees in their own account.

## Key Points

### 1. Master Lock & Registration Gate
- A site/registration lock exists that only the owner controls ("তালার চাবি শুধু আমার কাছে").
- Opening the lock lets the public enter/create an account; closing it blocks new accounts.
- When closed, show a clear modal message instead of the registration form.
- The switch is a **server-side setting**, not a UI-only button — direct API/DB access must also be blocked.

### 2. Signup / KYC Data
- Required at registration:
  - Own phone number
  - Password
  - Passport image
  - Identity video (~30 seconds)
  - NID (national ID)
- Name must match the NID record.
- These are highly sensitive personal documents → private storage, strict access control, encryption, access logging, retention policy.

### 3. Manual Approval Workflow
- New account enters a **pending approval** state.
- Admin reviews submitted identity data and either approves or rejects.
- Only approved accounts can log in to the full platform / post / comment.
- No automatic approval, no role self-assignment, no paid-status self-grant.

### 4. Content Accountability
- Verification exists so the owner does not have to pre-check every video/photo/post.
- If a user uploads harmful content, the stored identity (name + NID + photo + video) makes them identifiable.
- Content records must be linked to the verified account/identity for traceability.
- Reports/moderation can trace content → account → verified identity (admin-only).

### 5. Account Deletion & "Trust – Draft"
- Normal users cannot hard-delete their account to avoid consequences.
- Deletion is a **request**: user submits a form explaining the reason.
- The account moves to **Trust – Draft** (admin-visible, preserved).
- Admin audits the account/content, then decides whether to delete.
- Audit scope: everything the public sees **plus** everything the user sees in their own account.

### 6. Admin Powers & Limits
- Admin can view KYC documents, full account data, and Trust – Draft records.
- Admin actions (approve/reject/suspend/delete/view KYC) must be logged.
- Admin access is still role-checked server-side; no secret keys or credentials exposed to the client.
- The rule does not grant admin the right to leak or misuse private identity data.

## Impact on Existing Modules
| Module | Change required |
|---|---|
| `03_Authentication.md` | Add registration kill-switch, pending-approval state, KYC capture, no auto-login before approval |
| `04_Database.md` | Add account status, KYC document tables/storage, Trust – Draft records, audit logs, RLS for pending users |
| `05_Roles.md` | Add account states (pending/approved/rejected/suspended/trust-draft) alongside roles |
| `09_Visibility.md` | Pending/unapproved users must not see or create protected content |
| `14_Admin_CMS.md` | Add approval queue, KYC review, Trust – Draft management, deletion-request review |
| `15_Student_Dashboard.md` | Gate dashboard behind approval; show pending/rejected status |
| `16_User_Profile.md` | Prevent users from editing verified identity fields; handle deletion request instead of instant delete |
| `18_Testing.md` | Test toggle bypass, approval bypass, KYC access control, deletion/retention |
| `19_Deployment.md` | Secure KYC storage, backups, retention/deletion policy, legal compliance |
| `21_Changelog.md` | Record these as core policy changes when implemented |

## Open Questions To Confirm Before Coding
- Does the master lock cover the **whole site** or only **account creation**? (The rule mentions both "enter the site" and "create account".)
- How long are rejected/deleted/Trust – Draft records retained?
- Who besides the owner can view KYC documents? Is a second reviewer allowed?
- What is the consent text and legal basis for storing NID/passport/video?
- Are KYC files encrypted at rest, and how is access logged?
- What are the accepted file formats/size limits for passport image and 30-second video?
- What is the expected approval SLA, and what message does a pending user see?
- Can a rejected user re-apply, and how many times?

## Dependencies
- `03_Authentication.md` — signup/login/session
- `04_Database.md` — schema, RLS, storage
- `05_Roles.md` — roles and permissions
- `09_Visibility.md` — access gating
- `14_Admin_CMS.md` — approval, audit, Trust – Draft
- `15_Student_Dashboard.md`, `16_User_Profile.md`
- `18_Testing.md`, `19_Deployment.md`, `21_Changelog.md`

## Must Follow For Coding
- **Enforce the lock server-side**: a DB/config flag checked in every registration path; UI toggle alone is not security.
- **Build an explicit account state machine**: `pending → approved / rejected`, plus `suspended`, `deletion_requested`, `trust_draft`.
- **Block all protected actions until approved** — login to dashboard, posting, commenting, liking, messaging.
- **Store KYC privately**: private storage bucket, no public URLs, signed/time-limited access, encryption, access logs.
- **Never expose NID/passport/video** in public profiles, search, feed, APIs, logs or client bundles.
- **Admin-only review screens** with server-side role checks and audit logging for every view/decision.
- **Deletion = request + Trust – Draft**, not hard delete; require a reason form and admin decision.
- **Preserve traceability**: link content/actions to the verified account and identity record.
- **Apply retention policy** and document legal/privacy compliance before launch.
- **Test bypass attempts**: direct API signup while locked, unapproved login, KYC URL guessing, self-deletion, role escalation.
- **Treat this rule as authoritative**: if another document conflicts, this policy wins and the other doc must be updated.
