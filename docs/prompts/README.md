# Prompt Pack — Plan and Rules

> **Document type:** Prompt library plan
> **Status:** 🟡 Structure defined; full copy-paste prompts are not written yet
> **Project:** Best Time Learn

---

## 1. Purpose

This folder turns the project specifications into **copy-paste implementation prompts** for an AI builder or developer.

The original plan split the build into six parts. Each part has its own file with scope, dependencies, acceptance checks and status.

> **Important:** the files currently contain scope checklists, not finished prompts. Do not send a Part file to an AI as a coding prompt until its status is ✅.

---

## 2. Prompt naming convention

| Prompt | Feature | Related doc |
| --- | --- | --- |
| Prompt 01 | Project foundation | `docs/00`, `docs/01`, `docs/02` |
| Prompt 02 | Authentication | `docs/03` |
| Prompt 03 | Database | `docs/04` |
| Prompt 04 | Roles and permissions | `docs/05` |
| Prompt 05 | Facebook feed | `docs/06` |
| Prompt 06 | Rich text editor | `docs/08` |
| Prompt 07 | Visibility logic | `docs/09` |
| Prompt 08 | Comments | `docs/10` |
| Prompt 09 | Likes | `docs/11` |
| Prompt 10 | Notifications | `docs/12` |
| Prompt 11 | Search | `docs/13` |
| Prompt 12 | Admin CMS | `docs/14` |
| Prompt 13 | Student dashboard | `docs/15` |
| Prompt 14 | User profile | `docs/16` |
| Prompt 15 | Testing and deployment | `docs/18`, `docs/19` |

---

## 3. Part files

| Part | Scope | Status |
| --- | --- | --- |
| [Part-01](Part-01.md) | Foundation, auth, database, roles, feed, visibility, editor, upload, UI | 🟡 Scope defined |
| [Part-02](Part-02.md) | Comments, likes, reactions, save, share, report, notifications | 🟡 Scope defined |
| [Part-03](Part-03.md) | Admin panel, CMS, moderation, analytics, logs | 🟢 Demo implemented (2026-11-15); production pending migration |
| [Part-04](Part-04.md) | Search, filters, tags, categories, bookmarks | 🟡 Scope defined |
| [Part-05](Part-05.md) | SEO, performance, security, responsive, production | 🟡 Scope defined |
| [Part-06](Part-06.md) | Future features and AI expansion | 🟡 Scope defined |

---

## 4. Required prompt preamble

Every prompt must start with:

```text
Project Context

You are continuing an existing project.

Read the existing architecture first.

Do NOT restart the project.

Do NOT redesign existing completed modules.

Do NOT remove any feature.

Only implement the requested feature.

Keep compatibility with all previous prompts.
```

---

## 5. Permanent development rules

```text
One Prompt = One Feature

Never start a new feature until the previous feature is fully completed.

Every new prompt must be compatible with all previous prompts.

Never overwrite completed features unless integration absolutely requires it.

If any existing functionality must change, preserve backward compatibility.

Do not redesign completed UI components unless explicitly instructed.

Always keep the project modular.

Follow the project architecture.

Respect role permissions.

Maintain database consistency.

Maintain responsive design.

Generate production-ready structure.

Avoid duplicate code.

Use reusable components.

Think before generating.

Always preserve previous work.
```

---

## 6. Prompt template

When a Part is ready, it should contain:

```text
# Prompt NN — <Feature>

## Project Context
<standard preamble>

## Objective
<one feature, one outcome>

## Read First
<links to specs>

## Scope
<exact requirements>

## Out of Scope
<what must not change>

## Data / Schema
<tables, fields, RLS>

## UI / UX
<components, states, responsive rules>

## Security
<roles, ownership, visibility, validation>

## Acceptance Criteria
- [ ] ...

## Test Plan
- [ ] ...

## Evidence Required
<build, tests, screenshots, smoke result>
```

---

## 7. Rules for using this pack

1. One Part = one feature cluster, not the whole project.
2. Read the linked specs before writing the prompt.
3. Never ask an AI to build everything at once.
4. Test the result before starting the next prompt.
5. Update `docs/Done/23_Implementation_Status.md` only with evidence.
6. Record real changes in `docs/Done/21_Changelog.md`.

---

# End of Document
