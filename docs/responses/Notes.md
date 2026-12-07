# Notes — Planning Decisions and Future Ideas

> **Document type:** Historical notes (📦)
> **Status:** Living archive of decisions from the original planning chat
> **Project:** Best Time Learn

---

## 1. Documentation strategy decisions

These decisions came from the original planning conversation and still guide how this repository is documented.

| # | Decision | Result |
| --- | --- | --- |
| 1 | Do not leave large plans in chat | Save every plan as Markdown under `docs/` |
| 2 | Keep the original responses | Preserve Response 01/02 separately; never delete them |
| 3 | Use a master index | [`../README.md`](../README.md) + [`../000_ChatgptWithMePlanProjectOverview.md`](../Done/000_ChatgptWithMePlanProjectOverview.md) |
| 4 | Organize by module | `docs/00`–`docs/23` |
| 5 | Keep AI-friendly summaries | `docs/ai-summaries/` |
| 6 | Use a professional README style | Clear headings, tables, badges, links, status sections |
| 7 | Maintain a dark documentation UI | Dark theme, cards, tables, feature boxes, code blocks |
| 8 | Build in phases | One prompt = one feature; finish before moving on |
| 9 | Use a prompt pack | `docs/prompts/` |
| 10 | Preserve history | Mark old records 📦 and link to current specs |

### Why Option 2 was chosen

The original chat offered three storage options:

- **Option 1:** GitHub-like folder with Responses/Prompt/Database/UI.
- **Option 2 (chosen):** a master README plus numbered documents.
- **Option 3:** a documentation website (Notion/Docusaurus style).

Option 2 was chosen because it is professional, simple to maintain, works on GitHub, and can later become Option 3 without rewriting content.

---

## 2. Response preservation rule

- **Response-01.md** = first idea (feed-focused).
- **Response-02.md** = second idea (platform-focused).
- **Final-Version.md** = combined architecture.
- **Notes.md** = future ideas and decisions.

Never delete an old response. If a plan changes, add a new document and link to the old one.

---

## 3. Prompt pack plan

The original plan split the build into parts:

| Part | Scope |
| --- | --- |
| Part 01 | Project architecture, authentication, database, roles, Facebook feed, public/private logic, rich text editor, image upload, UI layout |
| Part 02 | Comments, likes, reactions, save post, share, report, notifications |
| Part 03 | Admin panel, CMS, moderation, analytics, logs |
| Part 04 | Search, filters, tags, categories, bookmarks |
| Part 05 | SEO, performance, security, responsive, production ready |
| Part 06 | Future features |

Full prompt files live in [`../prompts/`](../prompts/). They are currently **plans**, not finished copy-paste prompts.

---

## 4. Prompt naming convention

| Prompt | Feature |
| --- | --- |
| Prompt 01 | Project foundation |
| Prompt 02 | Authentication |
| Prompt 03 | Database |
| Prompt 04 | Roles and permissions |
| Prompt 05 | Facebook feed |
| Prompt 06 | Rich text editor |
| Prompt 07 | Visibility logic |
| Prompt 08 | Comments |
| Prompt 09 | Likes |
| Prompt 10 | Notifications |

Rules:

- One prompt = one feature.
- A prompt must be compatible with all previous prompts.
- A prompt must not destroy previous work.
- Every prompt includes: **"Do not modify existing completed features unless required to integrate this feature."**

---

## 5. Standard prompt preamble

Every implementation prompt should start with:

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

## 6. Development rules (permanent)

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

## 7. Future ideas

- Dark documentation UI with cards, feature boxes and status badges.
- Premium README-style documentation for every major response.
- Expandable sections and visual roadmap.
- Copy-paste Lovable.dev prompt pack.
- AI assistant for learning support (grounded, permission-aware).
- Full LMS: courses, lessons, quizzes, assignments, certificates.
- Productivity tools: tasks, goals, calendar, reminders.
- Team workspaces and groups.
- Payments and subscriptions.
- Advanced analytics and reporting.

---

## 8. Open documentation tasks

- [ ] Add an AI summary for `23_Implementation_Status.md`.
- [ ] Decide whether to add a numbered `22_*.md` or keep `RuleOfThisWev.md` unnumbered.
- [ ] Replace prompt-part plans with finished copy-paste prompts.
- [ ] Add the two screenshots from 2026-11-13 if they contain requirements.
- [ ] Keep `21_Changelog.md` updated with verified facts only.

---

# End of Document
