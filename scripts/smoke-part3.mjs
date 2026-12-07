// Smoke test: Part 3 - Permissions & Visibility (demo build).
// Cross-role verification of the reaction surface:
//   §17 Visibility First — invisible posts (paid_students/admin_only/unlisted)
//       are absent from the feed AND the deep-link renders a notice, never a
//       reaction button (store gate remains the backstop)
//   §18 Role matrix — non-admin is redirected away from /admin/reactions
//   §19 Ownership — moderation never reassigns reactions (records deleted),
//       audited with a before-snapshot
//   §20 Admin Moderation — reaction statistics + "Remove Invalid Reactions"
//       with mandatory reason, `reaction_moderated` audit event
//   §21 Hidden Reactions — hidden/invisible posts expose no counters
//   §23 Reaction Privacy — page shows aggregate counts only
//
// Usage: dev server on :5173, then `node scripts/smoke-part3.mjs`
// Override target with BTL_SMOKE_BASE (default http://localhost:5173).
// The test snapshots btl.posts + btl.security-events before mutating and
// restores them in `finally`, so the demo seed survives the run.
// NOTE: storage keys are prefixed `btl.` by src/lib/storage.ts.
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? process.env.BASE_URL ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
const consoleErrors = []
page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
page.on('pageerror', (e) => consoleErrors.push(String(e)))

const results = []
const check = (name, ok) => {
  results.push([name, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${name}`)
}

const setReactInput = (sel, value) =>
  page.evaluate(
    (s, v) => {
      const el = document.querySelector(s)
      if (!el) return false
      const proto =
        el.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    sel,
    value,
  )

const clearSession = () => page.evaluate(() => window.localStorage.removeItem('btl.session'))

const login = async (email, password) => {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', email)
  await setReactInput('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  await pause(600)
}

const body = () => page.evaluate(() => document.body.innerText)
// Query echo appears in the empty-state copy, so visibility assertions must
// be scoped to actual post cards, never to raw page text.
const hasCardWith = (text) =>
  page.evaluate(
    (t) =>
      [...document.querySelectorAll('article')].some((a) =>
        (a.textContent ?? '').includes(t),
      ),
    text,
  )
const gotoFeedSearch = async (q) => {
  await page.goto(BASE + '/feed?q=' + encodeURIComponent(q), { waitUntil: 'networkidle2' })
  await page
    .waitForFunction(() => document.body.innerText.trim().length > 80, { timeout: 10000 })
    .catch(() => {})
  await pause(700)
}
const gotoAndSettle = async (path) => {
  await page.goto(BASE + path, { waitUntil: 'networkidle2' })
  await page
    .waitForFunction(() => document.body.innerText.trim().length > 80, { timeout: 10000 })
    .catch(() => {})
  await pause(700)
}
const formatCountLocal = (value) => {
  if (!Number.isFinite(value) || value < 0) return '0'
  if (value < 1000) return String(value)
  for (const [size, suffix] of [
    [1_000_000, 'M'],
    [1_000, 'K'],
  ]) {
    if (value >= size) {
      const out = value / size
      return `${out >= 100 ? Math.round(out) : Math.round(out * 10) / 10}${suffix}`
    }
  }
  return String(value)
}

// ── Snapshot (restored in finally, whatever happens) ───────────────────────
let snapshot = null
try {
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' }).catch(() => {})
  snapshot = await page.evaluate(() => ({
    posts: window.localStorage.getItem('btl.posts'),
    events: window.localStorage.getItem('btl.security-events'),
    reactions: window.localStorage.getItem('btl.reactions'),
    commentReactions: window.localStorage.getItem('btl.comment-reactions'),
    views: window.localStorage.getItem('btl.post-views'),
    comments: window.localStorage.getItem('btl.comments'),
    notifications: window.localStorage.getItem('btl.notifications'),
  }))
} catch (error) {
  console.error('snapshot failed:', error)
  await browser.close()
  process.exit(1)
}

// ── Fixtures: seed attributed reaction rows for post-1 (12) and post-3 (34),
//    so the §20 stats/remoderation checks run on deterministic data. The demo
//    itself now boots with ZERO engagement — these rows are test fixtures,
//    not seed data, and are written to the live store like any real reaction.
await page.evaluate(() => {
  const CANON_1 = [
    ['like', 7], ['love', 2], ['haha', 1], ['wow', 1], ['sad', 1],
  ]
  const CANON_3 = [
    ['like', 20], ['love', 9], ['haha', 3], ['wow', 1], ['sad', 1],
  ]
  const ACTORS = [
    ['usr-student', 'Santun Ray', 'paid_student'],
    ['usr-admin', 'BTL Connect Admin', 'admin'],
  ]
  const build = (postId, table, seedId) => {
    let n = 0
    const rows = []
    for (const [kind, count] of table) {
      for (let j = 0; j < count; j += 1) {
        const [actorId, userName, userRole] = ACTORS[n % ACTORS.length]
        rows.push({
          id: `${seedId}-${postId}-${kind}-${j}`,
          postId,
          userId: actorId,
          userName,
          userRole,
          kind,
          createdAt: new Date(Date.now() - (n + 3) * 3_600_000).toISOString(),
        })
        n += 1
      }
    }
    return rows
  }
  const others = JSON.parse(window.localStorage.getItem('btl.reactions') ?? '[]')
    .filter((r) => r.postId !== 'post-1' && r.postId !== 'post-3')
  window.localStorage.setItem(
    'btl.reactions',
    JSON.stringify([...others, ...build('post-1', CANON_1, 'rx-test-1'), ...build('post-3', CANON_3, 'rx-test-3')]),
  )
})

try {
  // ══ §17/§21 — as the regular public user ═══════════════════════════════
  console.log('== regular user lane ==')
  await login('user@besttimelearn.com', 'User@12345')

  await gotoFeedSearch('React সিরিজ ওয়ার্কশপ')
  check(
    '§17 regular user does NOT see paid_students post',
    !(await hasCardWith('React সিরিজ ওয়ার্কশপ')),
  )

  await gotoFeedSearch('মাসিক রিপোর্ট ক্লিনআপ')
  check(
    '§17 regular user does NOT see admin_only post',
    !(await hasCardWith('মাসিক রিপোর্ট ক্লিনআপ')),
  )

  await gotoFeedSearch('আর অফিসিয়াল না')
  check(
    '§17 regular user does NOT see unlisted post in feed/search',
    !(await hasCardWith('আর অফিসিয়াল না')),
  )

  await gotoAndSettle('/feed?post=post-10')
  const deepLinkBody = await body()
  check(
    '§17/§21 deep-link to invisible post renders the notice, not the card',
    deepLinkBody.includes('ভিজিবিলিটি নেই') || deepLinkBody.includes('দেখা যাচ্ছে না'),
  )
  check(
    '§21 deep-link renders NO card for the invisible post (so no counter/button leaks)',
    !(await hasCardWith('React সিরিজ ওয়ার্কশপ')),
  )

  await gotoAndSettle('/admin/reactions')
  check(
    '§18 non-admin is NOT on /admin/reactions (redirected away)',
    !page.url().includes('/admin/reactions'),
  )

  // ══ §17 positive control — as the paid student ═════════════════════════
  console.log('== paid student lane ==')
  await clearSession()
  await login('student@besttimelearn.com', 'Student@12345')
  await gotoFeedSearch('React সিরিজ ওয়ার্কশপ')
  check(
    '§17 paid_student CAN see the paid_students post',
    await hasCardWith('React সিরিজ ওয়ার্কশপ'),
  )
  check(
    '§17 paid_student gets a reaction button on the visible post',
    await page.evaluate(() => Boolean(document.querySelector('[data-testid="reaction-button"]'))),
  )

  // ══ §18–§21, §23 — as admin ═════════════════════════════════════════════
  console.log('== admin moderation lane ==')
  await clearSession()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await gotoAndSettle('/admin/reactions')

  check(
    '§20 admin reactions page renders with the moderation title',
    (await body()).includes('রিঅ্যাকশন মডারেশন'),
  )
  check(
    '§18 page carries the Admin-only marker',
    (await body()).includes('Admin-only'),
  )

  // Independent recomputation from the raw store (never trust the UI alone).
  const expected = await page.evaluate(() => {
    const read = (key) => JSON.parse(window.localStorage.getItem(key) ?? '[]')
    const posts = read('btl.posts')
    const reactions = read('btl.reactions')
    const byPost = new Map()
    for (const row of reactions) {
      byPost.set(row.postId, (byPost.get(row.postId) ?? 0) + 1)
    }
    const visible = posts.filter((p) => !p.deletedAt)
    const withReactions = visible.filter((p) => (byPost.get(p.id) ?? 0) > 0).length
    const total = visible.reduce((sum, p) => sum + (byPost.get(p.id) ?? 0), 0)
    const top = [...visible]
      .filter((p) => (byPost.get(p.id) ?? 0) > 0)
      .sort((a, b) => (byPost.get(b.id) ?? 0) - (byPost.get(a.id) ?? 0))[0]
    return {
      total,
      withReactions,
      topId: top?.id ?? null,
      topTitle: top?.title ?? null,
    }
  })
  const adminBody = await body()
  check(
    `§20 stats: মোট রিঅ্যাকশন matches store recomputation (${expected.total})`,
    adminBody.includes(formatCountLocal(expected.total)),
  )
  check(
    `§20 stats: রিঅ্যাকশন থাকা পোস্ট matches store recomputation (${expected.withReactions})`,
    adminBody.includes(String(expected.withReactions)),
  )
  check(
    '§23 distribution section renders all six reactions as aggregates',
    ['লাইক', 'ভালোবাসা', 'হাহা', 'বাহ', 'দুঃখী', 'রাগ'].every((label) =>
      adminBody.includes(label),
    ),
  )
  check(
    '§23 top-reacted list renders at least one post row',
    await page.evaluate(
      () => document.querySelectorAll('[data-testid="top-reaction-post"]').length > 0,
    ),
  )
  check(
    '§23 privacy note explains aggregates-only (no per-user rows)',
    adminBody.includes('aggregate') && adminBody.includes('per-user reaction row নেই'),
  )
  check(
    '§22 kept Future — page says so honestly',
    adminBody.includes('§22') && adminBody.includes('Spec-Future'),
  )

  // §20 "Remove Invalid Reactions" — mandatory reason, audited wipe.
  if (expected.topId) {
    const clickedRow = await page.evaluate((title) => {
      const row = [...document.querySelectorAll('[data-testid="top-reaction-post"]')].find(
        (el) => (el.textContent ?? '').includes(title),
      )
      const button = row?.querySelector('[data-testid="moderate-reactions-button"]')
      button?.click()
      return Boolean(button)
    }, expected.topTitle)
    check('§20 moderation modal opens for the top post', clickedRow)

    await pause(300)
    check(
      '§20 modal renders the reason field',
      await page.evaluate(() => Boolean(document.querySelector('#moderation-note'))),
    )

    // Reason too short → rejected, store untouched.
    await setReactInput('#moderation-note', 'ছোট')
    await page.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"]')
      const button = [...(dialog?.querySelectorAll('button') ?? [])].find((b) =>
        (b.textContent ?? '').includes('সব রিঅ্যাকশন মুছো'),
      )
      button?.click()
    })
    await pause(400)
    check(
      '§20 short reason is rejected with the 10-char rule',
      (await body()).includes('অন্তত ১০ অক্ষরের কারণ লিখুন'),
    )
    const unchanged = await page.evaluate((id) => {
      const rows = JSON.parse(window.localStorage.getItem('btl.reactions') ?? '[]')
        .filter((row) => row.postId === id)
      return rows.length
    }, expected.topId)
    check(
      `§20 rejected moderation leaves the store untouched (${unchanged} reaction rows)`,
      unchanged > 0,
    )

    // Valid reason → wiped + audited.
    await setReactInput('#moderation-note', 'সমন্বিত বট রিঅ্যাকশন সনাক্ত — মডারেশন প্রয়োজনে মুছা হলো।')
    await page.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"]')
      const button = [...(dialog?.querySelectorAll('button') ?? [])].find((b) =>
        (b.textContent ?? '').includes('সব রিঅ্যাকশন মুছো'),
      )
      button?.click()
    })
    await page.waitForFunction(
      () => document.body.innerText.includes('রিঅ্যাকশন মুছা হয়েছে'),
      { timeout: 5000 },
    )
    check('§20 valid moderation flashes confirmation', true)

    const wiped = await page.evaluate((id) => {
      const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
      const post = posts.find((p) => p.id === id)
      return post
        ? {
            likeCount: post.likeCount,
            countKeys: Object.keys(post.reactionCounts ?? {}).length,
            myReaction: post.myReaction ?? null,
          }
        : null
    }, expected.topId)
    check(
      '§19/§20 moderation wipes counts + legacy likeCount + myReaction',
      wiped && wiped.likeCount === 0 && wiped.countKeys === 0 && wiped.myReaction === null,
    )

    const audit = await page.evaluate((id) => {
      const events = JSON.parse(window.localStorage.getItem('btl.security-events') ?? '[]')
      return events.find((e) => e.action === 'reaction_moderated' && e.targetId === id) ?? null
    }, expected.topId)
    check(
      '§19/§20 `reaction_moderated` audit event recorded with before-snapshot',
      Boolean(audit && audit.detail.includes('before:') && audit.detail.includes('reason:')),
    )
    check(
      '§20 moderation audit carries the written reason',
      Boolean(audit && audit.detail.includes('বট রিঅ্যাকশন')),
    )
    check(
      '§20 recent reaction audit list shows the moderation entry',
      (await body()).includes('Reactions removed (moderation)'),
    )
  } else {
    check('§20 (setup) a top reacted post exists to moderate', false)
  }

  // ══ Zero console errors ═════════════════════════════════════════════════
  check('no console errors across the whole pass', consoleErrors.length === 0)
  if (consoleErrors.length) console.log('console errors:', consoleErrors)
} catch (error) {
  console.error('FATAL:', error)
  check('fatal error (see log)', false)
} finally {
  // ── Restore the demo seed, no matter what happened above ───────────────
  try {
    const restored = await page.evaluate((snap) => {
      if (snap.posts !== null) window.localStorage.setItem('btl.posts', snap.posts)
      if (snap.events !== null) window.localStorage.setItem('btl.security-events', snap.events)
      if (snap.reactions !== null) window.localStorage.setItem('btl.reactions', snap.reactions)
      if (snap.commentReactions !== null) window.localStorage.setItem('btl.comment-reactions', snap.commentReactions)
      if (snap.views !== null) window.localStorage.setItem('btl.post-views', snap.views)
      if (snap.comments !== null) window.localStorage.setItem('btl.comments', snap.comments)
      if (snap.notifications !== null) window.localStorage.setItem('btl.notifications', snap.notifications)
      const posts = window.localStorage.getItem('btl.posts')
      return posts === snap.posts
    }, snapshot)
    console.log(restored ? 'demo seed restored ✔' : 'WARNING: demo seed restore mismatch')
  } catch (error) {
    console.error('WARNING: failed to restore demo seed:', error)
  }
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nPart 3 smoke: ${results.length - failed.length}/${results.length} PASS`)
if (failed.length) {
  console.log('failed:', failed.map(([name]) => name).join(' | '))
  process.exitCode = 1
}
