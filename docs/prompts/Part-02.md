# Part 02 — Community and Notifications

> **Status:** 🟡 Scope defined — prompt not written yet
> **Prompt name:** Prompt 08–10
> **Depends on:** Part 01

---

## 1. Scope

- ✅ Comments and replies
- ✅ Likes and reactions
- ✅ Save post
- ✅ Share (future/placeholder)
- ✅ Report
- ✅ Notifications

---

## 2. Read first

- [`../10_Comments.md`](../Done/10_Comments.md)
- [`../11_Likes.md`](../Done/11_Likes.md)
- [`../12_Notifications.md`](../Done/12_Notifications.md)
- [`../09_Visibility.md`](../Done/09_Visibility.md)
- [`../06_Facebook_Feed.md`](../Done/06_Facebook_Feed.md)
- [`../RuleOfThisWev.md`](../RuleOfThisWev.md)

---

## 3. Deliverables

1. Comment system with main comments and replies.
2. Comment visibility inherits the parent post.
3. Edit/delete own comment; admin moderation.
4. Like/reaction picker with one reaction per user per post.
5. Save/unsave post with idempotent bookmarks.
6. Report flow with admin queue.
7. In-app notifications with read/unread state.
8. Notification triggers for comment, reply and reaction.
9. Realtime updates with visibility filtering.
10. Activity logs for social actions.

---

## 4. Out of scope

- Direct messaging.
- Groups.
- AI moderation.
- Paid reactions.

---

## 5. Acceptance criteria

- [ ] Unauthorized users cannot see comments on private posts.
- [ ] One active reaction per user per post is enforced.
- [ ] Self-actions do not create notifications.
- [ ] Save/unsave is idempotent.
- [ ] Reporting works and is admin-visible.
- [ ] Realtime events never leak private content.
- [ ] Notification counters update reliably.
- [ ] Destructive actions require confirmation.

---

# End of Document
