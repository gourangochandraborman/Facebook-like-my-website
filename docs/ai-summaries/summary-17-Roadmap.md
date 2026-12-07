# Summary-17-Roadmap.md

## Overview
The Project Roadmap defines the proposed development sequence for "Best Time Learn" (BTLDiT): phases, milestones, priorities, dependencies, risks, and evidence-based implementation tracking. It is a planning document — it does not confirm that any phase, feature, or milestone has been implemented or released. It covers phases 0–12 from audit through maintenance, plus task templates, status rules, AI-assisted workflow, Git practices, and progress reporting.

## Core Rules
- **Plan, don't claim**: a roadmap item is "Planned/Proposed" until real implementation and evidence change its status.
- **Foundation first**: architecture, auth, roles, data structures and configuration before dependent features.
- **Security in every phase**: not deferred to the end; review auth, permissions, validation, RLS, secrets and privacy continuously.
- **One Prompt = One Feature**: define scope, dependencies, protected functionality, acceptance criteria and tests before implementation.
- **Preserve existing functionality**: check impact on routes, components, schema, permissions and integrations before changing anything.
- **Evidence over assumptions**: completion requires implementation references and test evidence, not a prompt or a good-looking UI.
- **Keep the roadmap flexible**: record significant scope/priority changes with reason and impact.
- **No invented dates/owners**: assign only when scope, resources and dependencies are reviewed.

## Key Points

### Priority Levels
- **P0 Critical**: security vulnerability, data-integrity risk, core failure — fix immediately.
- **P1 High**: essential foundation/release functionality.
- **P2 Medium**: important improvement, scheduled after blockers.
- **P3 Low**: optional enhancement.
- Priority ≠ completion status; a blocked dependency means the task is not ready.

### Phases & Milestones
- **Phase 0 — Project Audit & Planning** (M0): identify repo/branch, inventory routes/components/auth/schema/APIs/roles, find broken or duplicated features, compare docs to reality, record blockers, approve initial scope.
- **Phase 1 — Foundation & Architecture** (M1): framework/backend split, env config, design system, migrations, Git workflow, build/validation baseline, error/log handling.
- **Phase 2 — Authentication & Authorization** (M2): registration/login/session/recovery, role definitions, protected routes, backend authorization, RLS/grants, prevent self-assigned privileged roles, negative tests.
- **Phase 3 — User Profile & Account Management** (M3): view/edit profile, server validation, image uploads, email/password flows, privacy controls, protected fields, deletion/retention, permission tests.
- **Phase 4 — Student Dashboard Core** (M4): layout, overview/stats, quick actions, recent activity, My Posts, Saved Posts, Notifications, activity timeline, account settings, role rules, all UI states, responsive + regression tests.
- **Phase 5 — Work Plan Feed** (M5): post data structures, creation, public/private visibility, edit/delete permissions, feed filtering, comments/likes if in scope, saved posts, cross-user access tests, moderation docs.
- **Phase 6 — Courses & Learning Resources** (M6): course data/enrollment, listing, details, lessons/videos/notes, Paid Student access, unavailable content, per-role access tests.
- **Phase 7 — Admin CMS & Management Tools** (M7): admin permissions, user/content management, moderation, server validation, audit records, non-admin rejection, workflow tests, recovery docs.
- **Phase 8 — Notifications & Activity** (M8, P2): types, storage/delivery, read/unread, actions, module integration, retention, access checks, dedupe, state tests.
- **Phase 9 — Testing & QA** (M9): requirements-to-tests matrix, unit/integration/security/RLS/a11y/performance/regression tests, defect tracking, release-readiness report.
- **Phase 10 — Deployment & Release** (M10): environment, secrets, migrations, backups, build, auth/callback URLs, pre-release checks, approved deploy, smoke tests, monitoring, release record.
- **Phase 11 — Monitoring & Maintenance** (M11, P2; urgent → P0): errors/logs, availability/performance, user issues, dependency updates, security advisories, migration history, backups, docs, recurring bugs, roadmap/changelog review.
- **Phase 12 — Approved Future Enhancements** (M12, P2/P3): search, widgets, filters, preferences, learning progress, accessibility, productivity, reporting, performance, AI — each requires need, scope, priority, dependencies, security review, acceptance criteria, test plan and approval.

### Status Model
- **Lifecycle**: Backlog → Planned → Ready → In Progress → In Review → Testing → Verified → Released.
- **Also**: Blocked, Deferred, Cancelled (with recorded reason).
- **Rule**: a failed test returns the task to an active status; Verified requires acceptance criteria + evidence.

### Task Template & Dependencies
- **Template fields**: Task ID, title, requirement, phase, priority, status, owner, dependencies, scope, out-of-scope, acceptance criteria, implementation reference, test reference, blocker, target date, completion evidence.
- **Common dependencies**: dashboard ← auth/profile/data access; paid features ← trusted enrollment; saved posts ← posts + saved records; notifications ← event sources + storage; CMS ← admin auth; DB changes ← migrations/deployment; release ← config/verification/rollback.

### Risk Register
- Unclear requirements, unverified existing code, incorrect role enforcement, untracked schema changes, missing regression tests, exposed secrets, uncontrolled feature growth, missing rollback plan, outdated docs, unverified third-party dependencies — each with mitigation.

### AI-Assisted Workflow & Git
- **Before**: one feature, read docs, inspect existing implementation, list dependencies/protected behavior, define acceptance criteria and tests.
- **During**: no unrelated redesigns, no unreviewed schema replacement, no secrets, explicit role/privacy requirements, ask what files change, review migrations/policy changes.
- **After**: inspect diffs, review UI, test success and denial paths, run regression, check build/errors, update status by evidence, record in changelog.
- **Git**: deployable main where practical, feature branches, diff review, no secrets/env files, migrations with code, descriptive commits, checks before merge, link changes to tasks.

### Tracking & Change Control
- **Weekly review**: completed + evidence, in progress, blocked, upcoming dependencies, bugs/security risks, milestone forecast, scope changes, roadmap/changelog update.
- **Metrics**: approved tasks completed, blocked tasks, criteria passed, open critical/high defects, release test results, verified milestones, released changes, outstanding dependencies.
- **Roadmap change workflow**: record → purpose → affected requirements → dependency/security/regression risk → schedule/resources → approval → update roadmap/docs → implement/verify → changelog.
- **No silent removal** of approved requirements or marking deferred work complete.

### Definition of Done
- **Documentation task**: content written, links checked, status accurate, review satisfied.
- **Implementation task**: requirements implemented, regressions reviewed, validation/authorization handled, tests executed, limitations recorded, implementation references available.
- **Verified task**: criteria reviewed, required + negative authorization tests pass, evidence recorded, remaining issues accepted.
- **Released task**: approval recorded, deployment successful, post-deploy checks pass, release notes updated, recovery available.

## Dependencies
- `15_Student_Dashboard.md` — dashboard requirements
- `16_User_Profile.md` — profile/account requirements
- `18_Testing.md` — test strategy/verification
- `19_Deployment.md` — environments/release/rollback
- `20_Future_Features.md` — proposed enhancements
- `21_Changelog.md` — actual change and release history

## Must Follow For Coding
- **Audit the real repository before implementing** (Phase 0); documents are not proof of current behavior.
- **Work phase-by-phase with one feature per prompt**; don't mix unrelated changes.
- **Define acceptance criteria and tests before coding**; record implementation + test references.
- **Enforce authorization at backend/DB**, not just UI; test denied paths.
- **Never commit secrets**; keep env config separate per environment.
- **Version database changes** with reviewed migrations and rollback/forward-fix plans.
- **Run regression checks** after every change to shared modules.
- **Update status only from evidence**; Implemented ≠ Verified ≠ Released.
- **Keep roadmap, docs and changelog in sync** after significant decisions.
- **Assign real owners/dates** only after scope and resources are reviewed.
