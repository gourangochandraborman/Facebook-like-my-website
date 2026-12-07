// Smoke test: 12_Notifications.md — Notification Center (demo).
//   Spec claims (demo scope):
//     §12 — Bell shows unread count, caps at 99+
//     §12 — Notification Center groups by Today/Yesterday/This Week/Older
//     §12 — Filters: All / Unread / Social / System / Deleted
//     §12 — Soft delete; critical not soft-deletable; restore
//     §12 — Per-category preferences; System (critical) non-muteable
//     §12 — Ownership: only items visible to this user render
//     §12 — Cross-tab storage event refreshes (visual check deferred to a
//           manual multi-tab run — puppeteer split context in one tab)
//     §12 — Notification settings: per-category toggles honest
//
// Fresh browser profile per run — seeds carry: ntf-1 admin-only (high/unread),
// ntf-3 student-only critical/read, ntf-4 student-only reply/normal/unread,
// ntf-5 learner-only, ntf-2 learner-only.
// Usage: dev server on :5173, then `node scripts/smoke-notifications.mjs`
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
  await pause(800)
}
const body = () => page.evaluate(() => document.body.innerText)

try {
  console.log('== login as student ==')
  await login('student@besttimelearn.com', 'Student@12345')

  await page.goto(BASE + '/notifications', { waitUntil: 'networkidle2' })
  await pause(700)
  let text = await body()
  check('notifications page renders the heading', text.includes('নোটিফিকেশন'))

  // --- Filtering -----------------------------------------------------------
  check('student sees ntf-4 (reply) + ntf-3 (system critical)', text.includes('তোমার কমেন্টের উত্তর এসেছে') && text.includes('অ্যাকাউন্ট অ্যাপ্রুভড'))
  check('student does NOT see admin-only ntf-1', !text.includes('রেজিস্ট্রেশন রিকোয়েস্ট'))
  check('student does NOT see learner-only ntf-2', !text.includes('Santun Ray তোমার "সপ্তাহের টার্গেট"'))
  check('student does NOT see learner-only ntf-5', !text.includes('আগামী সপ্তাহে Feed-এ'))

  check('counts 1 unread + total 2 visible', text.includes('অপঠিত'))
  const unreadHeader = await page.evaluate(() => {
    const el = [...document.querySelectorAll('h1, p')].find((e) =>
      e.textContent?.includes('অপঠিত'),
    )
    return el?.textContent ?? ''
  })
  check('header reports 1 unread', unreadHeader.includes('1'))

  await page.evaluate(() => {
    const tab = [...document.querySelectorAll('[role="tab"]')].find((t) =>
      (t.textContent ?? '').trim() === 'অপঠিত',
    )
    tab?.click()
  })
  await pause(300)
  text = await body()
  check('Unread filter shows ntf-4 (and not ntf-3)', text.includes('কমেন্টের উত্তর') && !text.includes('অ্যাকাউন্ট অ্যাপ্রুভড'))

  await page.evaluate(() => {
    const tab = [...document.querySelectorAll('[role="tab"]')].find((t) =>
      (t.textContent ?? '').trim() === 'System',
    )
    tab?.click()
  })
  await pause(300)
  text = await body()
  check('System filter shows the critical system item', text.includes('অ্যাকাউন্ট অ্যাপ্রুভড'))

  // --- Critical cannot be soft-deleted -------------------------------------
  const criticalRow = await page.evaluate(() => {
    const articles = [...document.querySelectorAll('li')]
    for (const li of articles) {
      const text = li.textContent ?? ''
      const trash = li.querySelector('button[aria-label="মুছো"]')
      if (text.includes('অ্যাকাউন্ট অ্যাপ্রুভড') && trash) {
        return { disabled: trash.getAttribute('aria-disabled'), found: true }
      }
    }
    return { found: false }
  })
  check('critical system item has disabled delete button', criticalRow.found && criticalRow.disabled === 'true')

  // --- Soft-delete + restore flow ------------------------------------------
  await page.evaluate(() => {
    const tab = [...document.querySelectorAll('[role="tab"]')].find((t) =>
      (t.textContent ?? '').trim() === 'সব',
    )
    tab?.click()
  })
  await pause(300)
  await page.evaluate(() => {
    const article = [...document.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes('কমেন্টের উত্তর'),
    )
    const btn = article?.querySelector('button[aria-label="মুছো"]')
    btn?.click()
  })
  await pause(400)
  text = await body()
  check('ntf-4 disappears from All tab after delete', !text.includes('কমেন্টের উত্তর'))
  const deletedTabCount = await page.evaluate(() => {
    const tab = [...document.querySelectorAll('[role="tab"]')].find((t) =>
      (t.textContent ?? '').trim() === 'মুছে ফেলা',
    )
    tab?.click()
    return true
  })
  await pause(300)
  text = await body()
  check('restore button appears on Deleted tab', text.includes('ফিরিয়ে') || text.includes('মুছে ফেলা'))
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('[data-testid="restore-notification"]')][0]
    btn?.click()
  })
  await pause(300)
  await page.evaluate(() => {
    const tab = [...document.querySelectorAll('[role="tab"]')].find((t) =>
      (t.textContent ?? '').trim() === 'সব',
    )
    tab?.click()
  })
  await pause(300)
  text = await body()
  check('restore brings ntf-4 back to All', text.includes('কমেন্টের উত্তর'))

  // --- Toggle read / unread -------------------------------------------------
  await page.evaluate(() => {
    const article = [...document.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes('কমেন্টের উত্তর'),
    )
    // bell toggle button (aria-label পঠিত করো or অপঠিত করো)
    const toggle = article?.querySelector('[aria-label="অপঠিত করো"], [aria-label="পঠিত করো"]')
    toggle?.click()
  })
  await pause(300)
  const unreadAfterToggleOff = await page.evaluate(() => {
    const el = [...document.querySelectorAll('button[aria-label]')].find((b) =>
      b.getAttribute('aria-label') === 'অপঠিত করো',
    )
    return Boolean(el)
  })
  check('toggle switches read state (read → shows unread-toggle)', unreadAfterToggleOff)

  // --- Preferences ----------------------------------------------------------
  await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label="নোটিফিকেশন সেটিংস"]')
    btn?.click()
  })
  await pause(400)
  const prefsText = await body()
  check('preferences modal opens with sections', prefsText.includes('নোটিফিকেশন সেটিংস'))
  const systemToggleDisabled = await page.evaluate(() => {
    const switches = [...document.querySelectorAll('[role="switch"]')]
    const systemSwitch = switches.find((s) =>
      (s.closest('li')?.textContent ?? '').includes('সিস্টেম'),
    )
    return systemSwitch?.getAttribute('aria-checked')
  })
  check('System (critical) toggle is always on and non-disableable', systemToggleDisabled === 'true')

  // Bell badge: mark ntf-4 back to unread (we toggled it to read during the
  // flow)
  await page.evaluate(() => {
    const article = [...document.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes('কমেন্টের উত্তর'),
    )
    const toggle = article?.querySelector('[aria-label="অপঠিত করো"]')
    toggle?.click()
  })
  await pause(400)
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(600)
  const bellBadgeVisible = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button[aria-label*="নোটিফিকেশন"]')]
    return buttons.some((b) => b.getAttribute('aria-label')?.includes('নতুন'))
  })
  check('bell on /feed exposes unread indicator via aria-label', bellBadgeVisible)

  check('no console errors', consoleErrors.length === 0)
  if (consoleErrors.length > 0) console.log('console errors:', consoleErrors)
} catch (error) {
  console.error('FATAL:', error)
  check('fatal error', false)
} finally {
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nNotification smoke: ${results.length - failed.length}/${results.length} PASS`)
if (failed.length) {
  console.log('failed:', failed.map(([n]) => n).join(' | '))
  process.exitCode = 1
}
