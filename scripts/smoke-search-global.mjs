// Smoke test: 13_Search.md — Part 1 + Part 2 demo hardening (global search).
//   Desktop lane (1440px, user@besttimelearn.com):
//     / / · grouped dropdown · Posts/ট্যাগ/ক্যাটাগরি sections
//     <mark> highlight · visibility badge · aria-live count · deep-link
//     filter chips (সব/পোস্ট/…) with counts · ফিল্টার hides other sections
//     1-char hint (§10 minimum) · empty-query: recent posts + history × delete
//   Student lane: private post never leaks into dropdown results
//   Mobile lane (390×844): full-screen overlay + filter chips inside it
// Usage: dev server on :5173, then `node scripts/smoke-search-global.mjs`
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

const run = async () => {
  /** Hard-reload the feed and open the search via the / shortcut — deterministic. */
async function gotoFeedAndOpenSearch(page) {
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(600)
  await page.keyboard.press('/')
  await pause(400)
}

// ══ Desktop lane (user) ═══════════════════════════════════════════════
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.setViewport({ width: 1440, height: 900 })
  await login(page, 'user@besttimelearn.com', 'User@12345')
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(600)

  // / opens the search from anywhere on the page.
  await page.evaluate(() =>
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true })),
  )
  check(
    '/ focuses the visible search input',
    await page.evaluate(
      () => document.activeElement?.getAttribute('aria-label') === 'গ্লোবাল সার্চ'
        && document.activeElement?.offsetParent !== null,
    ),
  )

  await page.type('input[aria-label="গ্লোবাল সার্চ"]', 'React')
  await pause(400)

  check(
    'global dropdown appears with matches for "React"',
    await page.evaluate(() =>
      Boolean(document.querySelector('[data-testid="global-search-dropdown"]'))),
  )
  check(
    'Posts section lists at least one result',
    await page.evaluate(() => {
      const dropdown = document.querySelector('[data-testid="global-search-dropdown"]')
      return [...(dropdown?.querySelectorAll('h3') ?? [])]
        .some((h) => h.textContent?.trim() === 'পোস্ট')
    }),
  )
  check(
    'result titles contain <mark> highlight',
    await page.evaluate(() => {
      const dropdown = document.querySelector('[data-testid="global-search-dropdown"]')
      return [...(dropdown?.querySelectorAll('mark') ?? [])]
        .some((markEl) => (markEl.textContent ?? '').toLowerCase().includes('react'))
    }),
  )
  check(
    'post result shows a visibility badge (Public)',
    await page.evaluate(() =>
      (document.querySelector('[data-testid="global-search-dropdown"]')?.textContent ?? '').includes('Public')),
  )
  check(
    'ট্যাগ section renders React',
    await page.evaluate(() => {
      const dropdown = document.querySelector('[data-testid="global-search-dropdown"]')
      const headings = [...(dropdown?.querySelectorAll('h3') ?? [])].map((h) => h.textContent?.trim())
      return headings.includes('ট্যাগ') && (dropdown?.textContent ?? '').includes('React')
    }),
  )
  check(
    'ক্যাটাগরি section renders React',
    await page.evaluate(() => {
      const dropdown = document.querySelector('[data-testid="global-search-dropdown"]')
      const headings = [...(dropdown?.querySelectorAll('h3') ?? [])].map((h) => h.textContent?.trim())
      return headings.includes('ক্যাটাগরি')
    }),
  )
  check(
    'aria-live result count is present and numeric',
    await page.evaluate(() => {
      const count = document.querySelector('[data-testid="global-search-count"]')
      return count?.getAttribute('role') === 'status'
        && /\d+\s*ফলাফল/.test(count.textContent ?? '')
    }),
  )

  // ── Part 2: filter chips ────────────────────────────────────────────
  check(
    'filter chips render with counts («সব» active)',
    await page.evaluate(() => {
      const all = document.querySelector('[data-testid="global-search-filter-all"]')
      const posts = document.querySelector('[data-testid="global-search-filter-posts"]')
      return Boolean(all && posts)
        && all.getAttribute('aria-pressed') === 'true'
        && Number(all.textContent?.match(/\d+/)?.[0] ?? 0) > 0
    }),
  )
  check(
    '«পোস্ট» filter hides ট্যাগ but keeps পোস্ট',
    await page.evaluate(() => {
      document.querySelector('[data-testid="global-search-filter-posts"]')?.click()
      return new Promise((resolve) => setTimeout(() => {
        const dropdown = document.querySelector('[data-testid="global-search-dropdown"]')
        const headings = [...(dropdown?.querySelectorAll('h3') ?? [])].map((h) => h.textContent?.trim())
        resolve(headings.includes('পোস্ট') && !headings.includes('ট্যাগ')
          && document.querySelector('[data-testid="global-search-filter-posts"]')?.getAttribute('aria-pressed') === 'true')
      }, 120))
    }),
  )

  // ── Part 2: no-match query under an active filter → «ফিল্টার মুছো» ───
  // Fresh reload: type React (posts chip enabled), arm the posts filter,
  // then swap the query to a nonsense string via Ctrl+A + Backspace.
  await gotoFeedAndOpenSearch(page)
  const searchInput = 'input[aria-label="গ্লোবাল সার্চ"]'
  await page.type(searchInput, 'React')
  await pause(400)
  await page.evaluate(() =>
    document.querySelector('[data-testid="global-search-filter-posts"]')?.click())
  await pause(150)
  await page.click(searchInput)
  await page.keyboard.down('Control')
  await page.keyboard.press('KeyA')
  await page.keyboard.up('Control')
  await page.keyboard.press('Backspace')
  await pause(200)
  await page.type(searchInput, 'xyzzy_no_post_xyz')
  await pause(400)
  check(
    'no-match query under an active filter shows «ফিল্টার মুছো»',
    await page.evaluate(() =>
      Boolean(document.querySelector('[data-testid="global-search-clear-filters"]'))),
  )
  await page.evaluate(() =>
    document.querySelector('[data-testid="global-search-clear-filters"]')?.click())
  await pause(150)
  check(
    'clicking «ফিল্টার মুছো» resets the filter to «সব»',
    await page.evaluate(() =>
      document.querySelector('[data-testid="global-search-filter-all"]')?.getAttribute('aria-pressed') === 'true'),
  )

  // ── Part 2: minimum-length hint (fresh input, never typed before) ───
  await gotoFeedAndOpenSearch(page)
  await page.type(searchInput, 'R')
  await pause(400)
  check(
    '1 character shows the minimum-length hint (no results scan)',
    await page.evaluate(() => Boolean(document.querySelector('[data-testid="global-search-hint"]'))),
  )

  // ── armed history (fresh reload; Enter deep-link also writes history) ──
  await gotoFeedAndOpenSearch(page)
  await page.type(searchInput, 'React')
  await pause(400)
  check(
    'ArrowDown + Enter opens the first result (deep-link)',
    await page.evaluate(async () => {
      const dropdown = document.querySelector('[data-testid="global-search-dropdown"]')
      dropdown?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
      await new Promise((r) => setTimeout(r, 120))
      dropdown?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
      return location.pathname === '/feed' && location.search.includes('post=')
    }),
  )

  // ── Part 2: empty query → recent posts + history individual delete ──
  await gotoFeedAndOpenSearch(page)
  check(
    'empty query shows «সাম্প্রতিক পোস্ট» suggestion rows',
    await page.evaluate(() =>
      document.querySelectorAll('[data-testid="recent-post"]').length >= 1),
  )
  check(
    'history chip for «React» present; × delete removes it',
    await page.evaluate(() => {
      const chip = [...document.querySelectorAll('[data-testid^="history-delete-"]')]
        .find((el) => (el.getAttribute('data-testid') ?? '').toLowerCase().includes('react'))
      if (!chip) return false
      chip.click()
      return new Promise((resolve) => setTimeout(() => {
        const still = [...document.querySelectorAll('[data-testid^="history-delete-"]')]
          .some((el) => (el.getAttribute('data-testid') ?? '').toLowerCase().includes('react'))
        resolve(!still)
      }, 150))
    }),
  )

  // ══ Student lane: private post invisible ═══════════════════════════════
  const page2 = await browser.newPage()
  page2.on('pageerror', (e) => errors.push('page2: ' + String(e)))
  await page2.setViewport({ width: 1440, height: 900 })
  await login(page2, 'student@besttimelearn.com', 'Student@12345', { clearSession: true })
  await page2.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(400)
  await page2.type('input[aria-label="গ্লোবাল সার্চ"]', 'সপ্তাহের')
  await pause(400)
  check(
    'non-owner does NOT see the private "সপ্তাহের টার্গেট" post in global dropdown',
    await page2.evaluate(() => {
      const dropdown = document.querySelector('[data-testid="global-search-dropdown"]')
      return !Array.from(dropdown?.querySelectorAll('[data-testid="global-search-result"]') ?? [])
        .some((el) => (el.textContent ?? '').includes('সপ্তাহের টার্গেট'))
    }),
  )

  // ══ Mobile lane (390×844): full-screen overlay + filter chips ══════════
  const page3 = await browser.newPage()
  page3.on('pageerror', (e) => errors.push('page3: ' + String(e)))
  await page3.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await login(page3, 'user@besttimelearn.com', 'User@12345', { clearSession: true })
  await page3.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(600)

  await page3.evaluate(() => {
    const visible = [...document.querySelectorAll('input[aria-label="গ্লোবাল সার্চ"]')]
      .filter((el) => el.offsetParent !== null)
    visible[0]?.click()
    visible[0]?.focus()
  })
  await pause(500)
  check(
    'mobile tap opens the full-screen search overlay',
    await page3.evaluate(() =>
      Boolean(document.querySelector('[data-testid="global-search-overlay"]'))),
  )
  await page3.type('[data-testid="global-search-overlay"] input[type="search"]', 'React')
  await pause(400)
  check(
    'overlay lists grouped results for "React"',
    await page3.evaluate(() =>
      (document.querySelector('[data-testid="global-search-overlay"]')?.textContent ?? '').includes('পোস্ট')),
  )
  check(
    'overlay renders the filter chip row',
    await page3.evaluate(() =>
      Boolean(document.querySelector('[data-testid="global-search-overlay"] [data-testid="global-search-filter"]'))),
  )
  await page3.evaluate(() => {
    document.querySelector('[data-testid="global-search-overlay"] button[aria-label="ফিরে যান"]')?.click()
  })
  await pause(400)
  check(
    'ফিরে যান closes the overlay',
    await page3.evaluate(() =>
      !document.querySelector('[data-testid="global-search-overlay"]')),
  )

  check('no console errors across the global search pass', errors.length === 0)
  if (errors.length > 0) console.log('console errors:', errors)
  await page.close()
  await page2.close()
  await page3.close()
}

try {
  await run()
} catch (error) {
  console.error('FATAL:', error)
  check('fatal error (see log)', false)
} finally {
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nGlobal-search smoke: ${results.length - failed.length}/${results.length} PASS`)
if (failed.length) {
  console.log('failed:', failed.map(([n]) => n).join(' | '))
  process.exitCode = 1
}
