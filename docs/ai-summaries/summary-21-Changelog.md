# Summary-21-Changelog.md

## Overview
The Changelog defines how "Best Time Learn" (BTLDiT) records changes, versions and releases. It is a process document, not a history of completed work: it specifies what to record, how to separate Released from Unreleased, status definitions, change/release-note templates, feature/bug/security tracking, documentation traceability, database/API/config changes, deployment/rollback records, Git conventions, AI-assisted development rules, review checklists, Definition of Done and maintenance rules.

## Core Rules
- **Record only verified facts**: no planned features, assumed implementation, invented dates, versions, test results or deployments.
- **Separate lifecycle states**: Proposed → Approved → In Progress → Implemented → Testing → Verified → Released; also Rolled Back, Rejected, Blocked. Implemented ≠ tested; Verified ≠ deployed.
- **Unreleased stays separate** from confirmed releases; planned work must be clearly labeled, never presented as done.
- **Keep entries traceable**: link tasks, issues, commits, PRs, tests, migrations and releases when available.
- **Security-safe**: never include passwords, API keys, tokens, private student data or sensitive vulnerability details.
- **Document migration/compatibility/rollback** for risky changes.
- **Preserve history**: don't rewrite past entries to make unfinished work look complete.
- **Review before publishing**: check status, category, evidence, release info, risks and security.

## Key Points

### Purpose & Principles
- **Tracks**: features/improvements, bug fixes, UI/UX/a11y changes, auth/authorization/security, DB schema/migrations, APIs/integrations, AI Santun updates, docs, deployment/rollback/releases.
- **Principles**: accuracy, traceability, clarity, consistency, security, verification, accountability, reversibility.
- **Core principle**: the changelog reflects actual project history, not plans or assumptions.

### Format & Versioning
- **Structure** (Keep a Changelog-inspired): Added, Changed, Deprecated, Removed, Fixed, Security — use only relevant categories; no empty sections.
- **Entry rules**: user-facing language, useful technical detail, breaking changes/migrations, task/issue refs, test results only if executed, no credentials/private data, no rewritten history.
- **Semantic versioning**: `MAJOR.MINOR.PATCH` — incompatible / backward-compatible feature / backward-compatible fix.
- **Version rules**: don't assign a release version until approved; use Git tags where supported; pre-release labels only when appropriate; keep app version separate from doc version; a dev commit reference may be better than a fake stable release.

### Status Definitions
- **Proposed** suggested, not approved. **Approved** accepted. **In Progress** started. **Implemented** code/content exists. **Testing** verification underway. **Verified** required checks passed with evidence. **Released** confirmed in the intended environment. **Rolled Back**, **Rejected**, **Blocked** as applicable.
- A proposed roadmap item stays Proposed until actual work changes its status.

### Templates
- **Change entry**: Change ID (`CHG-YYYY-NNN`), title, date, status, type, area, related task/issue, commit/PR, owner, summary, reason, implementation details (files/migrations/config), verification (tests run, expected/observed, evidence, limitations), release info (version, environment, date, deployment ref), migration/compatibility, rollback plan, references.
- **Release notes**: version, date, status, environment, commit/tag, highlights, Added/Changed/Fixed/Security, breaking changes, database/config, testing/verification, known issues, rollback/recovery, references.

### Tracking & Traceability
- **Unreleased**: Added/Changed/Fixed/Security plus optional "Pending Work" clearly marked with real status.
- **Feature updates**: name, user need, roadmap item, implementation status, verification status, release reference, known limitations.
- **Bug fixes**: issue ID, observed vs expected, reproduction, root cause (only if established), fix summary, regression tests, evidence, release.
- **Security fixes**: communicate impact and resolution without secrets, exploit detail or unnecessary personal data; use private reporting for sensitive issues.
- **Documentation links**: `16_User_Profile.md`, `17_Roadmap.md`, `18_Testing.md`, `19_Deployment.md`, `20_Future_Features.md`, `21_Changelog.md` — update docs when behavior, requirements or architecture change.
- **DB/API/config changes**: purpose/scope, migration file/ID, execution order, app compatibility, data integrity/backup, API impact, env var names (never values), rollback/forward-fix, verification.
- **Deployment records**: release/deploy ID, version/commit, environment, start/end, responsible role, smoke results, monitoring/incident refs, rollback decision/outcome. A successful build does not confirm deployment.

### Git & AI-Assisted Work
- **Git**: descriptive commits, task-linked where practical, review significant changes, consistent release tags, no credentials/private data/unrelated files, record migrations/config, preserve history.
- **Commit examples**: `feat(profile): add profile editing`, `fix(auth): handle invalid session`, `docs(changelog): document verified release`, `test(visibility): cover private post access` — examples only, not proof of existing commits.
- **AI workflow**: One Prompt = One Feature → identify feature/area → review generated implementation → check unrelated changes → inspect auth/authz/DB/RLS impact → run tests and record actual results → update docs → record true status → create recoverable checkpoint → release only after review/verification. An AI success message is not evidence.

### Review, DoD & Maintenance
- **Review checklist**: change exists or proposal clearly marked; accurate description; correct status/category; linked tasks/commits/issues/docs; testing claims match evidence; release/deployment confirmed; breaking changes/migrations documented; no secrets; known issues disclosed; rollback documented; reviewed by the right role.
- **DoD**: change/proposal identified; status clear; summary + reason; references; verification evidence; release info accurate or pending; security/privacy respected; migration/rollback included; reviewed per policy. Release record complete only with required info + evidence; missing info marked pending, not guessed.
- **Maintenance**: add entries when meaningful changes occur (not only at project end); keep unreleased separate; preserve history; correct mistakes transparently; avoid duplicates; keep entries concise but technical; review before major releases; update related docs; never invent dates/versions/deploy results/test outcomes/features.

### Illustrative Examples
- The document contains example entries (Proposed profile editing, Implemented private-post visibility, Verified private-post access fix) explicitly marked as **not actual BTLDiT history**. They must not be treated as release records and should be replaced when real entries are added.

### Final Status (as documented)
- Draft complete, review pending; actual change history and current release version are **not confirmed**; implementation and production release status **not verified**.

## Dependencies
- `16_User_Profile.md` — profile/account/privacy changes
- `17_Roadmap.md` — planned phases/priorities
- `18_Testing.md` — test evidence and acceptance
- `19_Deployment.md` — environments, releases, rollback
- `20_Future_Features.md` — proposed features

## Must Follow For Coding
- **Update the changelog with real changes**, not roadmap intentions.
- **Use consistent statuses and categories**; never mark Verified/Released without evidence.
- **Link every entry** to task/issue/commit/PR/test where available.
- **Record migrations, env-var names, compatibility and rollback** for risky changes.
- **Never write secrets, tokens, passwords, private data or exploit details**.
- **Keep Unreleased separate from released versions**; don't pre-assign version numbers.
- **Correct mistakes transparently** and avoid duplicate entries.
- **Follow One Prompt = One Feature** with AI tools; inspect the actual diff before accepting.
- **Update related docs** when behavior or architecture changes.
- **Report pending/unverified information as pending**, never as fact.
