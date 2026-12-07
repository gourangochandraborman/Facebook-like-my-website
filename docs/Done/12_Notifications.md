# 📘 12_Notifications.md

# Complete Notification System Specification

Version: 0.1

Status: Implementation (demo) + Specification

Module

Social Features

Project

Best Time Learn — Facebook-Style Work Plan Feed System

---

# Purpose

This Document defines the Notification System architecture for the Facebook-style
feed: types, triggers, recipients, preferences, UI, Database, Realtime and
future integration. It describes what is actually built in the demo, in
excruciatingly honest detail — nothing more.

---

# Module Scope

This module covers —

✔ Bell + unread badge (caps at 99+)
✔ Notification Center page (grouped by day, filters, search)
✔ Soft-delete + restore flow
✔ Per-category preferences (system/critical non-muteable)
✔ Cross-tab refresh via storage events
✔ Toast alert on new notification (cross-tab only)
✔ Demo audit trail (notification_deleted)
✔ Notifications produced by Live flows (announcement / reaction / comment / reply / moderation)
✔ Seed coverage (all five types represented)
✔ Live visibility — owner-only read semantics

---

# Document Goal

End readers will understand — without further explanation — how notifications
are produced, stored, filtered, delivered, and deleted in the demo build, and
what is STILL NOT BUILT in the live rollout.

---

# Current demo-build reality (honest)

- **localStorage only** (`btl.notifications`); no live DB, no realtime broadcast.
- **No server notifications** (no `/api/notifications`, no push
  via Supabase Realtime — mirroring the rest of the demo's forced compromise).
- **`/notifications` page** — full filter + search + soft-delete + restore +
  per-category preferences; unread arithmetic matches the real store.
- **Bell icon in Topbar** shows unread count (cap 99+), driven by
  `unreadNotificationCountFor`.
- **Sidebar badge** on `/notifications` NavLink mirrors the same value.
- **Notification producers wired:** admin announcements · comment posted ·
  comment reply · reaction added · comment moderated. Seeds cover each type.
- **No pending-approval badge on the bell** — the bell badge now shows exactly the live unread notification count for this recipient (cap 99+). The admin's pending-approvals count was previously misused on the same glyph; that binding has been removed (it lives on the admin panel's own surfaces).
- **Migration SQL available but NOT applied** — design only (see Part 2).
- **Live deployment = v1.1 and pending.** Nothing here is live-DB verified.

## v0.1.0 pass (2026-11-18)

Broadcaster summary:

- `src/pages/Notifications.tsx` — full notification center rewritten:
  grouped headers (আজ · গতকাল · এই সপ্তাহে · পুরোনো), filter pills
  (All / Unread / Social / System / Deleted), in-page search, preferences modal
  with critical system non-muteable, soft-delete (Trash button) + restore
  (RotateCcw button on the "Deleted" tab), 99+ cap visibility.
- `src/lib/demo-store.ts` — `visibleNotifications(userId, items)` owner-scoped
  visibility filter; `unreadNotificationCountFor(userId)` count; `markAllNotificationsRead()`;
  `deleteNotification()` (soft, critical cannot be deleted — returns error);
  `restoreNotification()`; `notificationPreferencesStore.get/set` per user
  (`btl.notification-prefs-<userId>`); `notificationPreferencesStore.list`
  forces `system: true` regardless of stored state.
- `src/types/index.ts` — `NOTIFICATION_KIND_LABEL`, `NOTIFICATION_PRIORITY_LABEL`,
  `NotificationKind`, `NotificationPriority`, extended `Notification` with
  `type?: NotificationKind`, `priority?: NotificationPriority`, `deletedAt?: string`.
- `src/components/layout/AppShell.tsx` — Bell button with real unread count
  (`unreadNotificationCountFor` — badge shows integer or "99+"); toast
  notification on cross-tab storage event; sidebar badge mirrors.
- **Producers typed/gated:** admin announcements → type=`announcement`
  priority=`normal`; comment reaction → `reaction`/`low`; comment posted →
  `comment`/`normal` (post owner); comment reply → `reply`/`normal`; comment
  hidden → `moderation`/`high`; registration/deletion events → inferred
  `system`/`high` or `moderation`/`high` or `system`/`critical` by tone.
- **Producers are gated by per-user preferences** (`notificationPreferencesStore.list(userId)[kind]` consulted before each notification is written); `system` kind bypasses the gate entirely (non-muteable).
- **Toast** on storage event (cross-tab test); `data-testid="notification-toast"`.

**Cross-tab test constructs**: fresh browser profile per run — seed data
produces: student sees 2 notifications (ntf-3 critical read · ntf-4 unread reply);
admin sees 1 (ntf-1 unread high).

**Smoke**: `scripts/smoke-notifications.mjs` — 18/18 ✔

---

# Part 1 — Product

01 Document Information

02 Purpose

03 Notification Philosophy

04 Goals

05 Architecture

06 Flow

07 UI

08 Notification Types

## 03 Notification Philosophy

Notification is not spam — it is a promise: **the right person gets the
right event at the right time.** Every notification should be verifiable,
actionable and respectful of the recipient's attention. A notification the
recipient didn't ask for, in a priority they can't change, or about a resource
they can't see, is a bug, not a feature.

## 04 Notification Goals

Deliver relevant events

Safe + visible-aware delivery

Structured, not stringly

Preferences respected

Lightweight

Fast (<10ms read)

Accessible

Realtime-ready

## 05 Notification Architecture

```
Event Source (post · comment · reaction · moderation · announcement)
        │
        ▼
Visibility + Permission Gate  (canSeePost, admin checks, rate limits)
        │
        ▼
Producer  →  {title, body, type, priority, tone, targetId, actorId, userId?}
        │
        ▼
notificationStore (btl.notifications)
        │
        ▼
UI pattern: Bell → /notifications (grouped, filterable)
```

## 06 Notification Flow

```
Actor acts

↓

Visibility + permission check (canSeePost · role · ownership)

↓

Dematerialize payload (title · body · priority · type)

↓

notificationStore.save()

↓

Recipient Bell increment + (optional) cross-tab Toast
```

## 07 Notification UI

Bell button (Topbar) with unread badge

Sidebar badge on Notifications NavLink

/notifications — grouped list, filters, search, restore

Toast (cross-tab storage event)

## 08 Notification Types

`announcement` (admin fan-out) · `comment` (new comment on post) ·
`reply` (reply to your comment) · `reaction` (someone reacted) ·
`moderation` (admin action on your content) · `system` (registration events ·
critical system messages)

Priority: `critical` (registration approval, system failure) · `high`
(admin notices) · `normal` (replies, comments) · `low` (reactions).

---

# Acceptance Criteria (honest)

✔ Bell shows unread count with 99+ cap

✔ Notification Center groups by day

✔ Notification Center search filters

✔ Notification Center filter pills (All · Unread · Social · System · Deleted)

✔ Soft-delete + restore works (Trash button)

✔ Critical items cannot be soft-deleted

✔ Critical (System) preference is locked on

✔ Each notification type has at least one seed row

✔ Every action gates through the permission layer (canSeePost, ownership, admin-only)

✔ Ownership enforced (visibleNotifications restricts to userId)

✔ Smoke tests pass (`scripts/smoke-notifications.mjs`)

✔ Smoke-accessible name for Bell button (`aria-label="নোটিফিকেশন" + count`)

✗ Realtime broadcasting (Supabase Realtime) — demo refresh-based only

✗ SQL migration applied — v1.1 pending

✗ Push notifications / email — not wired

✗ Online/offline queue — not wired

✗ Learning-category notifications — not wired (no course product in this demo)

✗ Admin bulk-moderation UI for notifications — not built

---

# Related Documents

03_Authentication.md — auth required

04_Database.md — schema, RLS, soft deletes, UUIDs

05_Roles.md — RBAC

06_Facebook_Feed.md — feed events

07_Post_Creation.md — posts

09_Visibility.md — visibility engine

10_Comments.md — comment events

11_Likes.md — reaction events

---

# End of Part 1
