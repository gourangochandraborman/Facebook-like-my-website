# Summary-18-Testing.md

## Overview
The Testing document defines how "Best Time Learn" (BTLDiT) verifies functionality, security, privacy, responsiveness, accessibility and release readiness. It covers scope, role-based test accounts, test levels, environment documentation, test-case format, core functional cases, a security testing strategy (auth, authorization, RLS, injection, uploads, APIs, XSS, secrets), regression, bug management, acceptance/release decisions, status tracking, automation guidance, a minimum release suite, and testing Definition of Done.

## Core Rules
- **Requirements before tests**: every test maps to an approved requirement or acceptance criterion.
- **Test actual behavior**: run the test; a plan, screenshot or successful build is not a pass.
- **Verify permissions at every layer**: UI, API and database; hidden UI is not security.
- **Positive and negative cases**: prove allowed actions work and denied actions are rejected.
- **Protect production data**: synthetic data, isolated environments, no real personal/payment data or production admin credentials in tests.
- **Prevent regressions**: re-run relevant suites after code, fix, dependency or deployment changes.
- **Record evidence**: status, environment, result, evidence and defect link for every executed test.
- **Security blockers**: unauthorized access, privilege escalation, auth bypass or destructive actions block release until resolved or formally risk-accepted.

## Key Points

### Scope
- **In scope**: auth/accounts, profiles/settings, RBAC, public/private posts, rich-text editor, uploads, comments/interactions (when implemented), courses/learning, search/filter/pagination/navigation, DB + RLS, APIs, UI states, responsive/a11y, performance/reliability, deployment config, regression/release readiness.
- **Out of scope unless approved**: third-party penetration testing, independent certification, guaranteed a11y/performance certification, third-party systems beyond integration points, unimplemented features.

### Roles & Test Accounts
- **Accounts**: Admin, Paid Student, User, anonymous visitor, User A / User B (ownership/isolation).
- **Permission matrix**: public content allowed to all; own profile requires login; private content denied unless explicitly granted; paid-only features require valid entitlement; role changes and private student data restricted to authorized admins.
- **Security rule**: a role label or frontend state is never sufficient authorization.

### Testing Levels
- **Unit**: validation, permission helpers, visibility rules, formatting, transformations, entitlement calculations.
- **Integration**: login↔provider, profile↔DB, upload↔storage, editor↔content API, roles↔authorization, queries↔RLS.
- **E2E**: sign-up/sign-in/edit/sign-out, admin publish flow, denied private access, eligible paid access, admin setting update.
- **Security, regression, acceptance** are separate required levels.

### Environment & Test Case Format
- **Document**: environment, app version/commit, browser, device, backend, DB, test account, data/fixtures, tester, date, result.
- **Safety**: no production admin creds in automation, no secrets in source control, don't disable RLS to pass, reset data between tests, isolate automated tests, control third-party dependencies, target the correct environment for destructive tests.
- **Case fields**: Test ID, feature, priority, preconditions, steps, expected, actual, status (Not Run/Pass/Fail/Blocked), evidence, defect ID.

### Core Functional Coverage
- **Authentication**: registration, login, invalid credentials, logout, session expiry, password recovery, email verification.
- **Profile/settings**: view/edit own profile, invalid input rejection, avatar validation, password change, privacy persistence.
- **Posts/visibility**: create/edit/delete permissions, public vs private access, cross-user denial, soft delete/restore where supported.
- **Editor**: formatting, sanitization, links/media, unsafe HTML handling.
- **Search/navigation**: authorized results only, empty/error states, filters, pagination, active nav, back/forward, direct routes.
- **Paid features**: entitlement enforced; changing frontend state cannot unlock; expired status re-evaluated.

### Security Testing
- **Auth/session**: provider or secure hashing, no account enumeration, protected pages/APIs, logout/revocation, token expiry, no secrets in URLs/logs.
- **Authorization/privilege escalation**: every role × protected operation; no cross-user data access; no self-granted admin/paid access; direct API calls checked; object IDs not manipulable.
- **RLS**: enable on exposed tables; SELECT/INSERT/UPDATE/DELETE policies; test anonymous/authenticated/owner/non-owner/admin; grants + policies together; test via DB/API not just UI; automate policy tests; private records unreachable by alternate queries.
- **Cross-user example**: User A creates private record → User B authenticates → attempts read/modify via API → denied and unchanged; repeat unauthenticated.
- **Input/injection**: titles, descriptions, profile fields, search, URLs, rich text, filenames, API params — server-side validation, safe output encoding, parameterized queries.
- **Uploads**: approved types, size/dimension limits, content validation (not just extension), safe storage/access, private uploads not public, malformed files handled, failed uploads leave no inconsistent records, client limits not bypassable.
- **API**: missing/invalid/expired auth, insufficient permission, invalid/missing fields, wrong types, bad IDs, oversized payloads, rate-limit paths, error responses without stack traces/secrets.
- **XSS/unsafe content**: controlled non-destructive payloads; validate/encode at trust boundaries.
- **Secrets/config**: no private keys/service-role creds in client bundles; per-environment variables; debug off in production; no secrets in source control; limited production access; dependency/config review.

### Responsive, Accessibility & Performance
- **Responsive**: desktop/tablet/mobile layouts, no horizontal scroll, touch targets, filters/modals fit, critical actions visible.
- **Accessibility**: logical headings, labels, keyboard navigation, focus visibility, dialog focus management, contrast, status not color-only, field-linked errors, screen-reader announcements.
- **Performance/reliability**: page load, query efficiency, pagination, no N+1, request timeouts/retries, graceful dependency failure, error rates.

### Regression, Bugs & Release
- **Regression required** after fixes, dependency updates, shared-module changes, schema/permission changes and before release.
- **Bug report**: ID, title, environment, severity, priority, steps, expected/actual, evidence, affected version, reporter, status, fix/retest.
- **Severity**: Critical (security/data loss/core failure), High, Medium, Low with documented handling.
- **Fix workflow**: reproduce → assess → fix → retest (including related negative cases) → regression → close with evidence.
- **Acceptance**: functional, security and quality criteria met; release decision = Accepted / Accepted with documented limitations / Rejected / Blocked.
- **Status values**: Not Run, In Progress, Pass, Fail, Blocked, Not Applicable, Needs Retest — Pass only after execution.
- **Tracking**: total/executed/passed/failed/blocked tests, pass rate (with executed count), open critical/high defects, regression status.
- **Automation**: incremental, stack-compatible unit/component tests; API + pgTAP-style DB policy tests; Playwright-style E2E prioritizing auth, protected routes, RBAC, visibility, profile, learning workflows; CI runs deps/lint/type/unit/integration/DB/E2E/regression/build/approval + smoke — only claim CI when verified.
- **Minimum release suite**: public pages, valid/invalid sign-in, sign-out protection, unauthorized private access denial, paid-only enforcement, admin rejection, profile persistence, visibility rules, upload restrictions, API/DB authorization, responsive critical flows, regression, no blockers, config review, recorded decision.

### Definition of Done
1. Requirements/acceptance criteria clear. 2. Applicable cases identified. 3. Tests executed. 4. Results recorded with correct status. 5. Failures investigated/tracked. 6. Defects fixed and retested. 7. Security/authorization checks done. 8. Regression passed. 9. Limitations/risks documented. 10. Release decision recorded by authorized reviewer.

## Dependencies
- All module specs: `03`–`16` (auth, DB, roles, feed, posts, editor, visibility, comments, likes, notifications, search, CMS, dashboard, profile)
- `17_Roadmap.md` — phases and priorities
- `19_Deployment.md` — environments, release gates
- `21_Changelog.md` — verified change/release records

## Must Follow For Coding
- **Write testable acceptance criteria first**; map each test to a requirement.
- **Test the backend and database directly** for authorization/RLS, not just the UI.
- **Include negative tests** for every protected operation and ownership boundary.
- **Use synthetic accounts/data** and isolated environments; never real personal data.
- **Don't weaken security to pass a test** (e.g., disabling RLS).
- **Record actual results and evidence**; never mark Pass without execution.
- **Automate incrementally** with the existing stack; don't introduce a framework without review.
- **Block release on unresolved critical/security defects** unless a documented, authorized decision exists.
- **Update the test register and changelog** after verified changes.
- **Report pass rate with execution count**; small-sample success is not release readiness.
