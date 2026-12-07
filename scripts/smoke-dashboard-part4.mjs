// Smoke test: 15_Student_Dashboard.md — Part 4 (Saved Posts / Search / Filters /
// Sorting / Remove Saved Posts / Access Control).
//
// Verifies against the demo build:
//   • the Saved Posts page is owner/auth scoped and re-checks canSeePost for
//     every saved id (paid-only, admin-only and unauthorized saves never leak)
//   • saved counts use valid authorised relationships only
//   • search, category/author/visibility/media filters and all four sorts work
//   • active filters can be cleared
//   • Remove removes only the bookmark — the original post is untouched
//   • feed saved-state and the dashboard Saved Posts count stay consistent
//   • empty, no-result and loading/error surfaces exist (empty/no-result tested)
//   • mobile/tablet/desktop layouts have no horizontal overflow
//
// Usage: dev server on :5173, then `node scripts/smoke-dashboard-part4.mjs`
// Override target with BTL_SMOKE_BASE. The whole btl.* localStorage is restored
// in `finally`, so the demo seed survives the run.
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? process.env.BASE_URL ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
const consoleErrors = []
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => consoleErrors.push(String(error)))

const results = []
const check = (name, ok) => {
  results.push([name, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${name}`)
}

const setReactInput = (selector, value) =>
  page.evaluate(
    (sel, nextValue) => {
      const element = document.querySelector(sel)
      if (!element) return false
      const proto =
        element.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
      setter.call(element, nextValue)
      element.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    selector,
    value,
  )

const clearSession = () =>
  page.evaluate(() => window.localStorage.removeItem('btl.session'))

const login = async (email, password) => {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', email)
  await setReactInput('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  await pause(400)
}

const setSavedIds = (ids) =>
  page.evaluate(
    (savedIds) => window.localStorage.setItem('btl.saved-post-ids', JSON.stringify(savedIds)),
    ids,
  )

const gotoSaved = async () => {
  await page.goto(`${BASE}/saved`, { waitUntil: 'networkidle2' })
  await page.waitForFunction(
    () => Boolean(document.querySelector('section[aria-labelledby="saved-filters-title"]')),
    { timeout: 15000 },
  )
  await pause(300)
}

const bodyText = () => page.evaluate(() => document.body.innerText)
const listText = () =>
  page.evaluate(() => document.querySelector('[data-testid="saved-posts-list"]')?.innerText ?? '')
const listIds = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="saved-posts-list"] [data-post-id]')].map(
      (element) => element.getAttribute('data-post-id'),
    ),
  )
const savedCount = () =>
  page.evaluate(
    () => document.querySelector('[data-testid="saved-count"]')?.textContent?.trim() ?? null,
  )
const storedSavedIds = () =>
  page.evaluate(() => JSON.parse(window.localStorage.getItem('btl.saved-post-ids') ?? '[]'))
const storedPost = (postId) =>
  page.evaluate((id) => {
    const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
    return posts.find((post) => post.id === id) ?? null
  }, postId)

const setSelect = async (selector, value) => {
  const selected = await page.select(selector, value)
  await pause(180)
  return selected
}

const clickButtonByText = async (text) =>
  page.evaluate((wanted) => {
    const button = [...document.querySelectorAll('button')].find(
      (item) =>
        !item.disabled &&
        (item.textContent ?? '').toLowerCase().includes(wanted.toLowerCase()),
    )
    if (!button) return false
    button.click()
    return true
  }, text)

const dashboardSaved = () =>
  page.evaluate(() => {
    const section = document.querySelector('section[aria-labelledby="stats-title"]')
    const row = [...(section?.querySelectorAll('li') ?? [])].find((item) =>
      (item.textContent ?? '').includes('Saved Posts'),
    )
    return {
      value: row?.querySelector('.text-2xl')?.textContent?.trim() ?? null,
      href: row?.querySelector('a')?.getAttribute('href') ?? null,
    }
  })

// ── Snapshot (restored in finally) ─────────────────────────────────────────
await page.goto(`${BASE}/feed`, { waitUntil: 'networkidle2' }).catch(() => {})
await pause(500)
const snapshot = await page.evaluate(() =>
  Object.fromEntries(
    Object.keys(window.localStorage).map((key) => [key, window.localStorage.getItem(key)]),
  ),
)

const FIXTURE = ['post-1', 'post-3', 'post-2', 'post-10', 'post-9']

try {
  // ══ General User lane ═══════════════════════════════════════════════════
  console.log('== general user lane ==')
  await clearSession()
  await login('user@besttimelearn.com', 'User@12345')
  await setSavedIds(FIXTURE)
  await gotoSaved()

  const header = await bodyText()
  check(
    'page header, description and bookmark-access warning render',
    header.includes('Saved Posts') &&
      header.includes('Find and revisit posts you have saved.') &&
      header.includes('A bookmark does not grant extra access'),
  )
  check(
    'saved count uses valid authorised records only (3 of 5 fixture saves)',
    (await savedCount()) === '3',
  )

  const initialIds = await listIds()
  check(
    'visible saved posts are listed in newest-saved-first order',
    JSON.stringify(initialIds) === JSON.stringify(['post-1', 'post-3', 'post-2']),
  )
  check(
    'paid-only and admin-only saved posts do not leak for a General User',
    !(await listText()).includes('পেইড স্টুডেন্টদের জন্য') &&
      !(await listText()).includes('অ্যাডমিন নোটিশ'),
  )
  check(
    'Open link points at the existing post surface',
    (await page.evaluate(
      () =>
        document
          .querySelector('[data-testid="saved-post-post-1"] a[href^="/feed?post="]')
          ?.getAttribute('href') ?? null,
    )) === '/feed?post=post-1',
  )

  await setReactInput('#saved-search', 'reconciliation')
  await pause(200)
  check(
    'search finds title/body matches inside the saved collection',
    JSON.stringify(await listIds()) === JSON.stringify(['post-1']),
  )
  const searchText = (await bodyText()).toLowerCase()
  check(
    'active search chip and Clear Filters are shown',
    searchText.includes('active:') && searchText.includes('search: “reconciliation”'),
  )

  await setReactInput('#saved-search', 'পেইড স্টুডেন্টদের')
  await pause(200)
  check(
    'search cannot reveal an inaccessible saved post',
    (await listIds()).length === 0 &&
      (await bodyText()).includes('No saved posts match your search.') &&
      !(await listText()).includes('পেইড স্টুডেন্টদের জন্য'),
  )

  await clickButtonByText('Clear filters')
  await pause(180)
  await setSelect('#saved-category', 'React')
  check(
    'category filter isolates saved React posts',
    JSON.stringify(await listIds()) === JSON.stringify(['post-1']),
  )

  await clickButtonByText('Clear filters')
  await pause(180)
  await setSelect('#saved-author', 'usr-student')
  check(
    'author filter isolates the selected author',
    JSON.stringify(await listIds()) === JSON.stringify(['post-1']),
  )

  await clickButtonByText('Clear filters')
  await pause(180)
  await setSelect('#saved-visibility', 'public')
  check(
    'visibility filter isolates public saved posts',
    JSON.stringify(await listIds()) === JSON.stringify(['post-1', 'post-3']),
  )

  await clickButtonByText('Clear filters')
  await pause(180)
  await setSelect('#saved-media', 'images')
  check(
    'media filter isolates posts with images',
    JSON.stringify(await listIds()) === JSON.stringify(['post-1']),
  )

  await clickButtonByText('Clear filters')
  await pause(180)
  await setSelect('#saved-media', 'attachments')
  check(
    'media filter isolates posts with attachments',
    JSON.stringify(await listIds()) === JSON.stringify(['post-3']),
  )

  await clickButtonByText('Clear filters')
  await pause(180)
  await setSelect('#saved-sort', 'oldest')
  check(
    'Oldest Saved reverses the stored bookmark order',
    JSON.stringify(await listIds()) === JSON.stringify(['post-2', 'post-3', 'post-1']),
  )

  await setSelect('#saved-sort', 'published-new')
  check(
    'Newest Published uses actual post publication timestamps',
    JSON.stringify(await listIds()) === JSON.stringify(['post-1', 'post-2', 'post-3']),
  )

  await clickButtonByText('Clear filters')
  await pause(180)
  check(
    'Clear Filters resets search/sort and restores the default order',
    JSON.stringify(await listIds()) === JSON.stringify(['post-1', 'post-3', 'post-2']),
  )

  // ══ Remove bookmark — original post must remain untouched ══════════════
  console.log('== remove saved post ==')
  const removed = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="saved-post-post-2"]')
    const button = root?.querySelector('button[aria-label*="Saved Posts থেকে সরান"]')
    if (!button) return false
    button.click()
    return true
  })
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="saved-post-post-2"]'),
    { timeout: 5000 },
  )
  await pause(200)

  const afterRemoveIds = await listIds()
  const storedAfterRemove = await storedSavedIds()
  const originalPost = await storedPost('post-2')
  check(
    'Remove drops the bookmark, updates the list/count, and keeps the original post',
    removed &&
      JSON.stringify(afterRemoveIds) === JSON.stringify(['post-1', 'post-3']) &&
      (await savedCount()) === '2' &&
      !storedAfterRemove.includes('post-2') &&
      !originalPost?.deletedAt,
  )
  check(
    'Remove shows an honest status message and never deletes the post',
    (await bodyText()).includes('মূল পোস্ট অপরিবর্তিত আছে') &&
      Boolean(originalPost?.title),
  )

  // ══ Feed + Dashboard synchronization ══════════════════════════════════
  // Deep-link the post so pagination cannot hide its card from the probe.
  await page.goto(`${BASE}/feed?post=post-2`, { waitUntil: 'networkidle2' })
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll('article')].some((article) =>
        (article.textContent ?? '').includes('সপ্তাহের টার্গেট'),
      ),
    { timeout: 10000 },
  )
  await pause(400)
  const feedSavedState = await page.evaluate(() => {
    const card = [...document.querySelectorAll('article')].find((article) =>
      (article.textContent ?? '').includes('সপ্তাহের টার্গেট'),
    )
    const button = [...(card?.querySelectorAll('button') ?? [])].find((item) =>
      (item.textContent ?? '').includes('Save'),
    )
    return button?.getAttribute('aria-pressed') ?? null
  })
  check('Feed save indicator reflects the removal', feedSavedState === 'false')

  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle2' })
  await page.waitForFunction(
    () => Boolean(document.querySelector('section[aria-labelledby="stats-title"]')),
    { timeout: 15000 },
  )
  await pause(300)
  const dashboard = await dashboardSaved()
  check(
    'Dashboard Saved Posts count and shortcut use the same authorised data',
    dashboard.value === '2' && dashboard.href === '/saved',
  )

  // ══ Responsive layout ═════════════════════════════════════════════════
  console.log('== responsive ==')
  await gotoSaved()
  for (const [label, width, height] of [
    ['mobile', 390, 844],
    ['tablet', 768, 1024],
    ['desktop', 1280, 800],
  ]) {
    await page.setViewport({ width, height })
    await pause(250)
    const layout = await page.evaluate(() => {
      const search = document.querySelector('#saved-search')
      const category = document.querySelector('#saved-category')
      return {
        overflow:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth + 1,
        searchVisible: Boolean(search && search.getBoundingClientRect().width > 0),
        categoryVisible: Boolean(
          category && category.getBoundingClientRect().width > 0,
        ),
      }
    })
    check(
      `${label} layout keeps search/filters usable without horizontal overflow`,
      !layout.overflow && layout.searchVisible && layout.categoryVisible,
    )
  }
  await page.setViewport({ width: 1280, height: 800 })

  // ══ Inaccessible-only + no-saves empty states ═════════════════════════
  await setSavedIds(['post-9'])
  await gotoSaved()
  check(
    'inaccessible-only collection shows a safe placeholder without leaking content',
    (await savedCount()) === '0' &&
      (await bodyText()).includes('No saved posts are currently available.') &&
      !(await bodyText()).includes('অ্যাডমিন নোটিশ'),
  )

  await setSavedIds([])
  await gotoSaved()
  check(
    'empty saved collection shows the honest empty state and feed action',
    (await savedCount()) === '0' &&
      (await bodyText()).includes('No saved posts yet.') &&
      Boolean(
        await page.evaluate(
          () =>
            document
              .querySelector('[data-testid="saved-empty-feed-link"]')
              ?.textContent?.includes('Go to Feed') ?? false,
        ),
      ),
  )

  // ══ Paid Student lane — entitlement re-check ══════════════════════════
  console.log('== paid student lane ==')
  await clearSession()
  await login('student@besttimelearn.com', 'Student@12345')
  await setSavedIds(FIXTURE)
  await gotoSaved()
  const studentText = await listText()
  check(
    'Paid Student sees the paid_students saved post but not private user/admin saves',
    (await savedCount()) === '3' &&
      studentText.includes('পেইড স্টুডেন্টদের জন্য') &&
      !studentText.includes('সপ্তাহের টার্গেট') &&
      !studentText.includes('অ্যাডমিন নোটিশ'),
  )

  // ══ Admin lane — admin-only saved content is authorised ═══════════════
  console.log('== admin lane ==')
  await clearSession()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await setSavedIds(FIXTURE)
  await gotoSaved()
  check(
    'Admin sees all 5 authorised fixture saves (including admin-only)',
    (await savedCount()) === '5' &&
      (await listText()).includes('অ্যাডমিন নোটিশ') &&
      (await listText()).includes('পেইড স্টুডেন্টদের জন্য'),
  )

  // ══ Load More across a collection larger than PAGE_SIZE ════════════════
  const ALL_SEED_POSTS = Array.from({ length: 14 }, (_, index) => `post-${index + 1}`)
  await setSavedIds(ALL_SEED_POSTS)
  await gotoSaved()
  const adminTotal = Number(await savedCount())
  const firstPage = (await listIds()).length
  let loadMoreRounds = 0
  while (loadMoreRounds < 5) {
    const clicked = await clickButtonByText('Load more saved posts')
    if (!clicked) break
    await pause(220)
    loadMoreRounds += 1
  }
  const finalPage = (await listIds()).length
  check(
    'Load More pages through a saved collection larger than PAGE_SIZE',
    adminTotal > 6 && firstPage === 6 && finalPage === adminTotal,
  )

  // ══ Auth guard ════════════════════════════════════════════════════════
  console.log('== auth guard ==')
  await clearSession()
  await page.goto(`${BASE}/saved`, { waitUntil: 'networkidle2' })
  await page.waitForFunction(() => location.pathname === '/login', { timeout: 10000 })
  check('direct /saved access requires a signed-in session', true)

  // ══ Zero console errors ═══════════════════════════════════════════════
  check('no console errors across the whole pass', consoleErrors.length === 0)
  if (consoleErrors.length) console.log('console errors:', consoleErrors)
} catch (error) {
  console.error('FATAL:', error)
  check('fatal error (see log)', false)
} finally {
  try {
    await page.evaluate((saved) => {
      window.localStorage.clear()
      for (const [key, value] of Object.entries(saved)) {
        if (value !== null) window.localStorage.setItem(key, value)
      }
    }, snapshot)
  } catch (error) {
    console.error('restore failed:', error)
  }
  await browser.close()
}

const passed = results.filter(([, ok]) => ok).length
console.log(`\n${passed}/${results.length} checks passed`)
process.exitCode = passed === results.length ? 0 : 1
