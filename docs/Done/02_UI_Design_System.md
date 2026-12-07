# 📘 02_UI_Design_System.md

# Document Information

| Field | Value |
| --- | --- |
| **Document name** | `02_UI_Design_System.md` |
| **Document type** | Design system & UI/UX specification |
| **Project** | BTL Connect — Connect • Learn • Share • Grow (formerly Best Time Learn) — Facebook-Style Work Plan Feed System |
| **Version** | 1.0.2 |
| **Status** | Canonical — aligned with the current canon (2026-11-14) |
| **Last updated** | 2026-11-14 (v1.0.2: 2026-11-14 added UI gap-fill pass — skeletons, shared state components, a11y, Recent Activity widget) |
| **Owner** | Project owner |
| **Purpose** | পুরো BTL Connect Project-এর UI/UX Design-এর জন্য একটি Standard Rule তৈরি করা — প্রতিটি Page, Card, Button, Form, Dashboard, Feed, Editor ও Component এই Design System অনুসরণ করবে। |
| **Precedence** | `RuleOfThisWev.md` > `Done/00_Master_Project_Specification.md` > `Done/01_Project.md` > this file |
| **Related documents** | [`Done/00_Master_Project_Specification.md`](00_Master_Project_Specification.md), [`Done/01_Project.md`](01_Project.md), [`Done/000_ChatgptWithMePlanProjectOverview.md`](000_ChatgptWithMePlanProjectOverview.md), [`06_Facebook_Feed.md`](06_Facebook_Feed.md), [`08_Rich_Text_Editor.md`](08_Rich_Text_Editor.md) |
| **Code source of truth** | `src/styles/globals.css` (`@theme`), `src/components/ui/*`, `src/components/layout/AppShell.tsx` |
| **Historical record** | [`Done/002_UI_Design_System_Raw_Chat.md`](002_UI_Design_System_Raw_Chat.md) (v1.0 embedded draft this document was distilled from) |

---

# Purpose

এই document-এর উদ্দেশ্য হলো পুরো BTL Connect Project-এর UI/UX Design-এর জন্য একটি Standard Rule তৈরি করা।

পুরো Project-এর প্রতিটি Page, Card, Button, Form, Dashboard, Feed, Editor এবং Component এই Design System অনুসরণ করবে — কোনো Page আলাদা বা বিচ্ছিন্ন মনে হওয়া যাবে না।

---

# Design Philosophy

Facebook Inspired · Modern · Minimal · Professional · Productive · Clean · Responsive · Accessible

UI যেন Facebook-এর পরিচিত হয় — কিন্তু Purpose সম্পূর্ণ আলাদা (Planning, Learning, Community)।

---

# Theme

| Theme | Status |
| --- | --- |
| **Dark Theme** | ✅ Primary — `color-scheme: dark`; Facebook-derived canvas (`#18191a`) |
| **Light Theme** | ⏳ Future — planned, not implemented |

---

# Design Tokens (current implementation)

These are the **actual** tokens from `src/styles/globals.css` (`@theme`). Code changes to these tokens are the source of truth; this document must be updated when they change.

## Surfaces

| Token | Value | Usage |
| --- | --- | --- |
| `--color-canvas` | `#18191a` | App background |
| `--color-surface` | `#242526` | Cards, panels |
| `--color-surface-raised` | `#2b2d2f` | Raised surfaces, popovers |
| `--color-surface-hover` | `#3a3b3c` | Hover states |
| `--color-line` | `#3e4042` | Borders/dividers |

## Text

| Token | Value | Usage |
| --- | --- | --- |
| `--color-ink` | `#e4e6eb` | Primary text |
| `--color-ink-muted` | `#b0b3b8` | Secondary text |
| `--color-ink-subtle` | `#8a8d91` | Tertiary/meta text |

## Brand

| Token | Value | Usage |
| --- | --- | --- |
| `--color-brand` | `#1877f2` | Primary actions, active nav, focus ring |
| `--color-brand-hover` | `#166fe5` | Brand hover |
| `--color-brand-soft` | `#263951` | Brand tinted background (selected state) |

## Status

| Token | Value | Soft variant |
| --- | --- | --- |
| `--color-success` | `#31a24c` | `#1f3b26` |
| `--color-warning` | `#f7b928` | `#40331a` |
| `--color-danger` | `#f02849` | `#421c23` |
| `--color-info` | `#2dd4bf` | (used directly for `info`) |

## Shape, shadow & motion

| Token | Value | Usage |
| --- | --- | --- |
| `--radius-card` | `1rem` | Cards |
| `--radius-control` | `0.625rem` | Buttons, inputs |
| `--shadow-card` | `0 1px 2px rgb(0 0 0 / .4), 0 8px 24px -12px rgb(0 0 0 / .5)` | Cards |
| `--shadow-pop` | `0 12px 40px -8px rgb(0 0 0 / .7)` | Modals/popovers |
| `--animate-fade-in` | `fade-in 180ms ease-out` | Enter animations |
| `--animate-slide-up` | `slide-up 220ms cubic-bezier(.16,1,.3,1)` | Sheets/toasts |

Also in the implementation: custom scrollbars (thumb `--color-surface-hover`, 10px, rounded), `::selection` tinted with 45% brand, and visible `focus-visible` brand outline (`2px`, offset `2px`).

---

# Typography

| Role | Font |
| --- | --- |
| Primary sans | **Inter** (as implemented — Poppins was in the v1.0 draft and is **not** used) |
| Bangla support | **Noto Sans Bengali** (via `@import 'tailwindcss'` font stack) |
| Fallback | `ui-sans-serif, system-ui, sans-serif` |

## Heading scale

| Element | Usage |
| --- | --- |
| H1 | Page Title |
| H2 | Section |
| H3 | Card Title |
| H4 | Widget |
| H5 | Small Heading |
| H6 | Mini Heading |
| Paragraph | Body Text |
| Small Text | Caption |

---

# Icon System

| System | Status |
| --- | --- |
| **lucide-react** | ✅ Used throughout the app (nav icons, actions, brand marks) |
| Material Symbols | ⏳ Future |
| Emoji | ✅ Supported for role badges/tone tags (👑 🎓 👤) |

---

# Layout

Desktop (implementation: `AppShell`):

```
┌────────┬───────────────────────┬────────────────┐
│ Sidebar│  Content Area          │  Right Rail    │
│ (nav)  │  (page content)        │  (xl+ only)    │
└────────┴───────────────────────┴────────────────┘
```

Mobile:

- Responsive sidebar collapses into a **Drawer** (hamburger); top bar shows brand + actions.
- Bottom navigation — ⏳ future.

---

# Grid System

12-column responsive grid · Card-based layout · Equal spacing · Consistent gap tokens.

---

# Card Design

Rounded corners (`--radius-card` = 1rem) · Soft shadow (`--shadow-card`) · Subtle `--color-line` border · Padding (≥1rem) · Hover elevation · `--color-surface` background.

---

# Buttons (`src/components/ui/button.tsx`)

| Variant | Purpose |
| --- | --- |
| `primary` | Main action — `bg-brand`, white text, hover `--color-brand-hover` |
| `secondary` | `bg-surface-hover`, `text-ink` |
| `ghost` | Transparent, muted text, hover surface |
| `outline` | Border `--color-line`, transparent background |
| `danger` | `bg-danger` (destructive actions) |
| `success` | `bg-success` |

Sizes: `sm` (h-8, text-xs) · `md` (default, h-10) · `lg` (h-12) · `icon` (size-10).

Shared base: `rounded-control`, `font-semibold`, `transition-colors duration-150`, `disabled:opacity-50 disabled:pointer-events-none`, `active:translate-y-px`, visible `focus-visible` brand ring.

Other states: Loading · Disabled · Floating (future).

---

# Badges (`src/components/ui/badge.tsx`)

7 tones: `neutral` · `brand` · `success` · `warning` · `danger` · `info` · `outline`.

Style: `rounded-full`, `px-2.5 py-0.5`, `text-[11px] font-semibold tracking-wide`.

Used for: role badges (👑/🎓/👤), visibility badges (🌐/🔒), tags, status chips.

---

# Forms

Kit components: `input` · `select` · `switch` · (plus `card`, `avatar`, `modal`, `button`, `badge`).

States: Default · Focus (brand ring) · Validation (helper text / error message) · Success · Loading · Disabled.

Rules: labels visible or floating (future); inline validation messages; password strength meter on auth forms; sensitive fields masked (NID, phone).

---

# Feed Design

Facebook-style dark feed (see [`06_Facebook_Feed.md`](06_Facebook_Feed.md), implemented in demo mode):

Avatar · Role Badge · Visibility Badge · Timestamp · Title · Body (line breaks preserved) · Tags · Media (future) · Like (optimistic toggle) · Comment (✅ built — expandable section, demo) · Save (✅ built — `/saved` page) · Share (✅ built — `⋮` menu → public-only share modal, demo).

---

# Rich Text Editor

⏳ **Not built.** Planned with TipTap/ProseMirror ([`08_Rich_Text_Editor.md`](08_Rich_Text_Editor.md)). Will follow this document's typography and control radius tokens.

---

# Tables

Responsive · Sticky header (where supported) · Sorting · Filtering · Pagination — tables must degrade gracefully on small screens.

---

# Dashboard

Widget cards · Statistics (users: total / pending / verified / suspended; posts; likes) · Recent Activity · Quick Actions · (Charts — future).

---

# Animation

Fade · Slide · Scale · Hover · Skeleton loading · `fade-in` 180ms · `slide-up` 220ms — keep motion subtle; never block interaction.

---

# Responsive Rules

Mobile First · Tablet · Laptop · Desktop · Ultra Wide.

- Breakpoints follow Tailwind v4 defaults.
- Sidebar collapses to drawer on small screens.
- Tap targets ≥ 40px on touch.
- No horizontal scroll on primary pages.

---

# Accessibility

Keyboard Navigation · Visible focus ring (2px brand, offset 2px) · Screen-reader friendly semantics · 4.5:1 minimum contrast (Facebook palette satisfies this for primary text) · `prefers-reduced-motion` respected (future).

---

# Loading & Skeleton States

Skeleton Loader · Spinner · Progress Bar · Inline button spinner (future).

---

# Empty States

No Posts · No Notifications · No Results · No Comments · No Data — each empty state must include a short explanation and a next action where possible.

---

# Error States

404 (not found) · 403 (permission denied) · 500 (server error) · Network Error · Permission Denied — friendly copy, retry action, link home.

---

# Future UI

Light Theme · Custom Themes · RTL Support · Dark/Light Toggle · Compact Mode.

---

# UI Rules

1. সব Page একই Design Language অনুসরণ করবে — random design ব্যবহার করা যাবে না।
2. সব Button এবং Card একই kit components ও tokens ব্যবহার করবে।
3. Spacing consistent হবে (4/8px scale)।
4. Responsive বাধ্যতামূলক।
5. Accessibility বজায় রাখতে হবে (focus ring, contrast, keyboard)।
6. Dark theme first — light theme পরে।
7. Visual changes to tokens must be reflected in this document.

---

# Success Criteria

পুরো Website-এর UI যেন একটিই Design System অনুসরণ করে — কোনো page আলাদা মনে না হয়; token পরিবর্তন হলে পুরো app সামঞ্জস্যপূর্ণ থাকে।

---

# Current Implementation Snapshot (2026-11-14)

✅ `@theme` tokens in `globals.css` · ✅ UI kit (`avatar`, `badge`, `button`, `card`, `input`, `modal`, `select`, `switch`) · ✅ dark theme with Facebook palette · ✅ AppShell (sidebar + drawer, shell capped at 1280px) · ✅ Comments & Save/Bookmark (demo, 2026-11-14) · ✅ `ui/skeleton.tsx` + brand boot splash (RequireAuth) · ✅ shared `EmptyState`/`ErrorState` (Feed/Saved/Notifications/404) · ✅ Admin "সাম্প্রতিক অ্যাক্টিভিটি" widget · ✅ skip-to-content + `prefers-reduced-motion` · ✅ mobile bottom nav (`<lg`) · ⏳ light theme, rich-text editor.

---

# Related Documents

| Document | Role |
| --- | --- |
| [`RuleOfThisWev.md`](../RuleOfThisWev.md) | Owner's master rule (highest priority) — `docs/RuleOfThisWev.md` |
| [`Done/00_Master_Project_Specification.md`](00_Master_Project_Specification.md) | Constitution — UI Philosophy section |
| [`Done/01_Project.md`](01_Project.md) | Project identity — UI Design Philosophy |
| [`06_Facebook_Feed.md`](06_Facebook_Feed.md) | Feed implementation spec |
| [`08_Rich_Text_Editor.md`](08_Rich_Text_Editor.md) | Editor spec (⏳ not built) |
| [`Done/002_UI_Design_System_Raw_Chat.md`](002_UI_Design_System_Raw_Chat.md) | 📦 Historical planning transcript |

---

# End of Document
