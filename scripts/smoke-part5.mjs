// Smoke test: Part 5 - Integration & Realtime (demo build).
//   §33/§38 Feed, counter — wired since Part 2 (verified in smoke-reactions)
//   §34 Notifications — first fresh add notifies the post author; same
//        actor+post+type is silent (smoke-reactions asserts exactly this)
//   §36 Profile — owner sees reactions received/given, most popular own post
//   §37 Admin least-reacted ("dead content" zero-reaction posts) on /admin/reactions
//   §39 Live Updates (demo) — a reaction made in one tab updates the feed in
//        a second tab without reload (storage event); online-focus re-reads
//        are also wired. Live = Supabase Realtime (v1.1), not claimable.
//
// Usage: dev server on :5173, then `node scripts/smoke-part5.mjs`
// Override target with BTL_SMOKE_BASE (default http://localhost:5173).
// Snapshots btl.posts + btl.notifications + btl.security-events and
// restores them in `finally`.
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
const pageB = await browser.newPage()
const consoleErrors = []
for (const p of [page, pageB]) {
  p.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
  p.on('pageerror', (e) => consoleErrors.push(String(e)))
}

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
const bodyOf = (p) => p.evaluate(() => document.body.innerText)
const gotoSettled = async (p, path) => {
  await p.goto(BASE + path, { waitUntil: 'networkidle2' })
  await p
    .waitForFunction(() => document.body.innerText.trim().length > 80, {
      timeout: 10000,
      polling: 250,
    })
    .catch(() => {})
  await pause(600)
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
const cardCounter = (p, title) =>
  p.evaluate((t) => {
    const card = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes(t),
    )
    if (!card) return -1
    const match = (card.textContent ?? '').match(/(\d[\d,]*)\s*রিঅ্যাকশন/)
    return match ? Number(match[1].replace(/,/g, '')) : -1
  }, title)

let snapshot = null
try {
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' }).catch(() => {})
  snapshot = await page.evaluate(() => ({
    posts: window.localStorage.getItem('btl.posts'),
    notifications: window.localStorage.getItem('btl.notifications'),
    events: window.localStorage.getItem('btl.security-events'),
    reactions: window.localStorage.getItem('btl.reactions'),
    commentReactions: window.localStorage.getItem('btl.comment-reactions'),
    views: window.localStorage.getItem('btl.post-views'),
    comments: window.localStorage.getItem('btl.comments'),
  }))
} catch (error) {
  console.error('snapshot failed:', error)
  await browser.close()
  process.exit(1)
}

try {
  // ══ §36 Profile — reactions received / given, most popular own post ════
  console.log('== §36 profile lane (regular user) ==')
  await login('user@besttimelearn.com', 'User@12345')
  await gotoSettled(page, '/profile')
  const profileBody = await bodyOf(page)
  check(
    '§36 profile renders the রিঅ্যাকশন card',
    profileBody.includes('রিঅ্যাকশন') && profileBody.includes('রিঅ্যাকশন পেয়েছো'),
  )
  const expected = await page.evaluate(() => {
    const accounts = JSON.parse(window.localStorage.getItem('btl.accounts') ?? '[]')
    const me = accounts.find((a) => a.email === 'user@besttimelearn.com')
    const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
    const mine = posts.filter((post) => post.authorId === me?.id && !post.deletedAt)
    const received = mine.reduce((sum, post) => sum + (post.likeCount ?? 0), 0)
    const given = posts.filter((post) => post.myReaction).length
    const mostPopular = [...mine].sort((a, b) => b.likeCount - a.likeCount)[0] ?? null
    return { received, given, mostPopular }
  })
  check(
    `§36 "মোট রিঅ্যাকশন পেয়েছো" matches store recomputation (${expected.received})`,
    profileBody.includes(formatCountLocal(expected.received)),
  )
  check(
    `§36 "রিঅ্যাকশন দিয়েছো" matches store recomputation (${expected.given})`,
    profileBody.includes(formatCountLocal(expected.given)),
  )
  if (expected.mostPopular && expected.mostPopular.likeCount > 0) {
    check(
      '§36 most popular own post matches store recomputation',
      profileBody.includes(expected.mostPopular.title),
    )
  } else {
    check(
      '§36 zero-reaction case renders the honest empty line',
      profileBody.includes('এখনো কোনো পোস্টে রিঅ্যাকশন আসেনি'),
    )
  }

  // ══ §39 Live Updates (demo) — cross-tab feed sync ══════════════════════
  console.log('== §39 cross-tab live update lane ==')
  const TARGET = 'ট্র্যাকিং শুরু'
  await gotoSettled(page, '/feed?q=' + encodeURIComponent(TARGET))
  await page.waitForSelector('[data-testid="reaction-button"]', {
    timeout: 10000,
    polling: 250,
  })
  await gotoSettled(pageB, '/feed?q=' + encodeURIComponent(TARGET))
  await pageB.waitForSelector('[data-testid="reaction-button"]', {
    timeout: 10000,
    polling: 250,
  })

  const before = await cardCounter(page, TARGET)
  const beforeB = await cardCounter(pageB, TARGET)
  check(
    `§39 both tabs render the same counter (${before})`,
    before >= 0 && beforeB === before,
  )

  await page.evaluate((title) => {
    const card = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes(title),
    )
    card?.querySelector('[data-testid="reaction-button"]')?.click()
  }, TARGET)

  let syncedB = -1
  for (let i = 0; i < 24; i += 1) {
    await pause(250)
    syncedB = await cardCounter(pageB, TARGET)
    if (syncedB === before + 1) break
  }
  check(
    `§39 tab B reflects tab A's reaction (${before} → ${syncedB}) without reload`,
    syncedB === before + 1,
  )

  // ══ §37 Admin least-reacted (dead content) on /admin/reactions ══════════
  console.log('== §37 admin least-reacted lane ==')
  await clearSession()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await gotoSettled(page, '/admin/reactions')
  const adminBody = await bodyOf(page)
  check(
    '§37 least-reacted (dead content) section renders',
    adminBody.includes('ডেড কন্টেন্ট সংকেত'),
  )
  const zeroExpected = await page.evaluate(() => {
    const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
    return posts.filter((post) => !post.deletedAt && (post.likeCount ?? 0) === 0).length
  })
  const zeroRows = await page.evaluate(
    () => document.querySelectorAll('[data-testid="zero-reaction-post"]').length,
  )
  check(
    `§37 zero-reaction posts listed (${zeroRows} rows, store recomputed ${zeroExpected})`,
    zeroRows >= 2 && zeroRows <= 5 && adminBody.includes(`${zeroExpected}টি পোস্ট`),
  )

  check('no console errors across both tabs', consoleErrors.length === 0)
  if (consoleErrors.length) console.log('console errors:', consoleErrors)
} catch (error) {
  console.error('FATAL:', error)
  check('fatal error (see log)', false)
} finally {
  try {
    const restored = await page.evaluate((snap) => {
      if (snap.posts !== null) window.localStorage.setItem('btl.posts', snap.posts)
      if (snap.notifications !== null) window.localStorage.setItem('btl.notifications', snap.notifications)
      if (snap.events !== null) window.localStorage.setItem('btl.security-events', snap.events)
      if (snap.reactions !== null) window.localStorage.setItem('btl.reactions', snap.reactions)
      if (snap.commentReactions !== null) window.localStorage.setItem('btl.comment-reactions', snap.commentReactions)
      if (snap.views !== null) window.localStorage.setItem('btl.post-views', snap.views)
      if (snap.comments !== null) window.localStorage.setItem('btl.comments', snap.comments)
      return window.localStorage.getItem('btl.posts') === snap.posts
    }, snapshot)
    console.log(restored ? 'demo seed restored ✔' : 'WARNING: demo seed restore mismatch')
  } catch (error) {
    console.error('WARNING: failed to restore demo seed:', error)
  }
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nPart 5 smoke: ${results.length - failed.length}/${results.length} PASS`)
if (failed.length) {
  console.log('failed:', failed.map(([name]) => name).join(' | '))
  process.exitCode = 1
}
