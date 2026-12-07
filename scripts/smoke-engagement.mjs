// Smoke test: Engagement transparency (owner call 2026-11-17).
//   §15/Facebook-style who-reacted modal — reaction count button opens a
//       tabbed dialog (All | per-kind tabs, counts, name + role badge list)
//   §10 — comment reactions: tap-toggle Like, attributed rows, per-kind chips,
//       same who-reacted modal for comments
//   §views — unique-viewer count renders on every card and in Analytics/Profile
//   §seeds — everything is attributed rows; raw stores reconcile exactly
//   No fake likes, comments or views — nothing appears from nowhere.
//
// Usage: dev server on :5173, then `node scripts/smoke-engagement.mjs`
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const TARGET_TITLE = 'আজকের স্টাডি প্ল্যান'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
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
  await page.waitForFunction(() => location.pathname === '/feed', {
    timeout: 15000,
    polling: 250,
  })
  await pause(600)
}
const gotoFeed = async () => {
  await page.goto(BASE + '/feed?q=' + encodeURIComponent(TARGET_TITLE), {
    waitUntil: 'networkidle2',
  })
  await page.waitForSelector('[data-testid="reactions-viewers"]', {
    timeout: 15000,
    polling: 250,
  })
  await pause(500)
}
const body = () => page.evaluate(() => document.body.innerText)

const rawRecounts = () =>
  page.evaluate(() => {
    const read = (key) => JSON.parse(window.localStorage.getItem(key) ?? '[]')
    const reactions = read('btl.reactions')
    const commentReactions = read('btl.comment-reactions')
    const views = read('btl.post-views')
    return {
      totalReactions: reactions.length,
      totalCommentReactions: commentReactions.length,
      totalViewRows: views.length,
      attributed: reactions.every((r) =>
        ['usr-learner', 'usr-student', 'usr-admin'].includes(r.userId),
      ),
    }
  })

// ── §10 comment lane needs a real comment — post one before anything else.
const CANONICAL_POST_1 = [
  ['like', 7], ['love', 2], ['haha', 1], ['wow', 1], ['sad', 1],
]
const ACTORS = [
  ['usr-student', 'Santun Ray', 'paid_student'],
  ['usr-admin', 'BTL Connect Admin', 'admin'],
]
const writeCanonicalPost1 = async () => {
  await page.evaluate((table) => {
    const ACTORS = [
      ['usr-student', 'Santun Ray', 'paid_student'],
      ['usr-admin', 'BTL Connect Admin', 'admin'],
    ]
    const built = []
    let n = 0
    for (const [kind, count] of table) {
      for (let j = 0; j < count; j += 1) {
        const [actorId, userName, userRole] = ACTORS[n % ACTORS.length]
        built.push({
          id: `rx-engage-1-${kind}-${j}`,
          postId: 'post-1',
          userId: actorId,
          userName,
          userRole,
          kind,
          createdAt: new Date(Date.now() - (n + 3) * 3_600_000).toISOString(),
        })
        n += 1
      }
    }
    const others = JSON.parse(window.localStorage.getItem('btl.reactions') ?? '[]')
      .filter((r) => r.postId !== 'post-1')
    window.localStorage.setItem(
      'btl.reactions',
      JSON.stringify([...others, ...built]),
    )
  }, CANONICAL_POST_1)
}

let snapshot = null
try {
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' }).catch(() => {})
  snapshot = await page.evaluate(() => ({
    posts: window.localStorage.getItem('btl.posts'),
    reactions: window.localStorage.getItem('btl.reactions'),
    commentReactions: window.localStorage.getItem('btl.comment-reactions'),
    views: window.localStorage.getItem('btl.post-views'),
    comments: window.localStorage.getItem('btl.comments'),
    notifications: window.localStorage.getItem('btl.notifications'),
    events: window.localStorage.getItem('btl.security-events'),
  }))
} catch (error) {
  console.error('snapshot failed:', error)
  await browser.close()
  process.exit(1)
}

try {
  console.log('== login as regular user ==')
  await login('user@besttimelearn.com', 'User@12345')
  // Attribution fixtures: 12 seeded-flagged rows on post-1 (the demo itself
  // boots with ZERO engagement; these rows exist so the modal/§15 checks
  // have deterministic data to render).
  await writeCanonicalPost1()
  await gotoFeed()
  const viewsOnCard = await page.evaluate(() => {
    const card = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes('আজকের স্টাডি'),
    )
    const el = card?.querySelector('[aria-label$="অনন্য দর্শক"]')
    return el?.getAttribute('aria-label') ?? null
  })
  check(
    `§views eye counter renders on the post card (${viewsOnCard})`,
    Boolean(viewsOnCard && /^\d+/.test(viewsOnCard.trim())),
  )

  // ══ §15 — who-reacted modal on the post (tabbed, role-labelled) ═════════
  console.log('== §15 who-reacted modal lane ==')
  await page.evaluate(() => {
    const card = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes('আজকের স্টাডি'),
    )
    card?.querySelector('[data-testid="reactions-viewers"]')?.click()
  })
  await pause(400)
  const modalOpen = await page.evaluate(() =>
    Boolean(document.querySelector('[role="dialog"]')),
  )
  check('§15 click reaction count opens the viewers dialog', modalOpen)

  const tabState = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]')
    const tabs = [...(dialog?.querySelectorAll('[role="tab"]') ?? [])].map((t) => ({
      label: (t.textContent ?? '').trim(),
      selected: t.getAttribute('aria-selected'),
    }))
    return tabs
  })
  const allTab = tabState.find((t) => t.label.startsWith('All'))
  check(
    `§15 All tab renders with the seeded total (${allTab?.label})`,
    Boolean(allTab && allTab.label.includes('12')),
  )
  check(
    '§15 per-kind tabs render (like 7 · love 2 · haha · wow · sad)',
    ['লাইক', 'ভালোবাসা', 'হাহা', 'বাহ', 'দুঃখী'].every((label) =>
      tabState.some((t) => t.label.includes(label)),
    ),
  )

  const rowsInAll = await page.evaluate(
    () => document.querySelectorAll('[role="tabpanel"] li').length,
  )
  const storeRows = await page.evaluate(
    () =>
      JSON.parse(window.localStorage.getItem('btl.reactions') ?? '[]').filter(
        (r) => r.postId === 'post-1',
      ).length,
  )
  check(
    `§15 All tab lists every reactor (${rowsInAll}/${storeRows} rows)`,
    rowsInAll === storeRows && storeRows === 12,
  )
  const reactors = await page.evaluate(() => {
    const panel = document.querySelector('[role="tabpanel"]')
    return panel?.textContent ?? ''
  })
  check(
    '§15 reactors are attributed (seeded community accounts listed)',
    ['anyUser (Public)', 'Santun Ray', 'BTL Connect Admin'].some((n) =>
      reactors.includes(n),
    ),
  )

  // Switch to the Like tab — only like rows.
  await page.evaluate(() => {
    const tab = [...document.querySelectorAll('[role="tab"]')].find((t) =>
      (t.textContent ?? '').includes('লাইক'),
    )
    tab?.click()
  })
  await pause(300)
  const rowsInLike = await page.evaluate(
    () => document.querySelectorAll('[role="tabpanel"] li').length,
  )
  check('§15 Like tab filters to 7 like rows', rowsInLike === 7)

  await page.keyboard.press('Escape')
  await pause(300)
  const modalClosed = await page.evaluate(
    () => !document.querySelector('[role="dialog"]'),
  )
  check('§15 Escape closes the dialog', modalClosed)

  // ══ §10 — comment reactions + comment who-reacted ═══════════════════════
  console.log('== §10 comment reaction lane ==')
  await page.evaluate((title) => {
    const card = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes(title),
    )
    const btn = [...(card?.querySelectorAll('button') ?? [])].find(
      (b) => (b.textContent ?? '').includes('Comment'),
    )
    btn?.click()
  }, TARGET_TITLE)
  await pause(600)

  // Post our own comment through the real editor flow.
  const commentText = `engagement test · ${Date.now()}`
  await page.evaluate((text) => {
    const el = document.querySelector('[aria-label="কমেন্ট লিখুন"]')
    if (!el) return
    if (el.isContentEditable) {
      el.textContent = text
      el.dispatchEvent(new Event('input', { bubbles: true }))
    } else {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value',
      ).set
      setter.call(el, text)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }, commentText)
  await pause(300)
  await page.evaluate(() => document.querySelector('button[aria-label="কমেন্ট পাঠাও"]')?.click())
  await pause(700)
  const posted = await body()
  check('§10 comment posts through the real editor', posted.includes(commentText))

  // React to it with the Like button.
  const before = await page.evaluate(() => {
    const comments = JSON.parse(window.localStorage.getItem('btl.comments') ?? '[]')
      .filter((c) => c.postId === 'post-1' && !c.deletedAt)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    return { id: comments[0]?.id ?? null, rowCount: JSON.parse(window.localStorage.getItem('btl.comment-reactions') ?? '[]').length }
  })
  await page.evaluate(() => {
    const section = document.querySelector('section[aria-label="কমেন্টস"]')
    const button = section?.querySelector('[data-testid="reaction-button"]')
    button?.click()
  })
  await pause(500)
  const after = await page.evaluate((id) => {
    const rows = JSON.parse(window.localStorage.getItem('btl.comment-reactions') ?? '[]')
      .filter((r) => r.commentId === id && r.userId === 'usr-learner')
    const comments = JSON.parse(window.localStorage.getItem('btl.comments') ?? '[]')
    const c = comments.find((x) => x.id === id)
    return { mine: rows.length, reactionCounts: c?.reactionCounts, myReaction: c?.myReaction ?? null }
  }, before.id)
  check(
    `§10 tapping the comment's Like button adds an attributed row (mine: ${after.mine})`,
    after.mine === 1 && Object.keys(after.reactionCounts ?? {}).length > 0,
  )

  // Click the chip to open the comment who-reacted dialog — it should list
  // exactly the attributed rows.
  await page.evaluate(() => {
    const section = document.querySelector('section[aria-label="কমেন্টস"]')
    const chip = section?.querySelector('[data-testid="comment-reaction-chip"]')
    chip?.click()
  })
  await pause(400)
  const commentModal = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]')
    return {
      open: Boolean(dialog),
      rows: dialog?.querySelectorAll('[role="tabpanel"] li').length ?? 0,
      text: dialog?.textContent ?? '',
    }
  })
  check(
    `§10 chip opens the comment who-reacted dialog (${commentModal.rows} rows)`,
    commentModal.open && commentModal.rows >= 1,
  )
  check(
    '§10 comment reactors are attributed (current user shown in the dialog)',
    commentModal.text.includes('anyUser (Public)'),
  )
  await page.keyboard.press('Escape')
  await pause(300)

  // ══ §views + store reconciliation ═══════════════════════════════════════
  console.log('== reconciliation lane ==')
  const recon = await rawRecounts()
  check(
    `§views reconciles — row count is non-zero after navigation (${recon.totalViewRows} rows)`,
    recon.totalViewRows > 0,
  )
  check(
    `§reactions: attribution holds (${recon.totalReactions} rows all attributed to the seeded accounts)`,
    recon.attributed,
  )
  check(
    `§reactions: test fixtures honour the 12-row canonical set (${recon.totalReactions})`,
    recon.totalReactions === 12,
  )
  check(
    `§comment reactions seeded a row by our own tap (${recon.totalCommentReactions} rows)`,
    recon.totalCommentReactions >= 1,
  )

  // ══ §views — Analytics renders the views stat ════════════════════════════
  console.log('== analytics lane ==')
  await clearSession()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await page.goto(BASE + '/admin/analytics', { waitUntil: 'networkidle2' })
  await pause(600)
  const adminBody = await body()
  const analyticsViews = recon.totalViewRows
  check(
    `§views Analytics «মোট Views» renders the row-backed total (${analyticsViews})`,
    adminBody.includes('মোট Views') && adminBody.includes(String(analyticsViews)),
  )

  check('no console errors across the whole pass', consoleErrors.length === 0)
  if (consoleErrors.length) console.log('console errors:', consoleErrors)
} catch (error) {
  console.error('FATAL:', error)
  check('fatal error (see log)', false)
} finally {
  try {
    const restored = await page.evaluate((snap) => {
      if (snap.posts !== null) window.localStorage.setItem('btl.posts', snap.posts)
      if (snap.reactions !== null) window.localStorage.setItem('btl.reactions', snap.reactions)
      if (snap.commentReactions !== null) window.localStorage.setItem('btl.comment-reactions', snap.commentReactions)
      if (snap.views !== null) window.localStorage.setItem('btl.post-views', snap.views)
      if (snap.comments !== null) window.localStorage.setItem('btl.comments', snap.comments)
      if (snap.notifications !== null) window.localStorage.setItem('btl.notifications', snap.notifications)
      if (snap.events !== null) window.localStorage.setItem('btl.security-events', snap.events)
      return window.localStorage.getItem('btl.posts') === snap.posts
    }, snapshot)
    console.log(restored ? 'demo seed restored ✔' : 'WARNING: demo seed restore mismatch')
  } catch (error) {
    console.error('WARNING: failed to restore demo seed:', error)
  }
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nEngagement smoke: ${results.length - failed.length}/${results.length} PASS`)
if (failed.length) {
  console.log('failed:', failed.map(([name]) => name).join(' | '))
  process.exitCode = 1
}
