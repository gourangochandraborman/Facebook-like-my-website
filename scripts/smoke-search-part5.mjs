// Smoke test: 13_Search.md — Part 5 (Integration & Realtime) demo checks.
//   §33 Feed Integration       — covered by smoke-search-part3 (sort/chips/deep-link); re-verified via ?q= feed
//   §37 Search History         — private per-user history persists across reloads
//   §38 Trending Searches      — empty-query panel shows ranked tag/category chips (real visible-post counts)
//   §35 Notification deep-link — /feed → global search → click result → /notifications?n=<id> → row flashes
//   §34/§36                    — comment integration covered by global suite; dashboard N/A (no dashboard yet)
// Usage: dev server on :5173, then `node scripts/smoke-search-part5.mjs`
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})

const results = []
const check = (name, ok) => {
  results.push([name, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${name}`)
}

async function login(page, email, password) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await page.type('#email', email)
  await page.type('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000, polling: 250 })
  await pause(800)
}

const page = await browser.newPage()
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))
await page.setViewport({ width: 1440, height: 900 })
await login(page, 'user@besttimelearn.com', 'User@12345')

// ── §37 Search History — written by form submit, persists across reloads ───
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(600)
await page.keyboard.press('/')
await pause(300)
await page.type('input[aria-label="গ্লোবাল সার্চ"]', 'React')
await page.keyboard.press('Enter') // form submit → writeSearchHistory
await page.waitForFunction(() => location.search.includes('q=React'), { timeout: 8000, polling: 200 })
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(600)
await page.keyboard.press('/')
await pause(400)
check('history chip "React" is back after reload (per-user, persisted)', await page.evaluate(() =>
  Array.from(document.querySelectorAll('button')).some((b) => b.textContent.trim() === 'React' || b.textContent.trim().startsWith('React')),
))
await page.keyboard.press('Escape')
await pause(200)

// ── §38 Trending Searches — empty-query panel ranks real visible-post counts ──
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(600)
await page.keyboard.press('/')
await pause(400)
check('trending chips render in the empty-query panel', await page.evaluate(() => {
  const el = document.querySelector('[data-testid="global-search-trending"]')
  return Boolean(el && el.children.length >= 1)
}))
const firstTrending = await page.evaluate(() => {
  const chip = document.querySelector('[data-testid="global-search-trending"] button')
  return chip ? { text: chip.textContent.trim(), label: chip.textContent.trim() } : null
})
check('trending chips carry tag/category markers and counts', await page.evaluate(() => {
  const chips = [...document.querySelectorAll('[data-testid^="trending-"]')]
  return chips.length >= 1 &&
    chips.every((c) => ['trending-tag', 'trending-category'].includes(c.getAttribute('data-testid'))) &&
    chips.every((c) => /\d+/.test(c.textContent))
}))
await page.evaluate(() => {
  const chip = document.querySelector('[data-testid="global-search-trending"] button')
  chip?.click()
})
await page.waitForFunction(() => /tag=|cat=/.test(location.search), { timeout: 8000, polling: 200 })
await pause(400)
check(`trending chip deep-links into the feed filter (${firstTrending?.text})`, await page.evaluate(() => /tag=|cat=/.test(location.search)))

// ── §35 Notification deep-link — search result → scroll + flash the exact row ──
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(600)
await page.keyboard.press('/')
await pause(300)
await page.type('input[aria-label="গ্লোবাল সার্চ"]', 'রিঅ্যাকশন')
await pause(600)
const deepLinked = await page.evaluate(() => {
  const row = Array.from(document.querySelectorAll('[data-testid="global-search-result"]'))
    .find((el) => el.textContent.includes('রিঅ্যাকশন'))
  if (!row) return false
  row.click()
  return true
})
check('clicking the notification search result navigates', deepLinked)
await page.waitForFunction(() => location.pathname === '/notifications' && location.search.includes('n=ntf-2'), { timeout: 8000, polling: 200 })
check('deep-link lands on /notifications?n=ntf-2', true)
await pause(500)
check('target notification row rendered with data-notif-id', await page.evaluate(() =>
  Boolean(document.querySelector('[data-notif-id="ntf-2"]'))))
check('target row carries the flash highlight', await page.evaluate(() => {
  const row = document.querySelector('[data-notif-id="ntf-2"]')
  return row && row.className.includes('ring-2')
}))
// ?n= param drops itself after the flash window; the inbox stays usable.
await page.waitForFunction(() => location.search === '', { timeout: 6000, polling: 200 }).catch(() => null)
check('?n= param is cleaned up after the flash', await page.evaluate(() => location.search === ''))

// ── §33 Feed deep-link — search → ArrowDown + Enter opens the post ─────────
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(600)
await page.keyboard.press('/')
await pause(300)
await page.type('input[aria-label="গ্লোবাল সার্চ"]', 'React')
await pause(500)
await page.keyboard.press('ArrowDown')
await pause(200)
await page.keyboard.press('Enter')
await page.waitForFunction(() => location.search.includes('post='), { timeout: 8000, polling: 200 })
check('keyboard deep-link opens ?post=<id> (feed integration)', true)

check('no page errors', errors.length === 0)
if (errors.length) console.log('ERRORS:', errors)
const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
await browser.close()
process.exit(failed.length ? 1 : 0)
