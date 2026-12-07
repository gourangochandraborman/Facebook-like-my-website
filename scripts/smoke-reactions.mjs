// Smoke test: Part 2 — Reaction system in the demo build.
// Like Button (tap toggle) · Reaction Picker (long-press) · Add / Change /
// Remove · Reaction Summary (top-3 icons + total) · store audit events ·
// post-author notification on the FIRST fresh reaction only (§34 idempotent) · §29 rate limit.
//
// Target: post-1 "আজকের স্টাডি প্ল্যান — Day 42" (public, likeCount 12,
// authored by Santun Ray / usr-student). The test resets that post's reaction
// state + the rate-limit log at start, so it is deterministic.
// NOTE: storage keys are prefixed `btl.` by src/lib/storage.ts.
//
// Usage: node scripts/smoke-reactions.mjs
import puppeteer from 'puppeteer-core'

const BASE = process.env.BASE_URL || 'http://localhost:5173'
const TARGET_POST_ID = 'post-1'
const TARGET_TITLE = 'আজকের স্টাডি প্ল্যান'
const BASE_LIKE_COUNT = 12

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})

const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(e.message))

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const body = () => page.evaluate(() => document.body.innerText)

async function go(path) {
  await page.goto(BASE + path, { waitUntil: 'networkidle2' })
  await page
    .waitForFunction(() => document.body.innerText.trim().length > 80, {
      timeout: 10000,
    })
    .catch(() => {})
  await pause(700)
}

// Feed reload with a hard guarantee that reaction buttons actually painted —
// the feed has an artificial ~650ms skeleton delay, and the default page only
// shows the ~6 newest posts. Filter by the target title so post-1 always
// renders, then wait for real paint instead of a blind timeout.
async function gotoFeed() {
  await page.goto(
    BASE + '/feed?q=' + encodeURIComponent(TARGET_TITLE),
    { waitUntil: 'networkidle2' },
  )
  await page.waitForSelector('[data-testid="reaction-button"]', {
    timeout: 15000,
  })
  await pause(400)
}

// Read the reaction-button state inside the target card.
const reactionButtonState = () =>
  page.evaluate((title) => {
    const card = Array.from(document.querySelectorAll('article')).find((a) =>
      a.textContent?.includes(title),
    )
    const btn = card?.querySelector('[data-testid="reaction-button"]')
    if (!btn) return null
    return {
      pressed: btn.getAttribute('aria-pressed'),
      text: btn.textContent?.trim() ?? '',
      label: btn.getAttribute('aria-label') ?? '',
      hasPopup: btn.getAttribute('aria-haspopup'),
    }
  }, TARGET_TITLE)

// Read the total "N রিঅ্যাকশন" count shown in the card header.
const reactionCount = () =>
  page.evaluate((title) => {
    const card = Array.from(document.querySelectorAll('article')).find((a) =>
      a.textContent?.includes(title),
    )
    if (!card) return null
    const match = card.textContent?.match(/(\d+)\s*রিঅ্যাকশন/)
    return match ? Number(match[1]) : null
  }, TARGET_TITLE)

// Click the reaction button (real mouse click on the element).
async function clickReactionButton() {
  const button = await page.evaluateHandle((title) => {
    const card = Array.from(document.querySelectorAll('article')).find((a) =>
      a.textContent?.includes(title),
    )
    return card?.querySelector('[data-testid="reaction-button"]') ?? null
  }, TARGET_TITLE)
  const el = button.asElement()
  if (el) await el.click()
}

// Long-press (420ms+) the reaction button to open the picker.
async function longPressReactionButton() {
  const button = await page.evaluateHandle((title) => {
    const card = Array.from(document.querySelectorAll('article')).find((a) =>
      a.textContent?.includes(title),
    )
    return card?.querySelector('[data-testid="reaction-button"]') ?? null
  }, TARGET_TITLE)
  const el = button.asElement()
  if (!el) return false
  const box = await el.boundingBox()
  if (!box) return false
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await pause(550)
  await page.mouse.up()
  await pause(350)
  return true
}

// Read post-1 straight from localStorage (the store of record).
const storedPost = () =>
  page.evaluate((id) => {
    const posts = JSON.parse(localStorage.getItem('btl.posts') ?? '[]')
    const p = posts.find((item) => item.id === id)
    return p
      ? {
          likeCount: p.likeCount,
          myReaction: p.myReaction ?? null,
          reactionCounts: p.reactionCounts ?? {},
        }
      : null
  }, TARGET_POST_ID)

// ---------- 1. Login as the public demo user ----------
await go('/login')
await page.type('#email', 'user@besttimelearn.com')
await page.type('#password', 'User@12345')
await page.click('button[type="submit"]')
await pause(1500)
console.log(
  'LOGIN:',
  (await page.url()).includes('/feed') ? 'PASS' : 'FAIL',
)

// ---------- 2. Reset the target post + rate-limit log (deterministic) ----------
// btl.reactions is the source of truth — rebuild post-1 to the canonical
// attributed seed: 7 like, 2 love, 1 haha, 1 wow, 1 sad (matches splitLikeCount(12)).
const reset = await page.evaluate((id) => {
  const CANONICAL = [
    ['like', 7], ['love', 2], ['haha', 1], ['wow', 1], ['sad', 1],
  ]
  const ACTORS = [
    ['usr-student', 'Santun Ray', 'paid_student'],
    ['usr-admin', 'BTL Connect Admin', 'admin'],
  ]
  const rows = JSON.parse(localStorage.getItem('btl.reactions') ?? '[]')
  const others = rows.filter((row) => row.postId !== id)
  let n = 0
  const seed = []
  for (const [kind, count] of CANONICAL) {
    for (let j = 0; j < count; j += 1) {
      const [actorId, userName, userRole] = ACTORS[n % ACTORS.length]
      seed.push({
        id: `rx-seed-${id}-${kind}-${j}`,
        postId: id,
        userId: actorId,
        userName,
        userRole,
        kind,
        createdAt: new Date(Date.now() - (n + 3) * 3_600_000).toISOString(),
      })
      n += 1
    }
  }
  localStorage.setItem('btl.reactions', JSON.stringify([...others, ...seed]))
  const posts = JSON.parse(localStorage.getItem('btl.posts') ?? '[]')
  const post = posts.find((p) => p.id === id)
  if (post) {
    post.myReaction = null
    post.likedByMe = false
  }
  localStorage.setItem('btl.posts', JSON.stringify(posts))
  localStorage.removeItem('btl.rate-limits')
  return true
}, TARGET_POST_ID)
console.log('RESET STATE:', reset ? 'PASS' : 'FAIL')
const t0 = await page.evaluate(() => Date.now())
// Baseline notifications captured for fresh-only assertions.
const baselineNotificationIds = await page.evaluate(
  () =>
    JSON.parse(localStorage.getItem('btl.notifications') ?? '[]').map(
      (n) => n.id,
    ),
)

// ---------- 3. Reload feed (filtered) → initial state ----------
await gotoFeed()
const initialState = await reactionButtonState()
console.log(
  'INITIAL BUTTON STATE:',
  initialState?.pressed === 'false' && initialState?.text.includes('Like')
    ? 'PASS'
    : 'FAIL',
  initialState ? `(${initialState.text})` : 'no button',
)
const initialCount = await reactionCount()
console.log(
  'INITIAL SUMMARY COUNT:',
  initialCount === BASE_LIKE_COUNT ? 'PASS' : 'FAIL',
  `(${initialCount})`,
)

// ---------- 4. Tap Like → added ----------
await clickReactionButton()
await pause(700)
const afterAdd = await reactionButtonState()
const countAfterAdd = await reactionCount()
const storedAfterAdd = await storedPost()
console.log(
  'ADD LIKE:',
  afterAdd?.pressed === 'true' && afterAdd?.text.includes('লাইক') ? 'PASS' : 'FAIL',
  `(${afterAdd?.text})`,
)
console.log(
  'SUMMARY INCREMENTS:',
  countAfterAdd === BASE_LIKE_COUNT + 1 ? 'PASS' : 'FAIL',
  `(${BASE_LIKE_COUNT} → ${countAfterAdd})`,
)
console.log(
  'STORE SYNCED (add):',
  storedAfterAdd?.myReaction === 'like' &&
    storedAfterAdd?.likeCount === BASE_LIKE_COUNT + 1
    ? 'PASS'
    : 'FAIL',
  JSON.stringify(storedAfterAdd),
)

// ---------- 5. Tap Like again → removed ----------
await clickReactionButton()
await pause(700)
const afterRemove = await reactionButtonState()
const storedAfterRemove = await storedPost()
console.log(
  'REMOVE LIKE:',
  afterRemove?.pressed === 'false' && afterRemove?.text.includes('Like')
    ? 'PASS'
    : 'FAIL',
  `(${afterRemove?.text})`,
)
console.log(
  'REMOVE STORE SYNCED:',
  storedAfterRemove?.myReaction === null &&
    storedAfterRemove?.likeCount === BASE_LIKE_COUNT
    ? 'PASS'
    : 'FAIL',
  JSON.stringify(storedAfterRemove),
)

// ---------- 6. Long-press opens the Reaction Picker ----------
const longPressed = await longPressReactionButton()
const pickerOpen = await page.evaluate(
  () => !!document.querySelector('[role="radiogroup"]'),
)
console.log(
  'LONG-PRESS OPENS PICKER:',
  longPressed && pickerOpen ? 'PASS' : 'FAIL',
)
const pickerOptions = await page.evaluate(() =>
  Array.from(
    document.querySelectorAll('[role="radiogroup"] [data-reaction]'),
  ).map((el) => el.getAttribute('data-reaction')),
)
console.log(
  'PICKER HAS 6 REACTIONS:',
  JSON.stringify(pickerOptions) ===
    JSON.stringify(['like', 'love', 'haha', 'wow', 'sad', 'angry'])
    ? 'PASS'
    : 'FAIL',
  JSON.stringify(pickerOptions),
)

// ---------- 7. Pick ❤️ Love (fresh add) ----------
await page.evaluate(() => {
  document.querySelector('[role="radiogroup"] [data-reaction="love"]')?.click()
})
await pause(700)
const afterLove = await reactionButtonState()
const countAfterLove = await reactionCount()
const storedAfterLove = await storedPost()
console.log(
  'ADD LOVE:',
  afterLove?.text.includes('ভালোবাসা') ? 'PASS' : 'FAIL',
  `(${afterLove?.text})`,
)
console.log(
  'COUNT STAYS CONSISTENT:',
  countAfterLove === BASE_LIKE_COUNT + 1 ? 'PASS' : 'FAIL',
  `(${countAfterLove})`,
)
console.log(
  'STORE SYNCED (love add):',
  storedAfterLove?.myReaction === 'love' ? 'PASS' : 'FAIL',
)

// ---------- 8. Re-pick the SAME reaction → toggled off ----------
await longPressReactionButton()
await page.evaluate(() => {
  document.querySelector('[role="radiogroup"] [data-reaction="love"]')?.click()
})
await pause(700)
const afterUnpick = await reactionButtonState()
const storedAfterUnpick = await storedPost()
console.log(
  'RE-PICK SAME REMOVES:',
  afterUnpick?.pressed === 'false' && storedAfterUnpick?.myReaction === null
    ? 'PASS'
    : 'FAIL',
  `(${afterUnpick?.text})`,
)

// ---------- 9. Add 😡 Angry, then change twice (haha → sad) ----------
await longPressReactionButton()
await page.evaluate(() => {
  document.querySelector('[role="radiogroup"] [data-reaction="angry"]')?.click()
})
await pause(700)
await longPressReactionButton()
await page.evaluate(() => {
  document.querySelector('[role="radiogroup"] [data-reaction="haha"]')?.click()
})
await pause(700)
await longPressReactionButton()
await page.evaluate(() => {
  document.querySelector('[role="radiogroup"] [data-reaction="sad"]')?.click()
})
await pause(700)
const afterChanges = await reactionButtonState()
const countAfterChanges = await reactionCount()
const storedAfterChanges = await storedPost()
console.log(
  'CHANGE REACTIONS (angry→haha→sad):',
  afterChanges?.text.includes('দুঃখী') && storedAfterChanges?.myReaction === 'sad'
    ? 'PASS'
    : 'FAIL',
  `(${afterChanges?.text})`,
)
console.log(
  'CHANGE PRESERVES TOTAL:',
  countAfterChanges === BASE_LIKE_COUNT + 1 ? 'PASS' : 'FAIL',
  `(${countAfterChanges})`,
)

// ---------- 10. Audit: added/changed/removed events recorded ----------
const audit = await page.evaluate((since) => {
  const events = JSON.parse(localStorage.getItem('btl.security-events') ?? '[]')
  const fresh = events.filter((e) => Date.parse(e.createdAt) >= since)
  const actions = fresh.map((e) => e.action)
  return {
    added: actions.filter((a) => a === 'reaction_added').length,
    changed: actions.filter((a) => a === 'reaction_changed').length,
    removed: actions.filter((a) => a === 'reaction_removed').length,
  }
}, t0)
console.log(
  'AUDIT EVENTS (added/changed/removed):',
  audit.added >= 3 && audit.changed >= 2 && audit.removed >= 2
    ? 'PASS'
    : 'FAIL',
  JSON.stringify(audit),
)

// ---------- 11. Notification — post author, FIRST fresh add only (§34) ----------
const notifications = await page.evaluate(
  (baseline) => {
    const list = JSON.parse(localStorage.getItem('btl.notifications') ?? '[]')
    return list.filter((n) => !baseline.includes(n.id))
  },
  baselineNotificationIds,
)
const reactionNotifications = notifications.filter(
  (n) => n.title === 'নতুন রিঅ্যাকশন' && n.userId === 'usr-student',
)
console.log(
  'POST-AUTHOR NOTIFICATION — FIRST FRESH ADD ONLY (§34 idempotent):',
  reactionNotifications.length === 1 ? 'PASS' : 'FAIL',
  `(${reactionNotifications.length} fresh — expected 1: Like; Love/Angry silent per §34 same actor+post+type)`,
)
const wrongTargets = notifications.filter(
  (n) => n.title === 'নতুন রিঅ্যাকশন' && n.userId !== 'usr-student',
)
console.log(
  'NOTIFICATION ONLY TO POST AUTHOR:',
  wrongTargets.length === 0 ? 'PASS' : 'FAIL',
)

// ---------- 12. §29 rate limit — 30 changes/minute/user ----------
// Rows are truth — rebuild post-1 to the canonical 12-row seed (delete ALL
// post-1 rows, rewrite the 12 attributed seed rows) so the storm runs on a
// deterministic baseline regardless of what this suite added so far.
await page.evaluate((id) => {
  const CANONICAL = [
    ['like', 7], ['love', 2], ['haha', 1], ['wow', 1], ['sad', 1],
  ]
  const ACTORS = [
    ['usr-student', 'Santun Ray', 'paid_student'],
    ['usr-admin', 'BTL Connect Admin', 'admin'],
  ]
  const rows = JSON.parse(localStorage.getItem('btl.reactions') ?? '[]')
  const others = rows.filter((row) => row.postId !== id)
  let n = 0
  const seed = []
  for (const [kind, count] of CANONICAL) {
    for (let j = 0; j < count; j += 1) {
      const [actorId, userName, userRole] = ACTORS[n % ACTORS.length]
      seed.push({
        id: `rx-seed-${id}-${kind}-${j}`,
        postId: id,
        userId: actorId,
        userName,
        userRole,
        kind,
        createdAt: new Date(Date.now() - (n + 3) * 3_600_000).toISOString(),
      })
      n += 1
    }
  }
  localStorage.setItem('btl.reactions', JSON.stringify([...others, ...seed]))
  const posts = JSON.parse(localStorage.getItem('btl.posts') ?? '[]')
  const post = posts.find((p) => p.id === id)
  if (post) {
    post.myReaction = null
    post.likedByMe = false
  }
  localStorage.setItem('btl.posts', JSON.stringify(posts))
  localStorage.removeItem('btl.rate-limits')
}, TARGET_POST_ID)
await gotoFeed()
// Hammer the Like button 40 times — first 30 are allowed, the rest blocked.
await page.evaluate((title) => {
  const card = Array.from(document.querySelectorAll('article')).find((a) =>
    a.textContent?.includes(title),
  )
  const button = card?.querySelector('[data-testid="reaction-button"]')
  for (let i = 0; i < 40; i += 1) button?.click()
}, TARGET_TITLE)
await pause(1200)
const noticeText = await body()
const rateLimitEntries = await page.evaluate(() => {
  const all = JSON.parse(localStorage.getItem('btl.rate-limits') ?? '{}')
  return all['reactionSet:usr-learner']?.length ?? 0
})
console.log(
  'RATE LIMIT NOTICE SHOWN (30/min):',
  noticeText.includes('একটু থেমো') ? 'PASS' : 'FAIL',
)
console.log(
  'RATE LIMIT LOG == 30:',
  rateLimitEntries === 30 ? 'PASS' : 'FAIL',
  `(${rateLimitEntries})`,
)
const afterStorm = await storedPost()
console.log(
  'RATE-LIMITED TOGGLES NET ZERO (even 30):',
  afterStorm?.myReaction === null && afterStorm?.likeCount === BASE_LIKE_COUNT
    ? 'PASS'
    : 'FAIL',
  JSON.stringify(afterStorm),
)

// ---------- 13. Reload persistence ----------
await gotoFeed()
const persistedCount = await reactionCount()
const persistedState = await reactionButtonState()
console.log(
  'PERSISTS AFTER RELOAD:',
  persistedCount === BASE_LIKE_COUNT && persistedState?.pressed === 'false'
    ? 'PASS'
    : 'FAIL',
  `(${persistedCount} রিঅ্যাকশন)`,
)

console.log('')
console.log('ERRORS:', errors.length ? errors : 'none')
await browser.close()
process.exit(errors.length ? 1 : 0)
