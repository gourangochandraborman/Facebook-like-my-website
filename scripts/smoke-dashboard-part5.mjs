// Smoke test: 15_Student_Dashboard.md Part 5 — Notification Center.
//
// Covers:
//   • authorized records only + private target previews never leak
//   • category / priority / date filters, sort, search, no-result state
//   • pagination (Load More) with a real > PAGE_SIZE collection
//   • individual read/unread actions persisted and reconciled
//   • Mark All as Read affects only the signed-in user's eligible rows
//   • same-tab topbar badge + Dashboard unread count synchronization
//   • preferences modal: supported in-app categories only, system locked
//   • /notifications remains behind RequireAuth
//
// Deterministic fixtures are injected into `btl.notifications` after login;
// the page is then reloaded so the store parses the fresh snapshot.
// Usage: dev server on :5173, then `node scripts/smoke-dashboard-part5.mjs`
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
await page.setViewport({ width: 1440, height: 1000 })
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
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value',
      ).set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    sel,
    value,
  )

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
  await pause(700)
}

const body = () => page.evaluate(() => document.body.innerText)
const rowCount = () => page.$$eval('[data-notif-id]', (rows) => rows.length)
const notifications = () =>
  page.evaluate(() =>
    JSON.parse(window.localStorage.getItem('btl.notifications') ?? '[]'),
  )
const clickButtonText = (label) =>
  page.evaluate((label) => {
    const button = [...document.querySelectorAll('button')].find((node) =>
      (node.textContent ?? '').includes(label),
    )
    button?.click()
    return Boolean(button)
  }, label)
const rowById = (id) =>
  page.evaluate((id) => {
    const row = document.querySelector(`[data-notif-id="${CSS.escape(id)}"]`)
    if (!row) return null
    return {
      text: row.innerText,
      readToggle: row.querySelector('[aria-label="পঠিত করো"], [aria-label="অপঠিত করো"]')
        ?.getAttribute('aria-label'),
      hrefs: [...row.querySelectorAll('a')].map((a) => a.getAttribute('href')),
      hasTrash: Boolean(row.querySelector('[aria-label="মুছো"]')),
    }
  }, id)

try {
  console.log('== login as paid student ==')
  await login('student@besttimelearn.com', 'Student@12345')

  // ── Inject deterministic Part 5 fixtures ────────────────────────────────
  await page.evaluate(() => {
    const raw = window.localStorage.getItem('btl.notifications')
    const existing = raw ? JSON.parse(raw) : []
    const now = Date.now()
    const minutes = (m) => new Date(now - m * 60_000).toISOString()
    const rows = []
    for (let index = 1; index <= 10; index += 1) {
      rows.push({
        id: `p5-row-${index}`,
        title: `P5 row ${index}`,
        body: `P5 general notification ${index}`,
        createdAt: minutes(60 + index * 5),
        read: index % 2 === 0,
        tone: 'info',
        userId: 'usr-student',
        type: 'announcement',
        priority: 'normal',
      })
    }
    rows.push(
      {
        id: 'p5-sort-newer',
        title: 'P5 sort newer',
        body: 'P5 sortable body newer',
        createdAt: minutes(1),
        read: true,
        tone: 'info',
        userId: 'usr-student',
        type: 'comment',
        priority: 'normal',
      },
      {
        id: 'p5-sort-older',
        title: 'P5 sort older',
        body: 'P5 sortable body older',
        createdAt: minutes(180),
        read: true,
        tone: 'info',
        userId: 'usr-student',
        type: 'comment',
        priority: 'normal',
      },
      {
        id: 'p5-secret',
        title: 'P5 restricted target',
        body: 'TOP-SECRET-PRIVATE-TITLE must never render',
        createdAt: minutes(2),
        read: false,
        tone: 'info',
        userId: 'usr-student',
        targetId: 'post-14',
        type: 'comment',
        priority: 'normal',
        actorId: 'usr-admin',
      },
      {
        id: 'p5-admin-unread',
        title: 'P5 admin-only row',
        body: 'Admin unread stays unread',
        createdAt: minutes(3),
        read: false,
        tone: 'warning',
        userId: 'usr-admin',
        type: 'system',
        priority: 'high',
      },
      {
        id: 'p5-global-read',
        title: 'P5 global broadcast',
        body: 'Broadcast row',
        createdAt: minutes(4),
        read: true,
        tone: 'info',
        type: 'announcement',
        priority: 'normal',
      },
    )
    window.localStorage.setItem(
      'btl.notifications',
      JSON.stringify([...rows, ...existing]),
    )
  })

  await page.goto(BASE + '/notifications', { waitUntil: 'networkidle2' })
  await page.waitForFunction(() => !document.body.innerText.includes('নোটিফিকেশন লোড হচ্ছে…'), {
    timeout: 15000,
  })
  await pause(400)

  let text = await body()
  check('Notification Center renders for the signed-in user', text.includes('নোটিফিকেশন'))
  check('owner-scoped list includes the student fixtures', text.includes('P5 row 1'))
  check('admin-only notification is not visible', !text.includes('P5 admin-only row'))

  // ── Search ──────────────────────────────────────────────────────────────
  await setReactInput('input[aria-label="নোটিফিকেশন খুঁজুন"]', 'P5 general notification 4')
  await pause(300)
  text = await body()
  check('search matches notification message text', text.includes('P5 row 4'))
  check('search excludes unrelated notifications', !text.includes('P5 row 1'))

  await setReactInput('input[aria-label="নোটিফিকেশন খুঁজুন"]', 'zzz-no-match-zzz')
  await pause(300)
  text = await body()
  check('no-result state is explicit', text.includes('কোনো নোটিফিকেশন মেলেনি'))
  check('no-result state offers filter reset', text.includes('ফিল্টার মুছুন'))
  await clickButtonText('ফিল্টার মুছুন')
  await pause(350)

  // ── Category filter ─────────────────────────────────────────────────────
  await page.select('select[aria-label="নোটিফিকেশন ধরন"]', 'comment')
  await pause(350)
  text = await body()
  check('category filter keeps comment notifications', text.includes('P5 sort newer'))
  check('category filter excludes announcement rows', !text.includes('P5 row 1'))
  await page.select('select[aria-label="নোটিফিকেশন ধরন"]', 'all')
  await pause(300)

  // ── Sorting ─────────────────────────────────────────────────────────────
  // Scope the search so both comparison rows stay on the first page.
  await setReactInput('input[aria-label="নোটিফিকেশন খুঁজুন"]', 'P5 sort')
  await pause(300)
  const orderOf = (id) =>
    page.evaluate((id) => {
      const rows = [...document.querySelectorAll('[data-notif-id]')]
      return rows.findIndex((row) => row.getAttribute('data-notif-id') === id)
    }, id)
  await page.select('select[aria-label="সাজানোর নিয়ম"]', 'newest')
  await pause(350)
  const newestFirst = (await orderOf('p5-sort-newer')) < (await orderOf('p5-sort-older'))
  await page.select('select[aria-label="সাজানোর নিয়ম"]', 'oldest')
  await pause(350)
  const oldestFirst = (await orderOf('p5-sort-older')) < (await orderOf('p5-sort-newer'))
  check('newest-first sort orders stored timestamps descending', newestFirst)
  check('oldest-first sort orders stored timestamps ascending', oldestFirst)
  await page.select('select[aria-label="সাজানোর নিয়ম"]', 'newest')
  await setReactInput('input[aria-label="নোটিফিকেশন খুঁজুন"]', '')
  await pause(350)

  // ── Pagination ──────────────────────────────────────────────────────────
  check('first page shows exactly 10 notifications', (await rowCount()) === 10)
  text = await body()
  check('Load More exposes the remaining rows honestly', text.includes('আরও দেখুন'))
  await clickButtonText('আরও দেখুন')
  await pause(350)
  const afterLoadMore = await rowCount()
  check('Load More appends more notifications', afterLoadMore > 10)

  // ── Private target authorization ────────────────────────────────────────
  const secretRow = await rowById('p5-secret')
  check('restricted linked notification renders no private preview', Boolean(secretRow) && !secretRow.text.includes('TOP-SECRET-PRIVATE-TITLE'))
  check('restricted linked notification offers no dead link', Boolean(secretRow) && secretRow.hrefs.length === 0)
  check('restricted linked notification states unavailability', Boolean(secretRow) && secretRow.text.includes('কনটেন্ট অনুপলব্ধ'))
  check('page never leaks the private title anywhere', !(await body()).includes('TOP-SECRET-PRIVATE-TITLE'))

  // ── Individual read/unread ──────────────────────────────────────────────
  const beforeToggle = (await notifications()).find((row) => row.id === 'p5-row-1')
  check('fixture row starts unread', beforeToggle && beforeToggle.read === false)
  await page.evaluate(() => {
    const row = document.querySelector('[data-notif-id="p5-row-1"]')
    row?.querySelector('button[aria-label="পঠিত করো"]')?.click()
  })
  await pause(400)
  const afterToggle = (await notifications()).find((row) => row.id === 'p5-row-1')
  const toggledRow = await rowById('p5-row-1')
  check('individual mark-as-read persists to the store', afterToggle && afterToggle.read === true)
  check('individual read action reconciles the row action label', toggledRow?.readToggle === 'অপঠিত করো')

  // ── Mark All as Read (owner-scoped + same-tab sync) ─────────────────────
  await clickButtonText('সব পড়ুন')
  await pause(500)
  const afterMarkAll = await notifications()
  const studentRows = afterMarkAll.filter(
    (row) =>
      !row.deletedAt &&
      (!row.userId || row.userId === 'usr-student' || row.userId === 'all'),
  )
  const adminRow = afterMarkAll.find((row) => row.id === 'p5-admin-unread')
  check('Mark All marks every eligible student row read', studentRows.every((row) => row.read === true))
  check('Mark All never touches another user\'s notification', adminRow && adminRow.read === false)
  text = await body()
  check('Mark All updates the visible unread count', text.includes('0টি অপঠিত'))
  const bellLabels = await page.evaluate(() =>
    [...document.querySelectorAll('button[aria-label*="নোটিফিকেশন"]')].map((node) =>
      node.getAttribute('aria-label'),
    ),
  )
  check('topbar notification badge clears in the same tab', bellLabels.every((label) => !label?.includes('নতুন')))

  // ── Preferences ─────────────────────────────────────────────────────────
  await page.evaluate(() => {
    const button = document.querySelector('button[aria-label="নোটিফিকেশন সেটিংস"]')
    button?.click()
  })
  await pause(400)
  const prefState = await page.evaluate(() => {
    const switches = [...document.querySelectorAll('[role="switch"]')]
    const system = switches.find((node) =>
      (node.closest('li')?.textContent ?? '').includes('সিস্টেম'),
    )
    return {
      count: switches.length,
      systemChecked: system?.getAttribute('aria-checked'),
      systemDisabled: system?.hasAttribute('disabled'),
    }
  })
  check('preferences list only the six supported in-app categories', prefState.count === 6)
  check('system/critical preference is always on', prefState.systemChecked === 'true')
  check('system/critical preference cannot be disabled', prefState.systemDisabled === true)

  await page.evaluate(() => {
    const row = [...document.querySelectorAll('li')].find(
      (node) =>
        (node.textContent ?? '').includes('নতুন কমেন্ট') &&
        Boolean(node.querySelector('[role="switch"]')),
    )
    row?.querySelector('[role="switch"]')?.click()
  })
  await pause(350)
  const prefs = await page.evaluate(() =>
    JSON.parse(window.localStorage.getItem('btl.notification-prefs-usr-student') ?? '{}'),
  )
  check('category preference toggle persists', prefs.comment === false)
  await page.evaluate(() => {
    const row = [...document.querySelectorAll('li')].find(
      (node) =>
        (node.textContent ?? '').includes('নতুন কমেন্ট') &&
        Boolean(node.querySelector('[role="switch"]')),
    )
    row?.querySelector('[role="switch"]')?.click()
  })
  await pause(250)
  await page.evaluate(() => {
    const close = [...document.querySelectorAll('button[aria-label]')].find((node) =>
      (node.getAttribute('aria-label') ?? '').toLowerCase().includes('close'),
    )
    close?.click()
  })

  // ── Responsive layout ───────────────────────────────────────────────────
  for (const width of [240, 375, 768, 1280]) {
    await page.setViewport({ width, height: 900 })
    await page.goto(BASE + '/notifications', { waitUntil: 'networkidle2' })
    await page.waitForFunction(
      () => !document.body.innerText.includes('নোটিফিকেশন লোড হচ্ছে…'),
      { timeout: 15000 },
    )
    await pause(250)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    check(`notifications layout has no horizontal overflow at ${width}px`, overflow <= 1)
  }
  await page.setViewport({ width: 1440, height: 1000 })

  // ── Dashboard count consistency ─────────────────────────────────────────
  await page.goto(BASE + '/dashboard', { waitUntil: 'networkidle2' })
  await page.waitForFunction(
    () => {
      const stats = document.querySelector('section[aria-labelledby="stats-title"]')
      return Boolean(stats && !stats.querySelector('.animate-pulse'))
    },
    { timeout: 15000 },
  )
  await pause(300)
  const dashboardUnread = await page.evaluate(() => {
    const section = document.querySelector('section[aria-labelledby="stats-title"]')
    const row = [...(section?.querySelectorAll('li') ?? [])].find((node) =>
      (node.textContent ?? '').includes('Unread Notifications'),
    )
    return row?.querySelector('.text-2xl')?.textContent?.trim() ?? null
  })
  check('Dashboard unread count matches the Notification Center after Mark All', dashboardUnread === '0')

  // ── Auth guard ──────────────────────────────────────────────────────────
  await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  await page.goto(BASE + '/notifications', { waitUntil: 'networkidle2' })
  await page.waitForFunction(() => location.pathname === '/login', { timeout: 15000 })
  check('/notifications redirects to /login without a session', page.url().includes('/login'))

  check('no console errors', consoleErrors.length === 0)
  if (consoleErrors.length > 0) console.log('console errors:', consoleErrors)
} catch (error) {
  console.error('FATAL:', error)
  check('fatal error', false)
} finally {
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nPart 5 notification smoke: ${results.length - failed.length}/${results.length} PASS`)
if (failed.length) {
  console.log('failed:', failed.map(([name]) => name).join(' | '))
  process.exitCode = 1
}
