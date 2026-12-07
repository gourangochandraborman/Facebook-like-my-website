# Part 04 — Search, Filters and Discovery

> **Status:** 🟡 Scope defined — prompt not written yet
> **Prompt name:** Prompt 11
> **Depends on:** Part 01

---

## 1. Scope

- ✅ Search
- ✅ Filters
- ✅ Tags
- ✅ Categories
- ✅ Bookmarks

---

## 2. Read first

- [`../13_Search.md`](../Done/13_Search.md)
- [`../09_Visibility.md`](../Done/09_Visibility.md)
- [`../06_Facebook_Feed.md`](../Done/06_Facebook_Feed.md)
- [`../10_Comments.md`](../Done/10_Comments.md)
- [`../12_Notifications.md`](../Done/12_Notifications.md)
- [`../16_User_Profile.md`](../Done/16_User_Profile.md)

---

## 3. Deliverables

1. Global search across posts, users, comments and notifications.
2. PostgreSQL full-text search with indexes and ranking.
3. Visibility and role filtering on every query.
4. Filters by type, date, category, tag and author.
5. Sort by relevance, newest, popularity and engagement.
6. Search suggestions with debounce.
7. Private search history.
8. Saved posts section.
9. Empty, loading and error states.
10. Admin search with audit logging.

---

## 4. Out of scope

- AI/semantic search.
- Voice or image search.
- Cross-platform search.

---

## 5. Acceptance criteria

- [ ] Unauthorized content never appears in results.
- [ ] Search is paginated with result counts.
- [ ] Debounced suggestions reduce queries.
- [ ] Tags and categories filter correctly.
- [ ] Saved posts persist and respect visibility.
- [ ] Deleted/hidden content is excluded.
- [ ] Admin searches are audit-logged.

---

# End of Document
