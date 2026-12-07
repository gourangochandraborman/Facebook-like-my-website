// Smoke test: 15_Student_Dashboard.md — Part 2 (Overview / Stats / Quick Actions /
// Recent Activity / Recent Posts / Notification preview).
//
// Verifies real-data, per-user behaviour on the demo build:
//   • stats come from the store and are scoped to the signed-in user
//   • saved-post counts re-check canSeePost (invisible saves are not counted)
//   • unread + notification preview only include the recipient's own rows
//   • activity is whitelisted, 30-day scoped, and never leaks inaccessible
//     targets (no link, safe fallback detail)
//   • zero renders as "0" (never "—") for a successful load
//   • role-aware quick actions: Account Settings links to the live Part 7
//     surface; My Courses stays an honest disabled Coming Soon tile; Admin CMS
//     appears only for admin
//
// Usage: dev server on :5173, then `node scripts/smoke-dashboard-part2.mjs`
// Override target with BTL_SMOKE_BASE (default http://localhost:5173).
// The test snapshots the demo stores before seeding and restores them in
// `finally`, so the seed survives the run.
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? process.env.BASE_URL ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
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
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  await pause(400)
}

const gotoDashboard = async () => {
  await page.goto(BASE + '/dashboard', { waitUntil: 'networkidle2' })
  await page.waitForFunction(
    () => {
      const stats = document.querySelector('section[aria-labelledby="stats-title"]')
      return Boolean(stats && !stats.querySelector('.animate-pulse'))
    },
    { timeout: 15000 },
  )
  await pause(300)
}

const body = () => page.evaluate(() => document.body.innerText)

const stat = (label) =>
  page.evaluate((label) => {
    const section = document.querySelector('section[aria-labelledby="stats-title"]')
    if (!section) return null
    const row = [...section.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes(label),
    )
    if (!row) return null
    return {
      value: row.querySelector('.text-2xl')?.textContent?.trim() ?? null,
      href: row.querySelector('a')?.getAttribute('href') ?? null,
      text: row.innerText,
    }
  }, label)

const quickAction = (label) =>
  page.evaluate((label) => {
    const section = document.querySelector('section[aria-labelledby="quick-actions-title"]')
    if (!section) return null
    const tile = [...section.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes(label),
    )
    if (!tile) return null
    const disabled = tile.querySelector('[aria-disabled="true"]')
    return {
      href: tile.querySelector('a')?.getAttribute('href') ?? null,
      disabled: Boolean(disabled),
      text: tile.innerText,
    }
  }, label)

const sectionText = (labelledBy) =>
  page.evaluate((id) => {
    const section = document.querySelector(`section[aria-labelledby="${id}"]`)
    return section?.innerText ?? ''
  }, labelledBy)

const activityRow = (label) =>
  page.evaluate((label) => {
    const section = document.querySelector('#recent-activity')
    if (!section) return null
    const row = [...section.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes(label),
    )
    if (!row) return null
    return {
      href: row.querySelector('a')?.getAttribute('href') ?? null,
      text: row.innerText,
    }
  }, label)

const postRow = (title) =>
  page.evaluate((title) => {
    const section = document.querySelector('section[aria-labelledby="recent-posts-title"]')
    if (!section) return null
    const row = [...section.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes(title),
    )
    if (!row) return null
    return {
      href: row.querySelector('a')?.getAttribute('href') ?? null,
      editHref:
        [...row.querySelectorAll('a')]
          .map((a) => a.getAttribute('href'))
          .find((href) => href?.startsWith('/create?edit=')) ?? null,
      text: row.innerText,
    }
  }, title)

const notificationRow = (title) =>
  page.evaluate((title) => {
    const section = document.querySelector('section[aria-labelledby="notifications-title"]')
    if (!section) return null
    const row = [...section.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes(title),
    )
    if (!row) return null
    return {
      href: row.querySelector('a')?.getAttribute('href') ?? null,
      text: row.innerText,
    }
  }, title)

// ── Snapshot (restored in finally, whatever happens) ───────────────────────
let snapshot = null
try {
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' }).catch(() => {})
  snapshot = await page.evaluate(() => ({
    posts: window.localStorage.getItem('btl.posts'),
    notifications: window.localStorage.getItem('btl.notifications'),
    events: window.localStorage.getItem('btl.security-events'),
    saved: window.localStorage.getItem('btl.saved-post-ids'),
    session: window.localStorage.getItem('btl.session'),
    sessionId: window.localStorage.getItem('btl.session-id'),
  }))
} catch (error) {
  console.error('snapshot failed:', error)
  await browser.close()
  process.exit(1)
}

// ── Deterministic fixtures (restored in finally) ──────────────────────────
// Saved ids intentionally include content the learner cannot see (post-9 is
// admin_only); the dashboard must count 2, not 3. Other roles resolve the same
// ids through their own visibility matrix.
const SAVED_IDS = ['post-3', 'post-2', 'post-9']
const hoursAgo = (h) => new Date(Date.now() - h * 3_600_000).toISOString()
const minutesAgo = (m) => new Date(Date.now() - m * 60_000).toISOString()
const daysAgo = (d) => new Date(Date.now() - d * 86_400_000).toISOString()

await page.evaluate(
  (savedIds, events, extraNotification) => {
    window.localStorage.setItem('btl.saved-post-ids', JSON.stringify(savedIds))
    window.localStorage.setItem('btl.security-events', JSON.stringify(events))
    const notifications = JSON.parse(window.localStorage.getItem('btl.notifications') ?? '[]')
    window.localStorage.setItem(
      'btl.notifications',
      JSON.stringify([extraNotification, ...notifications]),
    )
  },
  SAVED_IDS,
  [
    {
      id: 'evt-smoke-visible',
      action: 'reaction_added',
      detail: 'স্মোক টেস্ট দৃশ্যমান কার্যকলাপ',
      actorId: 'usr-learner',
      actorName: 'anyUser (Public)',
      targetId: 'post-3',
      tone: 'info',
      createdAt: hoursAgo(1),
    },
    {
      id: 'evt-smoke-hidden',
      action: 'comment_created',
      detail: 'SMOKE_SECRET_DETAIL_SHOULD_NOT_APPEAR',
      actorId: 'usr-learner',
      actorName: 'anyUser (Public)',
      targetId: 'post-9',
      tone: 'info',
      createdAt: hoursAgo(2),
    },
    {
      id: 'evt-smoke-plain',
      action: 'profile_updated',
      detail: 'স্মোক টেস্ট প্রোফাইল আপডেট',
      actorId: 'usr-learner',
      actorName: 'anyUser (Public)',
      tone: 'info',
      createdAt: hoursAgo(3),
    },
    {
      id: 'evt-smoke-internal',
      action: 'rate_limited',
      detail: 'SMOKE_INTERNAL_SHOULD_NOT_APPEAR',
      actorId: 'usr-learner',
      actorName: 'anyUser (Public)',
      tone: 'warning',
      createdAt: minutesAgo(10),
    },
    {
      id: 'evt-smoke-old',
      action: 'post_published',
      detail: 'SMOKE_OLD_SHOULD_NOT_APPEAR',
      actorId: 'usr-learner',
      actorName: 'anyUser (Public)',
      targetId: 'post-2',
      tone: 'success',
      createdAt: daysAgo(31),
    },
    {
      id: 'evt-smoke-other',
      action: 'post_edited',
      detail: 'SMOKE_OTHER_USER_SHOULD_NOT_APPEAR',
      actorId: 'usr-ghost',
      actorName: 'Another Member',
      targetId: 'post-1',
      tone: 'info',
      createdAt: hoursAgo(1),
    },
  ],
  {
    id: 'ntf-smoke-hidden',
    title: 'SMOKE_HIDDEN_TARGET_NOTIFICATION',
    body: 'এই নোটিফিকেশনের টার্গেট আপনার দেখার বাইরে।',
    createdAt: minutesAgo(15),
    read: false,
    tone: 'info',
    userId: 'usr-learner',
    targetId: 'post-9',
    type: 'announcement',
    priority: 'normal',
  },
)

try {
  // ══ General User lane ═══════════════════════════════════════════════════
  console.log('== general user lane ==')
  await login('user@besttimelearn.com', 'User@12345')
  await gotoDashboard()

  const learnerBody = await body()
  check(
    'Part 2 sections render (stats, quick actions, activity, posts, notifications)',
    ['এক নজরে', 'Quick Actions', 'Recent Activity', 'Recent Posts', 'Notifications'].every(
      (text) => learnerBody.includes(text),
    ),
  )

  const myPosts = await stat('My Posts')
  const saved = await stat('Saved Posts')
  const unread = await stat('Unread Notifications')
  const activity = await stat('Recent Activity')
  check('My Posts stat = 3 owned/visible posts', myPosts?.value === '3')
  check(
    'Saved Posts stat = 2 (admin_only post-9 save is invisible, not counted)',
    saved?.value === '2',
  )
  check('Unread stat = 3 (2 seed + 1 fixture, all owned)', unread?.value === '3')
  check('Recent Activity stat = 3 (whitelist + 30-day window)', activity?.value === '3')
  check(
    'all successful stat values are numeric (no "—" placeholder)',
    [myPosts, saved, unread, activity].every(
      (s) => s && s.value !== null && s.value !== '—' && /^\d+/.test(s.value),
    ),
  )
  check(
    'stat cards deep-link to existing surfaces',
    myPosts?.href === '/my-posts' &&
      saved?.href === '/saved' &&
      unread?.href === '/notifications' &&
      activity?.href === '/profile',
  )

  const createAction = await quickAction('Create Post')
  const settingsAction = await quickAction('Account Settings')
  const coursesAction = await quickAction('My Courses')
  const adminAction = await quickAction('Admin CMS')
  check('Create Post quick action links to /create', createAction?.href === '/create')
  check(
    'Account Settings quick action links to /settings (Part 7)',
    Boolean(
      settingsAction &&
        !settingsAction.disabled &&
        settingsAction.href === '/settings' &&
        !settingsAction.text.toUpperCase().includes('COMING SOON'),
    ),
  )
  check(
    'General User sees no Paid Student quick action',
    coursesAction === null,
  )
  check('General User sees no Admin CMS quick action', adminAction === null)

  const visibleActivity = await activityRow('রিঅ্যাকশন দেওয়া হয়েছে')
  const hiddenActivity = await activityRow('কমেন্ট যোগ হয়েছে')
  const plainActivity = await activityRow('প্রোফাইল আপডেট হয়েছে')
  const activityText = await sectionText('activity-title')
  check(
    'visible activity target links to the authorized post',
    visibleActivity?.href === '/feed?post=post-3',
  )
  check(
    'inaccessible activity target renders no link',
    Boolean(hiddenActivity && hiddenActivity.href === null),
  )
  check(
    'inaccessible activity detail is replaced (no secret leak)',
    Boolean(
      hiddenActivity &&
        !hiddenActivity.text.includes('SMOKE_SECRET_DETAIL_SHOULD_NOT_APPEAR') &&
        hiddenActivity.text.includes('সম্পর্কিত কন্টেন্ট এখন আর পাওয়া যাচ্ছে না।'),
    ),
  )
  check(
    'target-less activity row renders without a link',
    Boolean(plainActivity && plainActivity.href === null),
  )
  check(
    'internal / old / other-user events never reach the activity list',
    !activityText.includes('SMOKE_INTERNAL_SHOULD_NOT_APPEAR') &&
      !activityText.includes('SMOKE_OLD_SHOULD_NOT_APPEAR') &&
      !activityText.includes('SMOKE_OTHER_USER_SHOULD_NOT_APPEAR') &&
      !activityText.includes('রেট') &&
      !activityText.includes('পোস্ট প্রকাশিত'),
  )
  check(
    'no activity link points at the invisible target post-9',
    !activityText.includes('post-9'),
  )

  const ownPost = await postRow('সপ্তাহের টার্গেট')
  check(
    'Recent Posts lists the user own post with view + edit links',
    ownPost?.href === '/feed?post=post-2' && ownPost?.editHref === '/create?edit=post-2',
  )
  check(
    'Recent Posts does not list another author post',
    (await postRow('নতুন ফিচার: Rich Text Editor')) === null,
  )

  const ownNotification = await notificationRow('নতুন রিঅ্যাকশন')
  const announcement = await notificationRow('নতুন ঘোষণা')
  const hiddenTarget = await notificationRow('SMOKE_HIDDEN_TARGET_NOTIFICATION')
  check(
    'visible notification targets link to their post',
    ownNotification?.href === '/feed?post=post-2' &&
      announcement?.href === '/feed?post=post-3',
  )
  check(
    'notification for an inaccessible target renders no link',
    Boolean(hiddenTarget && hiddenTarget.href === null),
  )

  // ══ Paid Student lane ═══════════════════════════════════════════════════
  console.log('== paid student lane ==')
  await clearSession()
  await login('student@besttimelearn.com', 'Student@12345')
  await gotoDashboard()

  const studentBody = await body()
  check(
    'Paid Student panel renders the role-aware access copy',
    studentBody.includes('Paid Student — অনুমোদিত সুবিধা'),
  )
  const studentPosts = await stat('My Posts')
  const studentSaved = await stat('Saved Posts')
  const studentUnread = await stat('Unread Notifications')
  const studentActivity = await stat('Recent Activity')
  check('Paid Student My Posts stat = 4', studentPosts?.value === '4')
  check(
    'Paid Student Saved Posts stat = 1 (own visibility matrix)',
    studentSaved?.value === '1',
  )
  check('Paid Student Unread stat = 1', studentUnread?.value === '1')
  check(
    'zero activity renders as "0", never "—"',
    studentActivity?.value === '0',
  )
  const studentActivityText = await sectionText('activity-title')
  check(
    'Paid Student recent-activity list shows the empty state',
    studentActivityText.includes('No recent activity yet.'),
  )

  const studentCourses = await quickAction('My Courses')
  const studentAdmin = await quickAction('Admin CMS')
  const studentSettings = await quickAction('Account Settings')
  check(
    'Paid Student My Courses is a disabled Coming Soon tile (Part 8)',
    Boolean(
      studentCourses &&
        studentCourses.disabled &&
        studentCourses.href === null &&
        studentCourses.text.toUpperCase().includes('COMING SOON') &&
        studentCourses.text.toUpperCase().includes('PART 8'),
    ),
  )
  check('Paid Student sees no Admin CMS quick action', studentAdmin === null)
  check(
    'Paid Student Account Settings links to /settings (Part 7)',
    Boolean(
      studentSettings &&
        !studentSettings.disabled &&
        studentSettings.href === '/settings' &&
        !studentSettings.text.toUpperCase().includes('COMING SOON'),
    ),
  )
  const studentPost = await postRow('আজকের focus session — শুধু আজকে লাইভে থাকবে')
  check(
    'Paid Student Recent Posts lists own posts only',
    Boolean(studentPost) && (await postRow('সপ্তাহের টার্গেট')) === null,
  )

  // ══ Admin lane ══════════════════════════════════════════════════════════
  console.log('== admin lane ==')
  await clearSession()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await gotoDashboard()

  const adminBody = await body()
  check(
    'Admin panel points to Admin CMS as the control surface',
    adminBody.includes('Admin CMS ব্যবহার করুন'),
  )
  const adminPosts = await stat('My Posts')
  const adminSaved = await stat('Saved Posts')
  const adminUnread = await stat('Unread Notifications')
  const adminActivity = await stat('Recent Activity')
  check('Admin My Posts stat = 7', adminPosts?.value === '7')
  check('Admin Saved Posts stat = 3 (admin sees all saved content)', adminSaved?.value === '3')
  check('Admin Unread stat = 1', adminUnread?.value === '1')
  check('Admin zero activity renders as "0"', adminActivity?.value === '0')

  const adminCmsAction = await quickAction('Admin CMS')
  check(
    'Admin CMS quick action opens /admin',
    adminCmsAction?.href === '/admin' && adminCmsAction.disabled === false,
  )
  check('Admin sees no Paid Student quick action', (await quickAction('My Courses')) === null)

  const scheduledPost = await postRow(
    'আগামী শুক্রবার: React hydration বোঝা কাঠমুক্তার মতো সহজ হবে',
  )
  check(
    'Recent Posts reflects the scheduled status from the real post model',
    Boolean(scheduledPost && scheduledPost.text.includes('Scheduled')),
  )

  // ══ Zero console errors ═════════════════════════════════════════════════
  check('no console errors across the whole pass', consoleErrors.length === 0)
  if (consoleErrors.length) console.log('console errors:', consoleErrors)
} catch (error) {
  console.error('FATAL:', error)
  check('fatal error (see log)', false)
} finally {
  // ── Restore the demo seed, no matter what happened above ───────────────
  try {
    const restored = await page.evaluate((snap) => {
      const setOrRemove = (key, value) => {
        if (value === null) window.localStorage.removeItem(key)
        else window.localStorage.setItem(key, value)
      }
      setOrRemove('btl.posts', snap.posts)
      setOrRemove('btl.notifications', snap.notifications)
      setOrRemove('btl.security-events', snap.events)
      setOrRemove('btl.saved-post-ids', snap.saved)
      setOrRemove('btl.session', snap.session)
      setOrRemove('btl.session-id', snap.sessionId)
      return window.localStorage.getItem('btl.posts') === snap.posts
    }, snapshot)
    console.log(restored ? 'demo seed restored ✔' : 'WARNING: demo seed restore mismatch')
  } catch (error) {
    console.error('WARNING: failed to restore demo seed:', error)
  }
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nDashboard Part 2 smoke: ${results.length - failed.length}/${results.length} PASS`)
if (failed.length) {
  console.log('failed:', failed.map(([name]) => name).join(' | '))
  process.exitCode = 1
}
