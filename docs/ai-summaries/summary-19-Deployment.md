# Summary-19-Deployment.md

## Overview
The Deployment document defines how "Best Time Learn" (BTLDiT) moves code and database changes safely from development to production. It covers environments, Git/release traceability, environment variables and secrets, production builds, migrations (including expand-and-contract and Supabase), a phased deployment workflow, hosting/SPA routing, production security, domain/DNS/HTTPS, monitoring/logging, backup/recovery, rollback (app + database), incident response, post-deploy smoke tests, release approval, deployment records, and a deployment Definition of Done.

## Core Rules
- **Separate environments**: development, staging/preview, production with isolated credentials and data.
- **Traceable releases**: version/commit, date, features/fixes, migrations, env changes, test results, known limitations, approver, rollback instructions.
- **Secrets never ship to the client**: only public config in frontend bundles; private keys/server credentials stay server-side or in a secret manager.
- **Migrations are versioned and reviewed**: test on isolated DB, check constraints/indexes/RLS, back up before high-risk changes, record migration version per release.
- **Gated release**: no deployment unless tests, security checks, build, config, backup readiness, rollback plan and approval are complete.
- **Security failures block release**: never informally waive critical security failures.
- **Verify, don't assume**: a successful build or "deployed" message does not prove correctness or security.
- **Record every release**: deployment result, smoke tests, incidents, known limitations, changelog entry.

## Key Points

### Environments
- **Development**: build/modify features, unit/integration tests, isolated local DB, synthetic data, no prod credentials, local env files out of source control.
- **Staging/Preview**: release review, auth/RBAC tests, migration/integration validation, smoke + regression, production-like config; confirm it is actually isolated before assuming so.
- **Production**: real users/data, only approved changes, production credentials, enforced authorization/DB security, release + migration history, verified backups, restricted admin access.

### Source Control & Traceability
- **Flow**: feature branch → one feature/fix → tests/build → review → merge to integration branch → staging/preview → acceptance/regression → approval → deploy approved commit/artifact → changelog.
- **Branch examples**: `main`, `develop`, `feature/user-profile`, `fix/private-content-access`, `hotfix/production-error` — match the real repo.
- **Every release identifies**: version, commit hash, deploy time, included changes, migrations, env changes, test results, limitations, approver, rollback instructions.

### Configuration & Build
- **Environment variables**: inventory per environment; public values (e.g., public client config) vs secret values (service-role key, private API keys); framework-specific exposure warnings (e.g., `VITE_`/`NEXT_PUBLIC_` are public); never commit real `.env` secrets.
- **Build verification**: run `npm run`/inspect `package.json` first; use the lockfile/package manager consistently; `npm ci` + `npm run build` only when confirmed for Vite/Next; build accepted when deps install, build/type/lint/tests pass, required env present, no build blockers, correct artifact and source revision.
- **Reality check**: a successful build does not prove security or functional correctness.

### Database & Migrations
- **Rules**: version-controlled migrations, review before production, test isolated, check data/indexes/constraints/RLS, plan long/destructive ops, back up, record version, verify app compatibility.
- **Expand-and-contract**: add compatible schema → deploy compatible code → backfill/migrate → verify → remove obsolete elements in a later reviewed release.
- **Supabase**: follow project CLI workflow; `supabase db diff` / `db reset` only on confirmed local project (reset is destructive — never against production data); verify migration status/target before remote apply.
- **RLS**: confirm required policies, test allowed/denied per role, new tables don't expose data, review grants/functions/storage, run `18_Testing.md` checks. A migration that runs without error is not automatically accepted.

### Deployment Workflow
- **Phase A — Prepare**: confirm requirements, review changes, source revision, env config, DB/storage changes, release/recovery plan.
- **Phase B — Validate**: install from lockfile, lint/type checks, unit/integration, security/authorization tests, build artifact, review logs for errors/secrets.
- **Phase C — Staging/Preview**: deploy build, verify auth/roles, DB/storage, smoke tests, regression, fix blockers, record acceptance; document risk if staging is unavailable.
- **Phase D — Production**: confirm approval/target/backup readiness, apply compatible migrations, deploy artifact, verify result, run smoke tests, review logs, record version/status.
- **Phase E — Post-deployment**: monitor errors/health, verify critical journeys and private-content protection, check for unexpected data/permission changes, record incidents/follow-ups, update changelog.

### Hosting, Security & Operations
- **Hosting**: correct build output, env vars, HTTPS, SPA fallback routing to `index.html` (or framework equivalent), cache headers; managed hosting (e.g., Lovable) follows its supported flow.
- **Production security**: auth/RBAC enforced server-side, RLS + grants reviewed, no secrets in client/build/logs, debug off, dependencies reviewed, least-privilege production access, storage policies, rate limiting.
- **Domain/DNS/HTTPS**: correct DNS records, valid TLS certificate, canonical redirects, auth callback URLs updated, HSTS/CSP where supported.
- **Monitoring/logging**: availability, error rates, latency, auth failures, DB/realtime/storage status, deploy events; logs must not contain secrets/tokens/passwords/private student data; health checks; alert thresholds.
- **Backup/recovery**: DB, storage, config; encryption, retention, off-site/versioned copies where possible; define RPO/RTO; test restores — an unverified backup is not a recovery plan.

### Rollback & Incident Response
- **Triggers**: downtime, critical journey failure, error spike, auth/authorization breakage, private data exposure, migration corruption/incompatibility, essential integration failure. Security incidents may need containment/access revocation before rollback.
- **App rollback**: identify release + last good version, assess data/security impact, notify owner, freeze deploys, use provider rollback or redeploy verified artifact, confirm DB compatibility, smoke test, verify auth/permissions/private data, monitor, record incident.
- **DB rollback**: code rollback ≠ migration rollback; determine reversibility, data changes, compatibility; use approved recovery or verified backup/forward-fix; verify integrity/policies; never run unreviewed destructive SQL as a shortcut.
- **Limitations**: an older deployment being live is not success — verify access, journeys, data consistency, permissions, no exposure, monitoring recovery. Document alternatives if no one-click rollback exists.
- **Incident response**: classify/contain, protect users, revoke exposed credentials, disable affected features, investigate logs/releases, restore, verify integrity/access, document cause/impact/actions, rotate secrets, add corrective tests and doc updates. No sensitive details in public reports.

### Smoke Tests, Approval & Records
- **Smoke tests**: homepage/public routes, assets, valid/invalid sign-in, sign-out, protected route denial, public/private visibility, admin protection, DB/API ops, uploads, responsive critical pages, no critical log errors — safe test accounts/data.
- **Before deploy**: requirements/change review, correct repo/branch, required + regression + security tests pass, build succeeds, env vars verified, migrations reviewed, backup/recovery ready, rollback documented, approval recorded.
- **After deploy**: deployment confirmed, smoke tests pass, auth/permissions verified, errors checked, monitoring reviewed, changelog updated, limitations/follow-ups recorded.
- **Deployment record**: release info, change summary, verification, outcome.

### Definition of Done
Deployment is complete when the approved version is live in the intended environment, post-deploy checks and smoke tests pass, config/migrations are accounted for, the release record and changelog are complete, and a verified recovery/rollback path exists.

## Dependencies
- `03_Authentication.md` — auth config/callbacks
- `04_Database.md` — schema/migrations/RLS
- `17_Roadmap.md` — phases/milestones
- `18_Testing.md` — release test gates
- `21_Changelog.md` — release history

## Must Follow For Coding
- **Never expose secret keys** in frontend code, bundles, URLs or logs; use environment-specific config.
- **Always use versioned migrations** with review, isolated testing and rollback/forward-fix planning.
- **Verify the target project/environment** before destructive DB commands.
- **Gate deployments** on tests, security checks, build, config and approval.
- **Run smoke tests against production** with safe accounts/data after every release.
- **Confirm DB compatibility** before rolling back app code; never shortcut with destructive SQL.
- **Rotate secrets and review access** after any exposure incident.
- **Keep backups tested**, not just scheduled.
- **Update `21_Changelog.md`** with verified release facts only.
- **Record real results**; do not invent dates, versions, deployments or test outcomes.
