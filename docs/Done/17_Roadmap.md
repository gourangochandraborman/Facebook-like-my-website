নিচে `17_Roadmap.md`-এর সম্পূর্ণ কপি-পেস্টযোগ্য ডকুমেন্ট দেওয়া হলো। Roadmap-টি এমনভাবে সাজানো হয়েছে, যাতে প্রতিটি Phase-এর কাজ, Milestone, Dependencies, Priority এবং বাস্তব Implementation Status আলাদাভাবে ট্র্যাক করা যায়। নিরাপত্তা ও রিলিজ পরিকল্পনায় OWASP-এর Secure Development Lifecycle এবং Supabase-এর Deployment/Migration নির্দেশনাও বিবেচনা করা হয়েছে।&#x20;

[image](https://www.google.com/s2/favicons?domain=https://devguide.owasp.org\&sz=32)

OWASP Developer Guide

+2



# 17 — Project Roadmap, Phases, Milestones & Implementation Tracking

**Project:** Best Time Learn – Digital IT (BTLDiT)\
**Document File:** `17_Roadmap.md`\
**Document Type:** Project Development Roadmap\
**Version:** 0.1.0\
**Documentation Status:** Draft Complete\
**Review Status:** Pending\
**Implementation Status:** Not Verified

---

## 1. Purpose

This document defines the proposed development roadmap for the BTLDiT platform.

It establishes a structured approach to planning, prioritizing, implementing, testing, releasing, and maintaining project features.

The roadmap helps the project team:

- Break the project into manageable development phases.
- Define milestones and measurable completion criteria.
- Identify dependencies between modules.
- Prioritize security and core functionality.
- Track planned and actual implementation progress.
- Record blockers and unresolved decisions.
- Coordinate testing, deployment, and maintenance.
- Prevent future feature requests from disrupting approved work.

**Important:** This roadmap is a planning document. It does not confirm that any phase, milestone, or feature has been implemented or released.

---

## 2. Project Vision

BTLDiT is intended to support learning, productivity, planning, and collaboration through a structured digital platform.

The roadmap should support these core goals:

1. Provide a reliable authentication and account system.
2. Support Admin, Paid Student, and general User experiences.
3. Provide a consistent Student Dashboard.
4. Support learning-related posts and Work Plan Feed functionality.
5. Manage courses, learning resources, and student activity.
6. Protect private information through appropriate authorization.
7. Provide an maintainable administration and content-management workflow.
8. Establish a repeatable testing and deployment process.
9. Allow future enhancements without unnecessarily breaking existing features.

The exact project scope must be confirmed against the approved requirements and actual repository.

---

## 3. Roadmap Principles

### 3.1 Build the Foundation First

Core architecture, authentication, authorization, data structures, and environment configuration should be reviewed before implementing features that depend on them.

### 3.2 Security Is Part of Every Phase

Security must not be postponed until the end of development.

Review authentication, role permissions, data validation, database access policies, secret management, and privacy throughout the development lifecycle.

### 3.3 One Prompt = One Feature

When using an AI development tool such as Lovable, keep each implementation prompt focused on one clearly defined feature or small, directly related change.

Before implementation:

- State the intended feature.
- Identify relevant existing components.
- List the requirements that must remain unchanged.
- Define acceptance criteria.
- Identify dependencies.
- Specify the tests required.

After implementation, inspect the result before beginning another feature.

### 3.4 Preserve Existing Functionality

Every change must consider its impact on existing routes, components, database structures, permissions, and integrations.

Do not replace working features simply to implement an unrelated enhancement.

### 3.5 Track Evidence, Not Assumptions

A task must not be marked complete because a prompt was submitted, a UI preview looks correct, or a developer expects the feature to work.

Completion should be supported by implementation references and appropriate test evidence.

### 3.6 Keep the Roadmap Flexible

Priorities may change when dependencies, security risks, technical limitations, or user needs change.

Every significant change should be recorded with its reason and impact.

---

## 4. Project Scope

The roadmap covers the following major areas.

| Area                 | Scope                                                                |
| -------------------- | -------------------------------------------------------------------- |
| Foundation           | Architecture review, repository structure, environment configuration |
| Authentication       | Registration, login, sessions, recovery, and protected routes        |
| User Management      | User profiles, roles, and account settings                           |
| Student Dashboard    | Overview, activity, posts, saved items, and notifications            |
| Work Plan Feed       | Learning-related posts, visibility, comments, and collaboration      |
| Course Management    | Course records, enrollment, and access rules                         |
| Learning Resources   | Lessons, videos, notes, and educational materials                    |
| Admin CMS            | Authorized administration and content management                     |
| Database             | Schema, relationships, migrations, and access policies               |
| APIs                 | Data access, validation, authorization, and error handling           |
| UI and Accessibility | Responsive layouts, accessible controls, and consistent components   |
| Testing              | Functional, integration, security, and regression tests              |
| Deployment           | Environments, configuration, release, and rollback                   |
| Maintenance          | Bug handling, changelog, documentation, and future improvements      |

This scope is a proposed planning baseline. Confirm each area against the current application before treating it as approved implementation scope.

---

## 5. Priority Definitions

Use the following priority levels for roadmap tasks.

| Priority      | Meaning                                                                     | Recommended Handling                           |
| ------------- | --------------------------------------------------------------------------- | ---------------------------------------------- |
| P0 — Critical | Security vulnerability, serious data integrity risk, or core system failure | Address immediately before normal feature work |
| P1 — High     | Essential foundation or required release functionality                      | Prioritize before optional enhancements        |
| P2 — Medium   | Important functionality or quality improvement                              | Schedule after blocking dependencies           |
| P3 — Low      | Optional enhancement or non-essential improvement                           | Schedule when resources permit                 |

### Priority Rules

- Security and data-integrity issues take precedence over cosmetic improvements.
- A feature blocked by an unfinished dependency must not be treated as ready for implementation.
- Priority does not mean completion status.
- Priority may change after technical review.
- Every P0 or P1 task should have a clear owner and next action.

---

## 6. Phase Overview

The following phases describe a proposed development sequence.

| Phase    | Name                                | Main Outcome                                       | Priority |
| -------- | ----------------------------------- | -------------------------------------------------- | -------- |
| Phase 0  | Project Audit and Planning          | Confirm existing scope, architecture, and gaps     | P1       |
| Phase 1  | Foundation and Architecture         | Establish reliable technical foundations           | P1       |
| Phase 2  | Authentication and Authorization    | Secure account access and role enforcement         | P1       |
| Phase 3  | User Profile and Account Management | Provide safe profile and account controls          | P1       |
| Phase 4  | Student Dashboard Core              | Deliver the essential dashboard experience         | P1       |
| Phase 5  | Work Plan Feed                      | Implement learning-related posts and collaboration | P1       |
| Phase 6  | Courses and Learning Resources      | Connect students to authorized learning content    | P1       |
| Phase 7  | Admin CMS and Management Tools      | Provide approved administrative workflows          | P1       |
| Phase 8  | Notifications and Activity          | Deliver relevant account and learning activity     | P2       |
| Phase 9  | Testing and Quality Assurance       | Verify functional and non-functional requirements  | P1       |
| Phase 10 | Deployment and Release              | Release through a controlled deployment process    | P1       |
| Phase 11 | Monitoring and Maintenance          | Maintain reliability and address defects           | P2       |
| Phase 12 | Approved Future Enhancements        | Add prioritized improvements                       | P2/P3    |

**Planning note:** Some phases may overlap. Security, documentation, and testing activities must continue throughout development rather than waiting for a dedicated phase.

---

## 7. Phase 0 — Project Audit and Planning

**Objective:** Understand what already exists before changing the application.

### Tasks

- Identify the active repository and project branch.
- Review the existing application routes.
- Inventory current pages and reusable components.
- Review the authentication implementation.
- Review the actual database schema and migrations.
- Identify current API integrations.
- Review roles and authorization policies.
- Identify unfinished, duplicated, or broken features.
- Compare implementation with existing documentation.
- Record known issues and technical blockers.
- Confirm the initial release scope.

### Milestone M0 — Project Baseline Confirmed

The milestone may be marked complete when:

- The active repository has been identified.
- Existing features have been inventoried.
- Important architecture and security gaps are documented.
- The initial release scope is approved.
- The team has a prioritized implementation backlog.

**Dependencies:** Access to the repository and relevant project configuration.

**Priority:** P1.

**Status:** Not Verified.

---

## 8. Phase 1 — Foundation and Architecture

**Objective:** Establish the technical foundation required by subsequent modules.

### Tasks

- Confirm the frontend framework and project structure.
- Confirm backend and database responsibilities.
- Establish development and production configuration practices.
- Identify the approved UI component and design system.
- Define environment variable requirements.
- Establish Git branching and change-review conventions.
- Define database migration practices.
- Establish a baseline build and validation process.
- Document the application architecture.
- Confirm how errors and logs should be handled.

### Milestone M1 — Foundation Ready

Completion requires:

- The application builds using the documented process.
- Required environment configuration is documented.
- Database changes can be tracked reproducibly where applicable.
- Core architecture decisions are recorded.
- Existing functionality is protected by an agreed validation process.

**Dependencies:** Phase 0.

**Priority:** P1.

**Status:** Not Verified.

---

## 9. Phase 2 — Authentication and Authorization

**Objective:** Ensure that users can access only the resources and operations permitted to them.

### Tasks

- Review registration and login flows.
- Review authentication session handling.
- Review sign-out behavior.
- Review account recovery and verification flows.
- Define Admin, Paid Student, and User permissions.
- Protect authenticated routes.
- Validate authorization on backend operations.
- Review database grants and RLS policies where supported.
- Prevent users from assigning themselves privileged roles.
- Test unauthorized access attempts.
- Document account suspension and recovery behavior if supported.

### Milestone M2 — Authentication and Permissions Verified

Completion requires:

- Authentication behavior meets the approved requirements.
- Protected operations reject unauthorized requests.
- Role assignments are controlled by a trusted workflow.
- Relevant negative authorization tests pass.
- Known authentication and access-control issues are addressed or formally accepted.

**Dependencies:** Phase 1.

**Priority:** P1.

**Status:** Not Verified.

---

## 10. Phase 3 — User Profile and Account Management

**Objective:** Provide users with appropriate profile and account controls.

### Tasks

- Implement or verify profile viewing.
- Implement or verify permitted profile editing.
- Validate profile fields on the server.
- Integrate profile image uploads if supported.
- Review email verification and account recovery integration.
- Review password-change behavior.
- Implement approved privacy controls.
- Prevent users from changing protected role or ownership fields.
- Define account deletion and retention behavior.
- Test profile access permissions.

### Milestone M3 — Profile Module Verified

Completion requires:

- Approved profile operations work correctly.
- Users cannot edit unauthorized records.
- Sensitive account changes use the approved authentication flow.
- Privacy and validation tests pass.
- Documentation reflects the verified implementation.

**Dependencies:** Phases 1 and 2.

**Priority:** P1.

**Status:** Not Verified.

**Related document:** `16_User_Profile.md`.

---

## 11. Phase 4 — Student Dashboard Core

**Objective:** Deliver the essential Student Dashboard experience.

### Tasks

- Implement or verify the dashboard layout.
- Implement the overview and approved statistics.
- Implement quick actions.
- Display recent activity where supported.
- Implement My Posts.
- Implement Saved Posts.
- Implement Notifications.
- Implement the activity timeline and supported interactions.
- Connect Account Settings.
- Apply Paid Student and User access rules.
- Implement loading, empty, error, and success states.
- Test responsive layouts.
- Run relevant regression tests.

### Milestone M4 — Student Dashboard Core Verified

Completion requires:

- Required dashboard features meet their acceptance criteria.
- Role-specific access is enforced.
- Data displayed by the dashboard is retrieved through approved data-access paths.
- Supported actions behave correctly.
- Relevant functional, responsive, and authorization tests pass.

**Dependencies:** Phases 1–3.

**Priority:** P1.

**Status:** Not Verified.

**Related document:** `15_Student_Dashboard.md`.

---

## 12. Phase 5 - Work Plan Feed

**Objective:** Support learning-related posts, planning, productivity, and collaboration.

> **Demo status (2026-11-14):** posts, visibility badges/filters, optimistic likes, **comments** (add/delete, counter sync) and **save/bookmarks** are built in demo mode (`scripts/smoke-comments.mjs`, PASS). Not built: editing/deleting posts UI, nested replies, reactions beyond like, server-side RLS. Full audit: `23_Implementation_Status.md`.

### Tasks

- Define and verify post data structures.
- Implement authorized post creation.
- Implement public and private visibility rules.
- Implement post editing and deletion permissions.
- Implement the approved feed filtering behavior.
- Implement comments if included in the approved scope.
- Implement likes or reactions if included.
- Implement saved-post integration.
- Enforce visibility rules in data queries and API operations.
- Test cross-user access restrictions.
- Document moderation and administrative actions if supported.

### Milestone M5 — Work Plan Feed Verified

Completion requires:

- Post operations follow the approved permission model.
- Private posts remain inaccessible to unauthorized users.
- Editing and deletion are limited to authorized actors.
- Related interactions work correctly.
- Security and regression tests pass.

**Dependencies:** Phases 1 and 2. Some dashboard integrations depend on Phase 4.

**Priority:** P1.

**Status:** Not Verified.

---

## 13. Phase 6 — Courses and Learning Resources

**Objective:** Provide access to approved learning content.

### Tasks

- Review course data and enrollment structures.
- Implement or verify course listing.
- Implement enrollment status handling.
- Connect course details to authorized learning resources.
- Implement lesson or video navigation where required.
- Implement notes and supporting materials where required.
- Validate Paid Student access rules.
- Handle unavailable or removed content.
- Test resource access for each applicable role.
- Document relevant external service dependencies.

### Milestone M6 — Learning Resources Verified

Completion requires:

- Authorized students can access eligible resources.
- Ineligible users cannot bypass access restrictions.
- Course and enrollment information matches the trusted data source.
- Required error and empty states work.
- Relevant tests pass.

**Dependencies:** Phases 1 and 2. Dashboard integration depends on Phase 4.

**Priority:** P1.

**Status:** Not Verified.

---

## 14. Phase 7 — Admin CMS and Management Tools

**Objective:** Provide authorized administrative workflows.

### Tasks

- Review the existing Admin CMS.
- Define administrative permissions.
- Implement approved user-management actions.
- Implement approved course and content management.
- Implement supported moderation workflows.
- Validate sensitive administrative operations on the server.
- Record relevant administrative changes where required.
- Prevent non-admin access to protected operations.
- Test administrative workflows.
- Document administrative recovery procedures.

### Milestone M7 — Admin CMS Verified

Completion requires:

- Required administrative workflows work correctly.
- Sensitive operations require the appropriate permissions.
- Administrative actions are validated and auditable where required.
- Non-admin access attempts are rejected.
- Relevant tests pass.

**Dependencies:** Phases 1 and 2. Specific tools depend on the modules they manage.

**Priority:** P1.

**Status:** Not Verified.

---

## 15. Phase 8 — Notifications and Activity

**Objective:** Provide useful updates about relevant account and learning events.

### Tasks

- Define supported notification types.
- Implement notification storage or the approved delivery mechanism.
- Implement read and unread states.
- Implement approved notification actions.
- Integrate notifications with relevant modules.
- Define notification retention rules.
- Apply access-control checks.
- Prevent duplicate or misleading notifications where relevant.
- Test notification states and actions.
- Document delivery limitations.

### Milestone M8 — Notifications and Activity Verified

Completion requires:

- Notifications reflect actual supported events.
- Users see only notifications they are authorized to access.
- Read and unread operations work correctly.
- Activity summaries follow approved privacy rules.
- Relevant tests pass.

**Dependencies:** Authentication and the modules that generate events.

**Priority:** P2, except where notifications are required for a P1 security or core workflow.

**Status:** Not Verified.

---

## 16. Phase 9 — Testing and Quality Assurance

**Objective:** Verify that implemented functionality meets its approved requirements.

### Tasks

- Create a requirements-to-tests traceability matrix.
- Define unit and component tests where appropriate.
- Define integration tests.
- Test authentication and role permissions.
- Test database access policies.
- Test validation and error handling.
- Test responsive layouts.
- Review accessibility.
- Test relevant performance characteristics.
- Run regression tests.
- Record defects and retest fixes.
- Prepare a release-readiness report.

### Milestone M9 — Release Candidate Verified

Completion requires:

- Required acceptance tests pass.
- Critical and high-risk defects are addressed or handled through an explicitly approved exception.
- Security-related checks have been performed.
- Regression results are recorded.
- Known limitations are documented.
- Release approval requirements are satisfied.

**Dependencies:** Testing should occur throughout every implementation phase. Final release verification depends on the release scope being ready.

**Priority:** P1.

**Status:** Not Verified.

**Related document:** `18_Testing.md`.

---

## 17. Phase 10 — Deployment and Release

**Objective:** Release the application through a controlled and recoverable process.

### Tasks

- Confirm the target environment.
- Review environment variables and secret configuration.
- Verify database migration procedures.
- Confirm backup and recovery requirements.
- Review build and deployment settings.
- Confirm authentication and callback URLs.
- Run required pre-release checks.
- Approve the release.
- Deploy using the approved workflow.
- Run post-deployment smoke tests.
- Monitor for errors and unexpected behavior.
- Record the release and rollback decision.

### Milestone M10 — Release Verified

Completion requires:

- The approved version is deployed to the intended environment.
- Required post-deployment checks pass.
- Relevant configuration and migrations are accounted for.
- The release record is complete.
- A documented recovery or rollback path is available where applicable.

**Dependencies:** Phases 1 and 9, along with the deployment configuration and database changes relevant to the release.

**Priority:** P1.

**Status:** Not Verified.

**Related document:** `19_Deployment.md`.

---

## 18. Phase 11 — Monitoring and Maintenance

**Objective:** Keep the application reliable and maintainable after release.

### Tasks

- Review application errors and operational logs.
- Monitor relevant availability and performance indicators.
- Track user-reported issues.
- Review dependency updates.
- Address security advisories.
- Maintain database migration history.
- Review backup and recovery procedures.
- Update documentation when behavior changes.
- Track recurring bugs.
- Review the roadmap periodically.
- Record releases and fixes in the changelog.

### Milestone M11 — Maintenance Process Established

Completion requires:

- Responsibilities are assigned.
- Relevant operational signals are available.
- Issue-handling procedures are documented.
- Dependency and security updates have an established review process.
- Documentation and changelog updates are part of maintenance.

**Dependencies:** The relevant application components and deployment process.

**Priority:** P2, with urgent security or availability issues escalated to P0.

**Status:** Not Verified.

---

## 19. Phase 12 — Approved Future Enhancements

**Objective:** Introduce additional features after core functionality and release priorities are under control.

Potential enhancements include:

- Advanced dashboard search.
- Customizable dashboard widgets.
- Improved activity filtering.
- Additional notification preferences.
- Learning progress visualization.
- Additional accessibility options.
- Approved productivity tools.
- Additional reporting capabilities.
- Performance improvements.
- Approved AI-assisted learning features.

### Approval Requirements

Before implementation, each proposed enhancement must have:

1. A documented user need.
2. A defined scope.
3. An assigned priority.
4. Identified dependencies.
5. Security and privacy review where relevant.
6. Acceptance criteria.
7. A testing plan.
8. An estimated effort or implementation assessment.
9. An approval decision.

### Milestone M12 — Enhancement Approved and Delivered

A future enhancement may be marked Delivered only after the approved implementation and verification criteria have been met.

**Dependencies:** Vary by feature.

**Priority:** P2/P3 unless a risk assessment changes the priority.

**Status:** Proposed; not implemented or verified.

**Related document:** `20_Future_Features.md`.

---

## 20. Milestone Register

Use this register to track milestone progress.

| Milestone | Description                             | Target Date  | Owner        | Status   |
| --------- | --------------------------------------- | ------------ | ------------ | -------- |
| M0        | Project Baseline Confirmed              | Not assigned | Not assigned | Planned  |
| M1        | Foundation Ready                        | Not assigned | Not assigned | Planned  |
| M2        | Authentication and Permissions Verified | Not assigned | Not assigned | Planned  |
| M3        | Profile Module Verified                 | Not assigned | Not assigned | Planned  |
| M4        | Student Dashboard Core Verified         | Not assigned | Not assigned | Planned  |
| M5        | Work Plan Feed Verified                 | Not assigned | Not assigned | Planned  |
| M6        | Learning Resources Verified             | Not assigned | Not assigned | Planned  |
| M7        | Admin CMS Verified                      | Not assigned | Not assigned | Planned  |
| M8        | Notifications and Activity Verified     | Not assigned | Not assigned | Planned  |
| M9        | Release Candidate Verified              | Not assigned | Not assigned | Planned  |
| M10       | Release Verified                        | Not assigned | Not assigned | Planned  |
| M11       | Maintenance Process Established         | Not assigned | Not assigned | Planned  |
| M12       | Approved Enhancement Delivered          | Not assigned | Not assigned | Proposed |

Dates and owners must be assigned after the scope, available resources, and dependencies are reviewed.

Do not invent delivery dates or claim that a milestone is complete without evidence.

---

## 21. Implementation Status Definitions

Every roadmap task must use a consistent status.

| Status      | Meaning                                                       |
| ----------- | ------------------------------------------------------------- |
| Backlog     | Recorded but not yet scheduled                                |
| Planned     | Approved for a future implementation period                   |
| Ready       | Requirements and dependencies are sufficiently clear to begin |
| In Progress | Work has started                                              |
| Blocked     | Progress depends on an unresolved issue                       |
| Implemented | The change is reported as implemented                         |
| In Review   | The implementation is being reviewed                          |
| Testing     | Relevant verification is in progress                          |
| Verified    | Required acceptance criteria passed with recorded evidence    |
| Released    | The approved version has been deployed                        |
| Deferred    | Deliberately postponed                                        |
| Cancelled   | No longer included in the approved scope                      |

### Status Transition Rules

- Backlog → Planned → Ready → In Progress.
- In Progress → In Review → Testing → Verified.
- Verified → Released, when deployment is required.
- Any active status may transition to Blocked when a dependency prevents progress.
- A failed test returns the task to an appropriate active status.
- Deferred and Cancelled tasks require a recorded reason.

Some documentation-only tasks may not require every implementation status.

---

## 22. Roadmap Task Template

Use the following template for every significant task.

**Task ID:** `TASK-XXX`\
**Title:** Short task name\
**Related Requirement:** Requirement ID\
**Phase:** Phase number\
**Priority:** P0 / P1 / P2 / P3\
**Status:** Backlog / Planned / Ready / In Progress / Blocked / Implemented / Verified / Released / Deferred / Cancelled\
**Owner:** To be assigned\
**Dependencies:** Task IDs or module references\
**Scope:** What will change\
**Out of Scope:** What must remain unchanged\
**Acceptance Criteria:** Measurable expected results\
**Implementation Reference:** Actual file, component, API, migration, or commit\
**Test Reference:** Actual test case or test report\
**Blocker:** None / Description\
**Target Date:** To be assigned\
**Completion Evidence:** To be linked when available

### Task Management Rule

A task cannot be considered Verified unless its acceptance criteria and evidence have been reviewed.

---

## 23. Dependency Management

Dependencies must be tracked before implementation begins.

### Common Dependency Relationships

| Feature               | Potential Dependency                                     |
| --------------------- | -------------------------------------------------------- |
| Student Dashboard     | Authentication, profile data, and authorized data access |
| Paid Student Features | Trusted enrollment or subscription status                |
| Saved Posts           | Post data and user-specific saved-item records           |
| Notifications         | Supported event sources and notification storage         |
| Admin CMS             | Admin authentication and permission checks               |
| Learning Resources    | Course data and enrollment rules                         |
| User Profile          | Authentication and profile data                          |
| Database Changes      | Migration and deployment procedures                      |
| Production Release    | Configuration, verification, and rollback planning       |

These relationships are planning assumptions. Confirm them against the actual architecture.

### Dependency Rules

1. Identify blockers before assigning a task Ready status.
2. Record the owner of an unresolved dependency.
3. Avoid implementing a dependent feature against an unapproved data model.
4. Re-test dependent features after shared module changes.
5. Review the impact of schema and permission changes before release.

---

## 24. Risk Management

Track risks that could affect delivery, reliability, privacy, or security.

| Risk ID | Risk                                | Potential Impact                       | Recommended Mitigation                              |
| ------- | ----------------------------------- | -------------------------------------- | --------------------------------------------------- |
| R-001   | Unclear requirements                | Rework and inconsistent behavior       | Define scope and acceptance criteria                |
| R-002   | Unverified existing code            | Duplicate work or broken functionality | Audit the repository first                          |
| R-003   | Incorrect role enforcement          | Unauthorized access                    | Test backend and database permissions               |
| R-004   | Untracked schema changes            | Deployment or data integrity problems  | Use versioned migrations                            |
| R-005   | Missing regression tests            | Existing features may break            | Run targeted regression checks                      |
| R-006   | Exposed secrets                     | Security compromise                    | Use environment configuration and secret management |
| R-007   | Uncontrolled feature growth         | Delayed core release                   | Prioritize approved scope                           |
| R-008   | Missing rollback plan               | Difficult incident recovery            | Document recovery steps                             |
| R-009   | Outdated documentation              | Incorrect implementation decisions     | Update docs alongside approved changes              |
| R-010   | Unverified third-party dependencies | Reliability or security risks          | Review dependencies and relevant advisories         |

The project team should assign likelihood, impact, owner, and mitigation status to significant risks.

---

## 25. AI-Assisted Development Workflow

When using Lovable or another AI development tool, follow a controlled feature workflow.

### Before the Prompt

- Identify one feature.
- Read the relevant documentation.
- Identify the existing implementation.
- List dependencies and protected functionality.
- Define acceptance criteria.
- Specify the required tests.

### During Implementation

- Avoid unrelated redesigns.
- Avoid replacing existing database structures without review.
- Do not expose secrets.
- Keep role and privacy requirements explicit.
- Ask the tool to identify files and behavior it changes.
- Review migrations and permission changes before applying them.

### After Implementation

- Inspect the changed files.
- Review the UI and relevant application behavior.
- Test successful and denied operations.
- Run relevant regression checks.
- Review errors and build output.
- Update the task status based on evidence.
- Record the result in the changelog when appropriate.

**One Prompt = One Feature** is a workflow guideline, not a guarantee that the AI tool will modify only one feature. Always inspect the actual changes.

---

## 26. Git and Change Management

Use version control to track implementation progress.

### Recommended Practices

- Keep the main branch in a deployable state where practical.
- Use a separate branch for significant feature work.
- Review diffs before merging.
- Avoid committing secrets or local environment files.
- Record database migrations alongside the relevant code changes.
- Use descriptive commit messages.
- Run the agreed checks before merging.
- Link significant changes to their roadmap task or issue.

### Example Commit Messages

- `docs: add project roadmap`
- `feat: implement profile editing`
- `fix: enforce profile ownership checks`
- `test: add dashboard permission tests`
- `chore: update deployment configuration`

These are examples, not actual commits.

---

## 27. Progress Tracking and Reporting

Progress must reflect verified work rather than estimates presented as facts.

### Recommended Weekly Review

1. Review completed tasks and supporting evidence.
2. Review work in progress.
3. Identify blocked tasks.
4. Reassess upcoming dependencies.
5. Review open bugs and security risks.
6. Update milestone forecasts.
7. Record scope changes.
8. Update the roadmap and changelog.

### Progress Metrics

Useful metrics may include:

- Approved tasks completed.
- Tasks blocked.
- Acceptance criteria passed.
- Open critical and high-priority defects.
- Test results for the release scope.
- Milestones verified.
- Changes released.
- Outstanding dependencies.

A progress percentage should be calculated from a clearly defined task set. Do not estimate overall completion without knowing the scope and actual task status.

---

## 28. Roadmap Change Control

The roadmap must be updated when requirements or implementation priorities change.

### Change Workflow

1. Record the proposed change.
2. Explain its purpose.
3. Identify affected requirements and tasks.
4. Assess dependencies, security, and regression risk.
5. Review schedule and resource impact.
6. Obtain approval where required.
7. Update the roadmap.
8. Update related documentation.
9. Implement and verify the approved change.
10. Record significant changes in `21_Changelog.md`.

Do not silently remove an approved requirement or mark a deferred task as complete.

---

## 29. Definition of Done

A task is complete only when the criteria relevant to that task are satisfied.

### Documentation Task

- Required content is written.
- Relevant links and references are checked.
- Status is accurate.
- Review requirements are satisfied.

### Implementation Task

- Approved requirements are implemented.
- Existing functionality has been reviewed for regressions.
- Input validation and authorization are handled.
- Relevant tests have been executed.
- Known limitations are recorded.
- Implementation references are available.

### Verified Task

- Acceptance criteria have been reviewed.
- Required tests pass.
- Relevant negative authorization tests pass.
- Evidence is recorded.
- Remaining issues are addressed or explicitly accepted.

### Released Task

- Release approval is recorded where required.
- Deployment completes successfully.
- Post-deployment checks pass.
- Release notes are updated.
- Recovery procedures are available where applicable.

---

## 30. Related Documents

| Document                  | Purpose                                          |
| ------------------------- | ------------------------------------------------ |
| `15_Student_Dashboard.md` | Student Dashboard requirements                   |
| `16_User_Profile.md`      | Profile and account management requirements      |
| `18_Testing.md`           | Test strategy and verification procedures        |
| `19_Deployment.md`        | Environment, deployment, and rollback procedures |
| `20_Future_Features.md`   | Proposed future enhancements                     |
| `21_Changelog.md`         | Project and release history                      |

Verify the actual files and their contents before relying on these references.

---

## 31. Technical References

1. **OWASP Developer Guide — Secure Development and Integration**\
   [https://devguide.owasp.org/en/02-foundations/02-secure-development/](https://devguide.owasp.org/en/02-foundations/02-secure-development/)\
   Provides guidance on integrating security into requirements, design, implementation, and verification.
2. **OWASP Developer Guide — Verification**\
   [https://devguide.owasp.org/en/06-verification/](https://devguide.owasp.org/en/06-verification/)\
   Covers requirements-driven testing, security verification, and defect assessment.
3. **Supabase — Deployment and Branching**\
   [https://supabase.com/docs/guides/deployment](https://supabase.com/docs/guides/deployment)\
   Explains deployment workflows and the use of development, staging or preview, and production environments.
4. **Supabase — Deployment Maturity Model**\
   [https://supabase.com/docs/guides/deployment/maturity-model](https://supabase.com/docs/guides/deployment/maturity-model)\
   Discusses version control and database migration practices as a project matures.

These sources provide general engineering guidance. They do not verify BTLDiT's actual architecture, deployment setup, or implementation status.

---

## 32. Final Roadmap Status

| Item                         | Current Status |
| ---------------------------- | -------------- |
| Proposed Project Phases      | Documented     |
| Milestone Register           | Documented     |
| Priority Definitions         | Documented     |
| Dependency Management        | Documented     |
| Risk Management              | Documented     |
| Implementation Tracking      | Documented     |
| AI-Assisted Workflow         | Documented     |
| Git and Change Management    | Documented     |
| Actual Repository Audit      | Not Verified   |
| Task Owners and Target Dates | Not Assigned   |
| Milestone Completion         | Not Verified   |
| Actual Deployment Status     | Not Verified   |

---

## Conclusion

`17_Roadmap.md` establishes a structured plan for developing and maintaining the BTLDiT platform.

The roadmap connects project phases with milestones, priorities, dependencies, risks, implementation tracking, testing, deployment, and future enhancements.

The next practical step is to audit the existing repository, identify which features already exist, assign owners and priorities, and update each task using actual implementation and test evidence.

**Documentation Status:** Draft Complete\
**Review Status:** Pending\
**Implementation Status:** Not Verified\
**Milestone Status:** Not Verified\
**Release Status:** Not Verified

## `17_Roadmap.md` — বর্তমান অবস্থা

- Roadmap phases ও milestones: ডকুমেন্ট করা হয়েছে।
- Dependencies, priorities ও risk tracking: ডকুমেন্ট করা হয়েছে।
- Implementation tracking: টেমপ্লেট প্রস্তুত।
- বাস্তব প্রজেক্টের কাজ কতটুকু হয়েছে: এখনো যাচাই করা হয়নি।

পরবর্তী ফাইল: `18_Testing.md` — Test Strategy, Test Cases, Security Testing, Regression Testing ও Acceptance Criteria।