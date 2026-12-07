// Smoke test: 15_Student_Dashboard.md Part 6 — Activity Timeline.
//
// Covers:
//   • owner-scoped history only (another user's events never render)
//   • supported event types: posts, comments/replies, reactions, saves, account
//   • search (accessible titles only), type filter, date filter, sort
//   • custom date-range validation and Clear Filters
//   • real pagination (Load More) beyond PAGE_SIZE
//   • related-content authorization: restricted/deleted/missing targets are
//     never titled or linked, and stored private titles never leak
//   • details dialog, quick-action navigation, auth guard
//   • responsive layout with no horizontal overflow
//
// Deterministic fixtures are injected into `btl.security-events` after login;
// the page is then reloaded so the store parses the fresh snapshot. The whole
// btl.* localStorage is snapshotted and restored in `finally`.
//
// Usage: dev server on :5173, then `node scripts/smoke-dashboard-part6.mjs`
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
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
      el.dispatchEvent(new Event('change', { bubbles: true }))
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
const rowCount = () => page.$$eval('[data-activity-id]', (rows) => rows.length)
const rowById = (id) =>
  page.evaluate((activityId) => {
    const row = document.querySelector(
      `[data-activity-id="${CSS.escape(activityId)}"]`,
    )
    if (!row) return null
    return {
      text: row.innerText,
      hrefs: [...row.querySelectorAll('a')].map((a) => a.getAttribute('href')),
      category: row.getAttribute('data-activity-category'),
    }
  }, id)
const clickButtonText = (label) =>
  page.evaluate((text) => {
    const button = [...document.querySelectorAll('button')].find((node) =>
      (node.textContent ?? '').includes(text),
    )
    button?.click()
    return Boolean(button)
  }, label)
const waitForPage = async () => {
  await page.waitForFunction(
    () => {
      const total = document.querySelector(
        '[data-testid="activity-summary-total"]',
      )
      return Boolean(total && total.textContent && total.textContent.trim() !== '…')
    },
    { timeout: 15000 },
  )
  await pause(250)
}

const todayInput = () => {
  const date = new Date()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

let snapshot = null
let fixtureEvents = null

try {
  console.log('== login as paid student ==')
  await login('student@besttimelearn.com', 'Student@12345')

  snapshot = await page.evaluate(() => {
    const entries = {}
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)
      if (key && key.startsWith('btl.')) {
        entries[key] = window.localStorage.getItem(key)
      }
    }
    return entries
  })

  const postTitle = await page.evaluate(() => {
    const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
    return posts.find((post) => post.id === 'post-3')?.title ?? ''
  })
  check('seed post-3 title is readable for the search assertion', postTitle.length > 3)

  fixtureEvents = await page.evaluate(() => {
    const now = Date.now()
    const minutesAgo = (m) => new Date(now - m * 60_000).toISOString()
    const daysAgo = (d) => new Date(now - d * 86_400_000).toISOString()
    const base = {
      actorName: 'Santun Ray',
      tone: 'info',
      targetName: 'TOP-SECRET-PRIVATE-TITLE must never render',
    }
    const rows = [
      { ...base, id: 'p6-visible', action: 'reaction_added', detail: 'reaction on post post-3', actorId: 'usr-student', targetId: 'post-3', createdAt: minutesAgo(1) },
      { ...base, id: 'p6-comment-reaction', action: 'reaction_added', detail: 'none → heart on comment p6-comment-target', actorId: 'usr-student', targetId: 'p6-comment-target', targetName: 'COMMENT-EXCERPT-MUST-NOT-RENDER', createdAt: minutesAgo(0.5) },
      { ...base, id: 'p6-save', action: 'post_saved', detail: 'post post-3', actorId: 'usr-student', targetId: 'post-3', createdAt: minutesAgo(2) },
      { ...base, id: 'p6-unsave', action: 'post_unsaved', detail: 'post post-3', actorId: 'usr-student', targetId: 'post-3', createdAt: minutesAgo(3) },
      { ...base, id: 'p6-comment', action: 'comment_created', detail: 'comment p6-comment-id on post post-3', actorId: 'usr-student', targetId: 'post-3', createdAt: minutesAgo(4) },
      { ...base, id: 'p6-reply', action: 'comment_created', detail: 'comment p6-reply-id on post post-3 (reply to p6-comment-id)', actorId: 'usr-student', targetId: 'post-3', createdAt: minutesAgo(5) },
      { ...base, id: 'p6-edit', action: 'post_edited', detail: 'post post-1 edited', actorId: 'usr-student', targetId: 'post-1', createdAt: minutesAgo(6) },
      { ...base, id: 'p6-delete', action: 'delete_post', detail: 'post post-13', actorId: 'usr-student', targetId: 'post-13', createdAt: minutesAgo(7) },
      { ...base, id: 'p6-archive', action: 'archive_post', detail: 'post post-1', actorId: 'usr-student', targetId: 'post-1', createdAt: minutesAgo(8) },
      { ...base, id: 'p6-restricted', action: 'comment_created', detail: 'comment p6-secret on post post-14', actorId: 'usr-student', targetId: 'post-14', createdAt: minutesAgo(9) },
      { ...base, id: 'p6-missing', action: 'reaction_removed', detail: 'reaction removed on post post-missing', actorId: 'usr-student', targetId: 'post-missing', createdAt: minutesAgo(10) },
      { ...base, id: 'p6-other', action: 'post_created', detail: 'other user post-3', actorId: 'usr-admin', targetId: 'post-3', createdAt: minutesAgo(11) },
      { ...base, id: 'p6-account', action: 'profile_updated', detail: 'profile name updated', actorId: 'usr-student', createdAt: minutesAgo(12) },
      { ...base, id: 'p6-internal', action: 'rate_limited', detail: 'internal security event', actorId: 'usr-student', tone: 'warning', createdAt: minutesAgo(13) },
      { ...base, id: 'p6-old', action: 'profile_updated', detail: 'old account event', actorId: 'usr-student', createdAt: daysAgo(40) },
    ]
    for (let index = 1; index <= 5; index += 1) {
      rows.push({
        ...base,
        id: `p6-filler-${index}`,
        action: 'reaction_changed',
        detail: `reaction changed on post post-3 #${index}`,
        actorId: 'usr-student',
        targetId: 'post-3',
        createdAt: minutesAgo(20 + index),
      })
    }
    // A real comment row so a genuine comment-reaction event can resolve to
    // its parent post. Only id/postId are needed by the timeline resolver.
    const comments = JSON.parse(
      window.localStorage.getItem('btl.comments') ?? '[]',
    ).filter((comment) => comment.id !== 'p6-comment-target')
    comments.push({
      id: 'p6-comment-target',
      postId: 'post-3',
      authorId: 'usr-student',
      authorName: 'Santun Ray',
      body: 'Comment used only by the Part 6 smoke fixture.',
      status: 'visible',
      createdAt: new Date(now - 2 * 60_000).toISOString(),
    })
    window.localStorage.setItem('btl.comments', JSON.stringify(comments))

    const existing = JSON.parse(
      window.localStorage.getItem('btl.security-events') ?? '[]',
    )
    const merged = [...rows, ...existing]
    window.localStorage.setItem('btl.security-events', JSON.stringify(merged))
    return merged
  })

  await page.goto(BASE + '/activity', { waitUntil: 'networkidle2' })
  await waitForPage()

  let text = await body()
  check('Activity Timeline renders for the signed-in user', text.includes('Activity Timeline'))
  check('restricted activity is visible as a row', Boolean(await rowById('p6-restricted')))
  check('another user\'s event is not rendered', (await rowById('p6-other')) === null)
  check('internal security events are not rendered as activity', (await rowById('p6-internal')) === null)

  // ── Search ──────────────────────────────────────────────────────────────
  await setReactInput('input[aria-label="Search activity"]', postTitle)
  await pause(350)
  text = await body()
  check('search matches the live, authorized post title', text.includes(postTitle))
  check('restricted stored title never appears in search results', !text.includes('TOP-SECRET-PRIVATE-TITLE'))

  await setReactInput('input[aria-label="Search activity"]', 'zzz-no-match-zzz')
  await pause(300)
  text = await body()
  check('explicit no-result state is shown', text.includes('No activity matches your search or filters.'))
  check('no-result state offers a filter reset', Boolean(await page.$('[data-testid="activity-no-results"] button')))
  await clickButtonText('Clear filters')
  await pause(350)

  // ── Type filters ────────────────────────────────────────────────────────
  // DOM clicks avoid the sticky app header intercepting the coordinate click.
  const clickSelector = (selector) =>
    page.$eval(selector, (element) => element.click())

  await clickSelector('[data-filter="saved"]')
  await pause(300)
  const savedCategories = await page.$$eval('[data-activity-category]', (rows) =>
    rows.map((row) => row.getAttribute('data-activity-category')),
  )
  check('saved filter keeps only saved-post activity', savedCategories.length > 0 && savedCategories.every((value) => value === 'saved'))
  text = await body()
  check('saved filter includes save and unsave events', text.includes('You saved a post') && text.includes('You removed a saved post'))

  await clickSelector('[data-filter="comment"]')
  await pause(300)
  text = await body()
  check('comment filter includes the one-level reply label', text.includes('You replied to a discussion'))
  const commentCategories = await page.$$eval('[data-activity-category]', (rows) =>
    rows.map((row) => row.getAttribute('data-activity-category')),
  )
  check('comment filter excludes other categories', commentCategories.every((value) => value === 'comment'))
  await clickSelector('[data-filter="all"]')
  await pause(300)

  // ── Date filter + validation ────────────────────────────────────────────
  await page.select('select[aria-label="Filter activity by date range"]', '30')
  await pause(300)
  check('last-30-days filter excludes the 40-day-old event', (await rowById('p6-old')) === null)
  await page.select('select[aria-label="Filter activity by date range"]', 'all')
  await pause(300)
  check('all-time filter includes the old event after Load More', Boolean(await clickButtonText('Load more activity')))
  await pause(350)
  check('old event is reachable in all-time history', Boolean(await rowById('p6-old')))
  await clickButtonText('Clear filters')
  await pause(300)

  await page.select('select[aria-label="Filter activity by date range"]', 'custom')
  await pause(300)
  text = await body()
  check('custom range requires both dates', text.includes('Choose both a start date and an end date.'))
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowValue = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`
  await setReactInput('input[aria-label="Activity start date"]', tomorrowValue)
  await setReactInput('input[aria-label="Activity end date"]', todayInput())
  await pause(300)
  text = await body()
  check('custom range rejects a start date after the end date', text.includes('The start date must be on or before the end date.'))
  await setReactInput('input[aria-label="Activity start date"]', todayInput())
  await pause(300)
  text = await body()
  check('valid custom range clears the validation message', !text.includes('The start date must be on or before the end date.'))
  await clickButtonText('Clear filters')
  await pause(300)

  // ── Sorting ─────────────────────────────────────────────────────────────
  const orderOf = (id) =>
    page.evaluate((activityId) => {
      const rows = [...document.querySelectorAll('[data-activity-id]')]
      return rows.findIndex(
        (row) => row.getAttribute('data-activity-id') === activityId,
      )
    }, id)
  await page.select('select[aria-label="Sort activity"]', 'oldest')
  await pause(350)
  check(
    'oldest-first puts the older event above the newer one',
    (await orderOf('p6-restricted')) < (await orderOf('p6-archive')),
  )
  await page.select('select[aria-label="Sort activity"]', 'newest')
  await pause(350)
  check(
    'newest-first puts the newer event above the older one',
    (await orderOf('p6-archive')) < (await orderOf('p6-restricted')),
  )

  // ── Pagination ──────────────────────────────────────────────────────────
  await page.select('select[aria-label="Sort activity"]', 'newest')
  await clickButtonText('Clear filters')
  await pause(350)
  check('first page shows exactly 10 activity rows', (await rowCount()) === 10)
  text = await body()
  check('Load More exposes additional history honestly', text.includes('Load more activity'))
  await clickButtonText('Load more activity')
  await pause(350)
  check('Load More appends more activity rows', (await rowCount()) > 10)
  const totalText = await page.$eval(
    '[data-testid="activity-summary-total"]',
    (element) => element.textContent?.trim() ?? '',
  )
  check('summary counts only the signed-in user activity', totalText === '18')

  // ── Related-content authorization ───────────────────────────────────────
  const restrictedRow = await rowById('p6-restricted')
  check('restricted target row never renders the stored private title', Boolean(restrictedRow) && !restrictedRow.text.includes('TOP-SECRET-PRIVATE-TITLE'))
  check('restricted target row has no dead link', Boolean(restrictedRow) && restrictedRow.hrefs.length === 0)
  check('restricted target row explains the missing access', Boolean(restrictedRow) && restrictedRow.text.includes('not available to you anymore'))
  check('private title is absent from the whole page', !(await body()).includes('TOP-SECRET-PRIVATE-TITLE'))

  const missingRow = await rowById('p6-missing')
  check('missing target row has no dead link', Boolean(missingRow) && missingRow.hrefs.length === 0)
  check('missing target row states unavailability', Boolean(missingRow) && missingRow.text.includes('no longer available'))

  const accountRow = await rowById('p6-account')
  check('account activity has no related post link', Boolean(accountRow) && accountRow.hrefs.length === 0)
  check('account activity is described as private to the owner', Boolean(accountRow) && accountRow.text.includes('visible only to you'))

  const visibleRow = await rowById('p6-visible')
  check('authorized activity links to the real post', Boolean(visibleRow) && visibleRow.hrefs.includes('/feed?post=post-3'))

  const commentReactionRow = await rowById('p6-comment-reaction')
  check('comment reaction links to its parent post', Boolean(commentReactionRow) && commentReactionRow.hrefs.includes('/feed?post=post-3'))
  check('comment reaction never renders the stored comment excerpt', Boolean(commentReactionRow) && !commentReactionRow.text.includes('COMMENT-EXCERPT-MUST-NOT-RENDER'))
  check('comment reaction uses the comment-specific label', Boolean(commentReactionRow) && commentReactionRow.text.includes('You reacted to a comment'))

  // Deleted post: re-resolution must drop the title and link.
  await page.evaluate(() => {
    const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
    const next = posts.map((post) =>
      post.id === 'post-13'
        ? { ...post, deletedAt: new Date().toISOString() }
        : post,
    )
    window.localStorage.setItem('btl.posts', JSON.stringify(next))
  })
  await page.reload({ waitUntil: 'networkidle2' })
  await waitForPage()
  const deletedRow = await rowById('p6-delete')
  check('deleted target row has no dead link', Boolean(deletedRow) && deletedRow.hrefs.length === 0)
  check('deleted target row states the deletion', Boolean(deletedRow) && deletedRow.text.includes('was deleted'))

  // ── Details dialog ──────────────────────────────────────────────────────
  await page.evaluate(() => {
    const row = document.querySelector('[data-activity-id="p6-restricted"]')
    const button = [...(row?.querySelectorAll('button') ?? [])].find((node) =>
      (node.textContent ?? '').includes('View details'),
    )
    button?.click()
  })
  await pause(350)
  const dialogText = await page.evaluate(
    () => document.querySelector('[data-testid="activity-details"]')?.innerText ?? '',
  )
  check('details dialog opens with the event label', dialogText.includes('You commented on a post'))
  check('details dialog hides the restricted title', dialogText.length > 0 && !dialogText.includes('TOP-SECRET-PRIVATE-TITLE'))
  await page.evaluate(() => {
    const close = [...document.querySelectorAll('button')].find(
      (node) => (node.textContent ?? '').trim() === 'Close',
    )
    close?.click()
  })

  // ── Dashboard integration + navigation ──────────────────────────────────
  await page.goto(BASE + '/dashboard', { waitUntil: 'networkidle2' })
  await pause(600)
  const dashboardLink = await page.evaluate(() => {
    const link = [...document.querySelectorAll('a')].find((node) =>
      (node.textContent ?? '').includes('Activity Timeline'),
    )
    return link?.getAttribute('href') ?? null
  })
  check('Dashboard exposes a working Activity Timeline quick action', dashboardLink === '/activity')

  // ── Responsive layout ───────────────────────────────────────────────────
  for (const width of [240, 375, 768, 1280]) {
    await page.setViewport({ width, height: 900 })
    await page.goto(BASE + '/activity', { waitUntil: 'networkidle2' })
    await waitForPage()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    check(`activity layout has no horizontal overflow at ${width}px`, overflow <= 1)
  }
  await page.setViewport({ width: 1440, height: 1000 })

  // ── Empty state ─────────────────────────────────────────────────────────
  await page.evaluate(() => window.localStorage.setItem('btl.security-events', '[]'))
  await page.goto(BASE + '/activity', { waitUntil: 'networkidle2' })
  await waitForPage()
  text = await body()
  check('empty history shows the explicit empty state', text.includes('No activity yet.'))
  check('empty state links back to the feed', Boolean(await page.$('a[href="/feed"]')))
  await page.evaluate((events) => {
    window.localStorage.setItem('btl.security-events', JSON.stringify(events))
  }, fixtureEvents)

  // ── Auth guard ──────────────────────────────────────────────────────────
  await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  await page.goto(BASE + '/activity', { waitUntil: 'networkidle2' })
  await page.waitForFunction(() => location.pathname === '/login', { timeout: 15000 })
  check('/activity redirects to /login without a session', page.url().includes('/login'))

  // ── Restore the demo localStorage snapshot ──────────────────────────────
  await page.evaluate((entries) => {
    for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
      const key = window.localStorage.key(index)
      if (key && key.startsWith('btl.')) window.localStorage.removeItem(key)
    }
    for (const [key, value] of Object.entries(entries)) {
      if (value !== null) window.localStorage.setItem(key, value)
    }
  }, snapshot)

  check('no console errors', consoleErrors.length === 0)
  if (consoleErrors.length > 0) console.log('console errors:', consoleErrors)
} catch (error) {
  console.error('FATAL:', error)
  check('fatal error', false)
} finally {
  if (snapshot) {
    try {
      await page.evaluate((entries) => {
        for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
          const key = window.localStorage.key(index)
          if (key && key.startsWith('btl.')) window.localStorage.removeItem(key)
        }
        for (const [key, value] of Object.entries(entries)) {
          if (value !== null) window.localStorage.setItem(key, value)
        }
      }, snapshot)
    } catch {
      /* page may be closed */
    }
  }
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(
  `\nPart 6 activity-timeline smoke: ${results.length - failed.length}/${results.length} PASS`,
)
if (failed.length) {
  console.log('failed:', failed.map(([name]) => name).join(' | '))
  process.exitCode = 1
}
