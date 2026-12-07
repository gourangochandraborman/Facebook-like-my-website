# Part 05 — Production Readiness

> **Status:** 🟡 Scope defined — prompt not written yet
> **Prompt name:** Prompt 15
> **Depends on:** Parts 01–04

---

## 1. Scope

- ✅ SEO
- ✅ Performance
- ✅ Security
- ✅ Responsive design
- ✅ Production deployment

---

## 2. Read first

- [`../18_Testing.md`](../Done/18_Testing.md)
- [`../19_Deployment.md`](../Done/19_Deployment.md)
- [`../02_UI_Design_System.md`](../Done/02_UI_Design_System.md)
- [`../17_Roadmap.md`](../Done/17_Roadmap.md)
- [`../RuleOfThisWev.md`](../RuleOfThisWev.md)

---

## 3. Deliverables

1. Responsive QA on mobile, tablet and desktop.
2. Accessibility review: keyboard, focus, ARIA, contrast.
3. Performance: lazy loading, code splitting, image optimization.
4. SEO: metadata, titles, descriptions, canonical URLs.
5. Security review: RLS, authorization, upload validation, secrets.
6. Error boundaries and graceful failure states.
7. Production environment configuration and secrets.
8. Database migrations and RLS verification.
9. Smoke tests, regression tests and release checklist.
10. Deployment record and rollback plan.

---

## 4. Out of scope

- New product features.
- Third-party penetration testing.
- Marketing campaigns.

---

## 5. Acceptance criteria

- [ ] No critical/high security findings.
- [ ] RLS denied paths tested.
- [ ] No secrets in client bundles or logs.
- [ ] Core flows pass on mobile and desktop.
- [ ] Build and tests pass in CI (when CI exists).
- [ ] Post-deploy smoke tests pass.
- [ ] Rollback path is documented and verified.

---

# End of Document
