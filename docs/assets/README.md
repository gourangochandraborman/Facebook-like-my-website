# Assets — Screenshots and Media Index

> **Document type:** Asset index
> **Last updated:** 2026-11-13

---

## 1. Purpose

This file records where project assets live and how they should be handled.

**Do not store real KYC documents (NID, passport, identity video) in this repository.** Those belong in private, access-controlled storage.

---

## 2. Current asset locations

| Path | Content | Use |
| --- | --- | --- |
| `1/` | 11 PNG screenshots (`Screenshot_1.png` … `Screenshot_11.png`) | UI/reference screenshots |
| `2/` | 10 PNG screenshots (`Screenshot_1.png` … `Screenshot_10.png`) | UI/reference screenshots |
| `public/favicon.svg` | App favicon | Served by the app |
| `dist/` | Production build output | Generated; do not edit |
| `_backup/` | Earlier/parallel builds | Reference only; not part of the app |
| `docs/ai-summaries/` | Markdown summaries | Documentation, not media |

> The two images shared on 2026-11-13 could not be read by the AI (clipboard image input unsupported). If they contain requirements, save them under `docs/assets/images/` and reference them here.

---

## 3. Asset rules

1. Use descriptive filenames: `feed-desktop.png`, not `Screenshot_12.png`.
2. Keep screenshots of the **current** UI only; archive old ones.
3. Never commit secrets, tokens, KYC documents or private user data.
4. Optimize images before adding them to `public/`.
5. Reference assets from docs with relative links.
6. Generated build output (`dist/`) is not a source asset.

---

## 4. Suggested structure (future)

```
docs/assets/
├── README.md
├── images/          # diagrams and screenshots
├── ui/              # design references
└── screenshots/     # current app screenshots
```

Create folders only when there is real content to put in them.

---

# End of Document
