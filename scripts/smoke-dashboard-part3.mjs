// Smoke test: 15_Student_Dashboard.md — Part 3 (My Posts / Search / Filters /
// Sorting / Edit / Delete / Status & Visibility management).
//
// Verifies against the demo build:
//   • the page is owner-scoped — another author's post never appears, even by
//     search, and direct URL access is auth-guarded
//   • status and visibility are shown as separate concepts
//   • stats come from the real store and are visibility-checked
//   • search / status / visibility / category / sort / clear-filters work
//   • clicks on a stat card apply the matching status filter
//   • delete requires the confirmation modal, then soft-deletes, updates counts
//     and is reflected on the dashboard
//   • Load More paginates the owner list (admin has 7 seeded posts)
//   • mobile / tablet layouts do not introduce horizontal overflow
//
// Usage: dev server on :5173, then `node scripts/smoke-dashboard-part3.mjs`
// Override target with BTL_SMOKE_BASE (default http://localhost:5173).
// The test snapshots the whole `btl.*` localStorage and restores it in
// `finally`, so the demo seed survives the run.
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

const gotoMyPosts = async () => {
  await page.goto(`${BASE}/my-posts`, { waitUntil: 'networkidle2' })
  await page.waitForFunction(
    () =>
      Boolean(
        document.querySelector('section[aria-labelledby="my-posts-stats-title"]') &&
          document.querySelector('section[aria-labelledby="my-posts-list-title"]'),
      ),
    { timeout: 15000 },
  )
  await pause(300)
}

const bodyText = () => page.evaluate(() => document.body.innerText)
const listText = () =>
  page.evaluate(
    () => document.querySelector('[data-testid="my-posts-list"]')?.innerText ?? '',
  )
const listIds = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="my-posts-list"] [data-post-id]')].map(
      (element) => element.getAttribute('data-post-id'),
    ),
  )

const stat = (label) =>
  page.evaluate((wantedLabel) => {
    const section = document.querySelector(
      'section[aria-labelledby="my-posts-stats-title"]',
    )
    if (!section) return null
    const rows = [...section.querySelectorAll('li')]
    const row =
      rows.find((item) => item.innerText.split('\n').includes(wantedLabel)) ??
      rows.find((item) => (item.textContent ?? '').includes(wantedLabel))
    if (!row) return null
    return {
      value: row.querySelector('.text-2xl')?.textContent?.trim() ?? null,
      href: row.querySelector('a')?.getAttribute('href') ?? null,
      pressed: row.querySelector('button')?.getAttribute('aria-pressed') ?? null,
      text: row.innerText,
    }
  }, label)

const setSelect = async (selector, value) => {
  const selected = await page.select(selector, value)
  await pause(180)
  return selected
}

const clickButtonByText = async (text) =>
  page.evaluate((wanted) => {
    const button = [...document.querySelectorAll('button')].find(
      (item) =>
        !item.disabled && (item.textContent ?? '').toLowerCase().includes(wanted.toLowerCase()),
    )
    if (!button) return false
    button.click()
    return true
  }, text)

const postLinks = (postId) =>
  page.evaluate((id) => {
    const root = document.querySelector(`[data-testid="my-post-${id}"]`)
    if (!root) return null
    return [...root.querySelectorAll('a')]
      .map((anchor) => anchor.getAttribute('href'))
      .filter(Boolean)
  }, postId)

const openPostMenuAction = async (postId, label) => {
  const opened = await page.evaluate((id) => {
    const root = document.querySelector(`[data-testid="my-post-${id}"]`)
    const button = root?.querySelector('button[aria-label="আরও বিকল্প"]')
    if (!button) return false
    button.click()
    return true
  }, postId)
  if (!opened) return false
  await pause(120)
  return page.evaluate(
    (id, actionLabel) => {
      const root = document.querySelector(`[data-testid="my-post-${id}"]`)
      const item = [...(root?.querySelectorAll('[role="menuitem"]') ?? [])].find((button) =>
        (button.textContent ?? '').includes(actionLabel),
      )
      if (!item) return false
      item.click()
      return true
    },
    postId,
    label,
  )
}

// ── Snapshot (restored in finally, whatever happens) ───────────────────────
await page.goto(`${BASE}/feed`, { waitUntil: 'networkidle2' }).catch(() => {})
await pause(500)
const snapshot = await page.evaluate(() =>
  Object.fromEntries(
    Object.keys(window.localStorage).map((key) => [key, window.localStorage.getItem(key)]),
  ),
)

try {
  // ══ General User lane — counts, search, filters, sort, edit links ═══════
  console.log('== general user lane ==')
  await clearSession()
  await login('user@besttimelearn.com', 'User@12345')
  await gotoMyPosts()

  const headerText = await bodyText()
  check(
    'My Posts header and honest status/ownership copy render',
    headerText.includes('My Posts') &&
      headerText.toLowerCase().includes('published ≠ public') &&
      headerText.includes('Ownership, visibility') &&
      headerText.includes('Search & Filters'),
  )

  const total = await stat('Total Posts')
  const published = await stat('Published')
  const archived = await stat('Archived')
  const scheduled = await stat('Scheduled')
  const drafts = await stat('Drafts')
  check('General User total = 3 owned/visible posts', total?.value === '3')
  check('General User published = 2', published?.value === '2')
  check('General User archived = 1', archived?.value === '1')
  check('General User scheduled = 0 (zero is numeric, not "—")', scheduled?.value === '0')
  check(
    'Drafts tile links to the separate drafts module and is numeric',
    drafts?.href === '/drafts' && drafts?.value !== null && /^\d+$/.test(drafts.value),
  )

  const initialIds = await listIds()
  check(
    'owner list contains exactly the general user posts',
    initialIds.length === 3 &&
      ['post-2', 'post-5', 'post-8'].every((id) => initialIds.includes(id)),
  )
  check(
    'another author post is not listed',
    !(await listText()).includes('নতুন ফিচার: Rich Text Editor'),
  )
  check(
    'status and visibility are separate labels (published + private)',
    (await page.evaluate(
      () =>
        document.querySelector('[data-testid="my-post-post-2"]')?.parentElement?.innerText ??
        '',
    )).includes('Published') &&
      (await page.evaluate(
        () =>
          document.querySelector('[data-testid="my-post-post-2"]')?.innerText ?? '',
      )).includes('Private'),
  )

  await clickButtonByText('Archived')
  await pause(180)
  check(
    'clicking the Archived stat applies the status filter',
    JSON.stringify(await listIds()) === JSON.stringify(['post-5']) &&
      (await stat('Archived'))?.pressed === 'true',
  )
  await clickButtonByText('Clear filters')
  await pause(180)
  check('Clear filters restores all 3 posts', (await listIds()).length === 3)

  await setReactInput('#my-posts-search', 'Knapsack')
  await pause(200)
  check(
    'search finds the post whose body mentions Knapsack',
    JSON.stringify(await listIds()) === JSON.stringify(['post-5']),
  )
  const searchBody = (await bodyText()).toLowerCase()
  check(
    'active search is identified by a removable filter chip',
    searchBody.includes('active:') && searchBody.includes('search: “knapsack”'),
  )

  await setReactInput('#my-posts-search', 'Rich Text')
  await pause(200)
  check(
    'search cannot leak another author post',
    (await listIds()).length === 0 &&
      (await bodyText()).includes('No posts match your search.') &&
      !(await listText()).includes('নতুন ফিচার: Rich Text Editor'),
  )

  await clickButtonByText('Clear filters')
  await pause(180)
  await setSelect('#my-posts-visibility', 'private')
  check(
    'visibility filter isolates the private post',
    JSON.stringify(await listIds()) === JSON.stringify(['post-2']),
  )

  await clickButtonByText('Clear filters')
  await pause(180)
  await setSelect('#my-posts-category', 'Dynamic Programming')
  check(
    'category filter isolates the DP post',
    JSON.stringify(await listIds()) === JSON.stringify(['post-5']),
  )

  await clickButtonByText('Clear filters')
  await pause(180)
  await setSelect('#my-posts-sort', 'oldest')
  check(
    'oldest-first sorting uses the real createdAt order',
    JSON.stringify(await listIds()) === JSON.stringify(['post-8', 'post-5', 'post-2']),
  )

  await clickButtonByText('Clear filters')
  await pause(180)
  const links = await postLinks('post-2')
  check(
    'View and Edit links use the existing feed + composer ownership flows',
    Boolean(
      links &&
        links.includes('/feed?post=post-2') &&
        links.includes('/create?edit=post-2'),
    ),
  )

  await page.goto(`${BASE}/create?edit=post-1`, { waitUntil: 'networkidle2' })
  await pause(600)
  check(
    'changing the edit URL to another owner shows the permission state',
    (await bodyText()).includes('এই পোস্ট এডিট করার অনুমতি নেই'),
  )
  await gotoMyPosts()

  // ══ Status transition — archive / unarchive ═════════════════════════════
  const archiveOpened = await openPostMenuAction('post-2', 'Archive করুন')
  await pause(220)
  const archivedState = await page.evaluate(() => {
    const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
    return Boolean(posts.find((post) => post.id === 'post-2')?.isArchived)
  })
  check(
    'Archive transitions the real post field and refreshes the status counts',
    archiveOpened && archivedState && (await stat('Archived'))?.value === '2',
  )

  const unarchiveOpened = await openPostMenuAction('post-2', 'Archive থেকে ফেরত')
  await pause(220)
  const unarchivedState = await page.evaluate(() => {
    const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
    return !posts.find((post) => post.id === 'post-2')?.isArchived
  })
  check(
    'Archive থেকে ফেরত restores the published/private state',
    unarchiveOpened && unarchivedState && (await stat('Archived'))?.value === '1',
  )

  // ══ Delete — confirmation required, soft delete, counts refresh ═════════
  console.log('== delete flow ==')
  const opened = await openPostMenuAction('post-8', 'Delete')
  await pause(180)
  const modalVisible = await page.evaluate(() =>
    [...document.querySelectorAll('[role="dialog"]')].some((dialog) =>
      (dialog.textContent ?? '').includes('Delete this post?'),
    ),
  )
  const notDeletedYet = await page.evaluate(() => {
    const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
    return !posts.find((post) => post.id === 'post-8')?.deletedAt
  })
  check(
    'Delete opens a confirmation modal before touching the store',
    opened && modalVisible && notDeletedYet,
  )

  await page.click('[data-testid="confirm-delete-post"]')
  await page.waitForFunction(
    () => !document.querySelector('[data-testid="my-post-post-8"]'),
    { timeout: 5000 },
  )
  await pause(200)

  const softDeleted = await page.evaluate(() => {
    const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
    return Boolean(posts.find((post) => post.id === 'post-8')?.deletedAt)
  })
  const totalAfter = await stat('Total Posts')
  const publishedAfter = await stat('Published')
  check('confirmed delete soft-deletes the post in the store', softDeleted)
  check('deleted post leaves the active list', (await listIds()).length === 2)
  check(
    'statistics refresh after delete (3 → 2 total, 2 → 1 published)',
    totalAfter?.value === '2' && publishedAfter?.value === '1',
  )

  // ══ Dashboard integration ══════════════════════════════════════════════
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle2' })
  await page.waitForFunction(
    () => Boolean(document.querySelector('section[aria-labelledby="stats-title"]')),
    { timeout: 15000 },
  )
  await pause(300)
  const dashboardMyPosts = await page.evaluate(() => {
    const section = document.querySelector('section[aria-labelledby="stats-title"]')
    const row = [...(section?.querySelectorAll('li') ?? [])].find((item) =>
      (item.textContent ?? '').includes('My Posts'),
    )
    const quick = document.querySelector(
      'section[aria-labelledby="quick-actions-title"]',
    )
    const quickTile = [...(quick?.querySelectorAll('li') ?? [])].find((item) =>
      (item.textContent ?? '').includes('View My Posts'),
    )
    return {
      value: row?.querySelector('.text-2xl')?.textContent?.trim() ?? null,
      href: row?.querySelector('a')?.getAttribute('href') ?? null,
      quickHref: quickTile?.querySelector('a')?.getAttribute('href') ?? null,
    }
  })
  check(
    'dashboard My Posts stat points to /my-posts and reflects the delete',
    dashboardMyPosts.value === '2' && dashboardMyPosts.href === '/my-posts',
  )
  check(
    'dashboard View My Posts quick action opens /my-posts',
    dashboardMyPosts.quickHref === '/my-posts',
  )

  // ══ Responsive layout ══════════════════════════════════════════════════
  console.log('== responsive ==')
  await gotoMyPosts()
  for (const [label, width, height] of [
    ['mobile', 390, 844],
    ['tablet', 768, 1024],
    ['desktop', 1280, 800],
  ]) {
    await page.setViewport({ width, height })
    await pause(250)
    const layout = await page.evaluate(() => {
      const search = document.querySelector('#my-posts-search')
      const status = document.querySelector('#my-posts-status')
      return {
        overflow:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth + 1,
        searchVisible: Boolean(search && search.getBoundingClientRect().width > 0),
        statusVisible: Boolean(status && status.getBoundingClientRect().width > 0),
      }
    })
    check(
      `${label} layout keeps search/status usable without horizontal overflow`,
      !layout.overflow && layout.searchVisible && layout.statusVisible,
    )
  }
  await page.setViewport({ width: 1280, height: 800 })

  // ══ Paid Student lane ══════════════════════════════════════════════════
  console.log('== paid student lane ==')
  await clearSession()
  await login('student@besttimelearn.com', 'Student@12345')
  await gotoMyPosts()
  const studentTotal = await stat('Total Posts')
  const studentPublished = await stat('Published')
  const studentIds = await listIds()
  check('Paid Student total = 4', studentTotal?.value === '4')
  check('Paid Student published = 4', studentPublished?.value === '4')
  check(
    'Paid Student list stays owner-scoped',
    studentIds.length === 4 &&
      studentIds.includes('post-13') &&
      !studentIds.includes('post-2') &&
      !(await listText()).includes('সপ্তাহের টার্গেট'),
  )

  // ══ Admin lane — scheduled badge + Load More pagination ════════════════
  console.log('== admin lane ==')
  await clearSession()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await gotoMyPosts()
  const adminTotal = await stat('Total Posts')
  const adminScheduled = await stat('Scheduled')
  check('Admin total = 7 owned posts', adminTotal?.value === '7')
  check('Admin scheduled = 1', adminScheduled?.value === '1')
  check(
    'Admin list stays owner-scoped',
    !(await listText()).includes('সপ্তাহের টার্গেট') &&
      !(await listText()).includes('৫৬ প্র্যাকটিস প্রবলেম'),
  )

  const pageOneIds = await listIds()
  const loadMoreVisible = await page.evaluate(() =>
    [...document.querySelectorAll('button')].some((button) =>
      (button.textContent ?? '').includes('Load more posts'),
    ),
  )
  check(
    'initial page shows only PAGE_SIZE (6) of 7 posts with Load More',
    pageOneIds.length === 6 && loadMoreVisible,
  )
  const moreClicked = await clickButtonByText('Load more posts')
  await pause(250)
  const pageTwoIds = await listIds()
  check(
    'Load More fetches the next page and removes the button at the end',
    moreClicked &&
      pageTwoIds.length === 7 &&
      !(await page.evaluate(() =>
        [...document.querySelectorAll('button')].some((button) =>
          (button.textContent ?? '').includes('Load more posts'),
        ),
      )),
  )
  check(
    'scheduled status is visible on the real scheduled post',
    (await page.evaluate(
      () =>
        document.querySelector('[data-testid="my-post-post-12"]')?.parentElement?.innerText ??
        '',
    )).includes('Scheduled'),
  )

  // ══ Auth guard ═════════════════════════════════════════════════════════
  console.log('== auth guard ==')
  await clearSession()
  await page.goto(`${BASE}/my-posts`, { waitUntil: 'networkidle2' })
  await page.waitForFunction(() => location.pathname === '/login', { timeout: 10000 })
  check('direct /my-posts access requires a signed-in session', true)

  // ══ Zero console errors ════════════════════════════════════════════════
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
