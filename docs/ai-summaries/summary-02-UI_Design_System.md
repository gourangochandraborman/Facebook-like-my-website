# Summary: 02_UI_Design_System.md

> **Source:** `docs/Done/02_UI_Design_System.md` (v1.0.2, 2026-11-14)
> **Type:** Fast context for AI/developers — always read the full doc before implementing.
> **Code source of truth:** `src/styles/globals.css` (`@theme` tokens) · `src/components/ui/*` · `src/components/layout/AppShell.tsx`

## Overview
পুরো প্রজেক্টের জন্য Standard UI/UX Rulebook — প্রতিটি Page/Component এই Design System অনুসরণ করবে। Facebook-inspired dark-first design; tokens live in code (`@theme`), এই document সেগুলোর reflection।

## Precedence
`RuleOfThisWev.md` > `Done/00_Master_Project_Specification.md` > `Done/01_Project.md` > এই file।

## Design Philosophy
Facebook Inspired · Modern · Minimal · Professional · Productive · Clean · Responsive · Accessible। পরিচিত UI, কিন্তু purpose = Planning/Learning/Community।

## Theme
- **Primary**: Dark Theme (`color-scheme: dark`, Facebook canvas `#18191a`) ✅
- **Future**: Light Theme ⏳

## Tokens (actual, `@theme`)
- Surfaces: `canvas #18191a`, `surface #242526`, `surface-raised #2b2d2f`, `surface-hover #3a3b3c`, `line #3e4042`
- Text: `ink #e4e6eb`, `ink-muted #b0b3b8`, `ink-subtle #8a8d91`
- Brand: `brand #1877f2`, `brand-hover #166fe5`, `brand-soft #263951`
- Status: `success #31a24c`, `warning #f7b928`, `danger #f02849`, `info #2dd4bf` (+ soft variants)
- Shape: `--radius-card 1rem`, `--radius-control .625rem`; shadows `--shadow-card` / `--shadow-pop`; motion `fade-in 180ms` / `slide-up 220ms`; focus-visible brand 2px ring; `::selection` brand-tinted; styled scrollbars

## Typography
Inter (primary, implemented) + **Noto Sans Bengali** + sans-serif fallback। **Poppins ব্যবহার হয় না** (v1.0 draft-এর spec, superseded)। Headings H1–H6, Paragraph/Body, Small Text/Caption।

## Layout
Desktop: Sidebar (nav) + Content + Right Rail (xl+, implemented)। Mobile: drawer + top bar + fixed bottom nav (AppShell, implemented since v2.3)

## Components
- **Buttons** (`ui/button.tsx`): variants `primary`, `secondary`, `ghost`, `outline`, `danger`, `success`; sizes `sm|md|lg|icon`; `rounded-control`, disabled opacity-50, active translate-y-px
- **Badges** (`ui/badge.tsx`): 7 tones (`neutral|brand|success|warning|danger|info|outline`), `rounded-full`, `text-[11px] semibold` — role/visibility badges, tags
- **Cards**: `--radius-card`, `--shadow-card`, `--color-line` border, surface bg, hover elevation
- **Forms** (`ui/input|select|switch`): validation, helper/error/success states, masked sensitive fields
- **Kit** (10 components): avatar, badge, button, card, input, modal, select, switch, **skeleton**, **state (`EmptyState`/`ErrorState`)**
- **Feed**: Facebook-style dark card (Avatar, Role Badge, Visibility Badge, Timestamp, Tags, Like, Comment/Save built demo, 2026-11-14)

## States
- **Loading**: `ui/skeleton.tsx` + RequireAuth brand boot splash (was bare Loader2) · **Empty**: shared `EmptyState` (Feed/Saved/Notifications — unified) · **Error**: shared `ErrorState` (404 page rewritten)

## Responsive
Mobile First (Tailwind v4 breakpoints); sidebar→drawer on small screens; ≥40px touch targets; no horizontal scroll.

## Accessibility
Keyboard navigation; **visible focus ring** (2px brand, offset 2px) ✅; 4.5:1 contrast; screen-reader friendly; **reduced-motion ✅ now** (`globals.css` `@media (prefers-reduced-motion: reduce)`, 2026-11-14).

## UI Rules (Must Follow)
সব Page একই design language; random design নেই; Buttons/Cards একই kit ও tokens; consistent spacing (4/8px); Responsive বাধ্যতামূলক; Accessibility বজায়; token বদলালে এই document update।

## Must Follow For Coding
- `@theme` tokens + `src/components/ui/*` kit reuse করতে হবে — hardcode hex/radius করা যাবে না
- Tailwind CSS v4; Lucide icons; subtle animations; Dark-first
- Bare shadcn-style copy-paste না করে এই kit-এ consistent থাকা
