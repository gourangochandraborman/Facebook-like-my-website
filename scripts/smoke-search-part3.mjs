// Smoke test: 13_Search.md — Part 3 (Search Modules) demo hardening.
//   17 Feed Search    — Most Viewed / Relevance sort options + Announcements filter chip
//   20 User Search    — role sub-filter chips inside the global dropdown (+ admin email rule)
//   21 Profile Search — /members discovery page (live search, role chips, privacy: no emails for non-admins)
//   22 Notification   — 'পঠিত' (read) tab + priority + date-range filters
//   24 Admin Search   — /admin member table + pending-queue search, /admin/reports, /admin/media
// Usage: dev server on :5173, then `node scripts/smoke-search-part3.mjs`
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

async function login(page, email, password, { clearSession = false } = {}) {
  if (clearSession) {
    await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
    await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  }
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await page.type('#email', email)
  await page.type('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000, polling: 250 })
  await pause(800)
}

// ── User lane (desktop 1440px) ─────────────────────────────────────────────
const page = await browser.newPage()
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))
await page.setViewport({ width: 1440, height: 900 })
await login(page, 'user@besttimelearn.com', 'User@12345')

// 17 · Feed Search — new sort options render and round-trip through the URL
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(700)
const sortOptions = await page.evaluate(() =>
  Array.from(document.querySelectorAll('select[aria-label="সাজানো"] option')).map((o) => o.value),
)
check('Feed sort offers Most Viewed + Relevance', ['viewed', 'relevance'].every((v) => sortOptions.includes(v)))
await page.select('select[aria-label="সাজানো"]', 'viewed')
await pause(400)
check('sort=viewed lands in the feed URL', page.url().includes('sort=viewed'))
await page.select('select[aria-label="সাজানো"]', 'relevance')
await pause(400)
check('sort=relevance lands in the feed URL', page.url().includes('sort=relevance'))
await page.select('select[aria-label="সাজানো"]', 'newest')
await pause(400)

// 17 · Feed Search — Announcements filter chip round-trips through ?f=
await page.evaluate(() => {
  const chip = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === '📢 Announcements')
  chip?.click()
})
await pause(400)
check('announcements chip sets ?f=announcements', new URL(page.url()).searchParams.get('f')?.includes('announcements') ?? false)
await page.evaluate(() => {
  const chip = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === '📢 Announcements')
  chip?.click()
})
await pause(400)
check('announcements chip toggles off again', !(new URL(page.url()).searchParams.get('f') ?? '').includes('announcements'))

// 20 · User Search — role sub-filter chips inside the global dropdown
await page.keyboard.press('/')
await pause(400)
await page.type('input[aria-label="গ্লোবাল সার্চ"]', 'an')
await pause(600)
check('role sub-filter chips render', await page.evaluate(() => Boolean(document.querySelector('[data-testid="global-search-user-role-filter"]'))))
check('zero-count role chip is disabled', await page.evaluate(() => {
  const adminChip = document.querySelector('[data-testid="global-search-user-role-admin"]')
  return adminChip?.hasAttribute('disabled') ?? false
}))
await page.evaluate(() => document.querySelector('[data-testid="global-search-user-role-user"]')?.click())
await pause(300)
check('role=user hides the Paid Student member result', await page.evaluate(() =>
  // The users row shows the role label; post results never do — so this
  // counts MEMBER rows only.
  !Array.from(document.querySelectorAll('[data-testid="global-search-result"]')).some((el) => el.textContent.includes('Paid Student'))
  && Array.from(document.querySelectorAll('[data-testid="global-search-result"]')).some((el) => el.textContent.includes('anyUser')),
))
await page.evaluate(() => document.querySelector('[data-testid="global-search-user-role-paid_student"]')?.click())
await pause(300)
check('role=paid_student narrows to Santun', await page.evaluate(() =>
  Array.from(document.querySelectorAll('[data-testid="global-search-result"]')).some((el) => el.textContent.includes('Paid Student'))
  && !Array.from(document.querySelectorAll('[data-testid="global-search-result"]')).some((el) => el.textContent.includes('anyUser')),
))
await page.evaluate(() => document.querySelector('[data-testid="global-search-user-role-all"]')?.click())
await pause(300)
check('role=all brings every member back', await page.evaluate(() => {
  const text = Array.from(document.querySelectorAll('[data-testid="global-search-result"]')).map((el) => el.textContent).join('|')
  return text.includes('Paid Student') && text.includes('anyUser')
}))
check('non-admin never sees account emails in the dropdown', await page.evaluate(() => !document.querySelector('[data-testid="global-search-dropdown"]')?.innerText.includes('@besttimelearn.com')))
// Regression: suggestions must close when clicking elsewhere on the page.
const brand = await page.$('header a[href="/feed"]')
await brand.click()
await pause(400)
check('outside click closes the suggestions dropdown', await page.evaluate(() =>
  !document.querySelector('[data-testid="global-search-dropdown"]')))
await page.keyboard.press('Escape')
await pause(200)

// 21 · Profile Search — /members discovery page
await page.goto(BASE + '/members', { waitUntil: 'networkidle2' })
await pause(600)
check('members page renders the header', await page.evaluate(() => document.body.innerText.includes('সদস্য খুঁজুন')))
check('members page lists all three demo members', await page.evaluate(() =>
  document.body.innerText.includes('Santun Ray') && document.body.innerText.includes('BTL Connect Admin') && document.body.innerText.includes('anyUser'),
))
await page.type('input[aria-label="সদস্য খুঁজুন"]', 'Santun')
await pause(400)
check('members search narrows to Santun', await page.evaluate(() =>
  document.body.innerText.includes('Santun Ray') && !document.body.innerText.includes('BTL Connect Admin'),
))
await page.evaluate(() => {
  const clear = Array.from(document.querySelectorAll('button')).find((b) => b.getAttribute('aria-label') === 'মুছুন')
  clear?.click()
})
await pause(300)
check('members search clears', await page.evaluate(() => document.body.innerText.includes('BTL Connect Admin')))
check('non-admin never sees member emails', await page.evaluate(() => !document.body.innerText.includes('@example.com') && !document.body.innerText.includes('@besttimelearn.com')))
await page.evaluate(() => {
  const chip = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'Paid Student')
  chip?.click()
})
await pause(300)
check('role chip Paid Student filters the list', await page.evaluate(() =>
  document.body.innerText.includes('Santun Ray') && !document.body.innerText.includes('BTL Connect Admin'),
))

// 22 · Notification Search — read tab + priority + date filters
await page.goto(BASE + '/notifications', { waitUntil: 'networkidle2' })
await pause(600)
check('পঠিত (read) tab exists in the tablist', await page.evaluate(() =>
  Array.from(document.querySelectorAll('[role="tab"]')).some((t) => t.textContent.trim() === 'পঠিত'),
))
await page.evaluate(() => {
  const tab = Array.from(document.querySelectorAll('[role="tab"]')).find((t) => t.textContent.trim() === 'পঠিত')
  tab?.click()
})
await pause(300)
check('পঠিত tab activates', await page.evaluate(() =>
  Array.from(document.querySelectorAll('[role="tab"]')).find((t) => t.textContent.trim() === 'পঠিত')?.getAttribute('aria-selected') === 'true',
))
const priorityOptions = await page.evaluate(() =>
  Array.from(document.querySelectorAll('select[aria-label="প্রায়োরিটি ফিল্টার"] option')).map((o) => o.value),
)
check('priority filter offers critical/high/normal/low', ['all', 'critical', 'high', 'normal', 'low'].every((v) => priorityOptions.includes(v)))
const dateOptions = await page.evaluate(() =>
  Array.from(document.querySelectorAll('select[aria-label="তারিখ ফিল্টার"] option')).map((o) => o.value),
)
check('date filter offers today/week/older', ['all', 'today', 'week', 'older'].every((v) => dateOptions.includes(v)))
await page.select('select[aria-label="প্রায়োরিটি ফিল্টার"]', 'critical')
await pause(300)
await page.select('select[aria-label="তারিখ ফিল্টার"]', 'today')
await pause(300)
check('priority+date filters apply without crashing', await page.evaluate(() => Boolean(document.querySelector('main'))))
console.log('USER LANE DONE')

// ── Admin lane ─────────────────────────────────────────────────────────────
await login(page, 'admin@besttimelearn.com', 'Admin@12345', { clearSession: true })

// 24 · Admin Search — member table + pending queue on /admin
await page.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
await pause(800)
await page.type('input[aria-label="ইউজার খুঁজুন"]', 'Santun')
await pause(400)
check('/admin member search narrows the table', await page.evaluate(() => {
  const rows = Array.from(document.querySelectorAll('tbody tr')).map((tr) => tr.textContent ?? '')
  return rows.length > 0 &&
    rows.some((text) => text.includes('Santun Ray')) &&
    !rows.some((text) => text.includes('anyUser'))
}))
await page.evaluate(() => {
  const clear = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'মুছো')
  clear?.click()
})
await pause(300)
check('/admin member search clears', await page.evaluate(() =>
  Array.from(document.querySelectorAll('tbody tr')).some((tr) => (tr.textContent ?? '').includes('anyUser')),
))
const pendingSearchExists = await page.evaluate(() => Boolean(document.querySelector('input[aria-label="আবেদন খুঁজুন"]')))
check('/admin pending-queue search renders', pendingSearchExists)
if (pendingSearchExists) {
  await page.type('input[aria-label="আবেদন খুঁজুন"]', 'zzzqqq')
  await pause(400)
  check('/admin pending-queue search shows its empty state', await page.evaluate(() => document.body.innerText.includes('এই খোঁজে কোনো আবেদন মেলেনি')))
}

// 24 · Admin Search — reports queue
await page.goto(BASE + '/admin/reports', { waitUntil: 'networkidle2' })
await pause(700)
await page.type('input[aria-label="রিপোর্ট খুঁজুন"]', 'zzzqqq')
await pause(400)
check('/admin/reports search shows its empty state', await page.evaluate(() => document.body.innerText.includes('এই খোঁজে কোনো পোস্ট রিপোর্ট মেলেনি')))

// 24 · Admin Search — media library
await page.goto(BASE + '/admin/media', { waitUntil: 'networkidle2' })
await pause(700)
await page.type('input[aria-label="মিডিয়া খুঁজুন"]', 'zzzqqq')
await pause(400)
check('/admin/media search shows its empty state', await page.evaluate(() => document.body.innerText.includes('এই খোঁজে কোনো মিডিয়া মেলেনি')))

// 21 · Profile Search — admin sees member emails (email search field is admin-only)
await page.goto(BASE + '/members', { waitUntil: 'networkidle2' })
await pause(600)
check('admin sees member emails on /members', await page.evaluate(() => document.body.innerText.includes('student@besttimelearn.com')))
await page.type('input[aria-label="সদস্য খুঁজুন"]', 'student@')
await pause(400)
check('admin can search member emails', await page.evaluate(() => document.body.innerText.includes('Santun Ray')))

console.log('ADMIN LANE DONE')

// ── Summary ────────────────────────────────────────────────────────────────
check('no page errors', errors.length === 0)
if (errors.length) console.log('ERRORS:', errors)
const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
await browser.close()
process.exit(failed.length ? 1 : 0)
