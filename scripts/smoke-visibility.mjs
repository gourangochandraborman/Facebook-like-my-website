/**
 * 09_Visibility.md smoke test — the visibility matrix, end-to-end.
 *
 *   §17 Feed Filtering      — feed only renders authorized posts (multi-account)
 *   §19 Hidden Posts        — author-private + admin-only audiences stay hidden
 *   §21 Profile/Saved       — saved list applies the same matrix (leak fix)
 *   §27 Permission Matrix   — select Audience is admin-only · badge reflects visibility
 *   §32 Activity            — (covered by existing audit suites; admin edit path)
 *
 * Uses a FRESH demo profile (Puppeteer) seeded with `seeded.v10`, which
 * includes: post-2 (private · user-role) · post-7 (private · paid_student,
 * authored by the student seed) · post-9 (admin_only · admin seed) ·
 * post-10 (paid_students · admin seed).
 *
 * Usage: dev server running, then `node scripts/smoke-visibility.mjs`
 * Override target with BTL_SMOKE_BASE (default http://localhost:5173).
 */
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
const consoleErrors = []
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text())
})
page.on('pageerror', (err) => consoleErrors.push(String(err)))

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
      if (el.isContentEditable) {
        el.textContent = v
        el.dispatchEvent(new Event('input', { bubbles: true }))
        return true
      }
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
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
  await page.evaluate(() => {
    const submit = document.querySelector('button[type="submit"]')
    submit?.click()
  })
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  await page.waitForFunction(() => document.querySelectorAll('article').length > 0, { timeout: 10000 })
  await pause(400)
}
const logout = async () => {
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    // open the user dropdown (avatar), then the logout item inside it
    const toggle = document.querySelector('[aria-label^="অ্যাকাউন্ট মেনু"]')
    toggle?.click()
    let button = null
    for (let i = 0; i < 20 && !button; i += 1) {
      await sleep(100)
      button = [...document.querySelectorAll('button')].find((b) =>
        (b.textContent ?? '').includes('লগআউট'))
    }
    button?.click()
  })
  // AppShell navigates away (/ or /login) after logout; wait for the session to clear.
  await page.waitForFunction(() => !window.localStorage.getItem('btl.session'), { timeout: 10000 })
  await pause(300)
}
const feedText = () => page.evaluate(() => document.body.innerText)
/** Wait for the feed skeleton (450 ms timer + commit) to resolve into real cards. */
const waitForArticles = (timeout = 10000) =>
  page.waitForFunction(() => document.querySelectorAll('article').length > 0, { timeout })
/** Click "আরও পোস্ট লোড করো" until it disappears or ~3 clicks (10-seed feed, PAGE_SIZE=6). */
const loadAllPosts = async () => {
  for (let i = 0; i < 3; i += 1) {
    const clicked = await page.evaluate(() => {
      const button = [...document.querySelectorAll('button')].find((b) =>
        (b.textContent ?? '').includes('আরও পোস্ট লোড করো'))
      if (button) {
        button.click()
        return true
      }
      return false
    })
    if (!clicked) break
    await pause(1200)
  }
}
const markerOf = Date.now().toString(36)

try {
  await page.setViewport({ width: 1440, height: 900 })

  /* ---------- paid_student (student@besttimelearn.com = Santun Ray) -------- */
  await login('student@besttimelearn.com', 'Student@12345')
  await loadAllPosts()
  const studentFeed = await feedText()
  check('§17 student sees public post (নতুন ফিচার)', studentFeed.includes('নতুন ফিচার'))
  check('§17 student does NOT see user-private post (সপ্তাহের টার্গেট)',
    !studentFeed.includes('সপ্তাহের টার্গেট'))
  check('§19 student does NOT see admin_only post (অ্যাডমিন নোটিশ)',
    !studentFeed.includes('অ্যাডমিন নোটিশ'))
  check('§17 student DOES see paid_students audience post (পেইড স্টুডেন্টদের জন্য)',
    studentFeed.includes('পেইড স্টুডেন্টদের জন্য'))
  check('§15 paid_students badge rendered on the card (with tooltip)',
    await page.evaluate(() => {
      const badge = [...document.querySelectorAll('span[title^="Visibility:"]')].find((el) =>
        (el.textContent ?? '').includes('Paid Students'))
      return Boolean(badge)
    }))

  /* ---------- /saved must apply the same matrix (§21) ------------------- */
  await page.evaluate(() => {
    window.localStorage.setItem('btl.saved-post-ids', JSON.stringify(['post-7', 'post-2']))
  })
  await page.goto(BASE + '/saved', { waitUntil: 'networkidle2' })
  await page.waitForFunction(() => document.body.innerText.trim().length > 80, { timeout: 10000 })
  await pause(500)
  const savedText = await feedText()
  check('§21 student saves visible private paid_student post — shown on /saved',
    savedText.includes('ব্যক্তিগত টার্গেট ২০২৬'))
  check('§21 /saved HIDES unauthorized saved post (সপ্তাহের টার্গেট)',
    !savedText.includes('সপ্তাহের টার্গেট'))

  /* ---------- regular user (user@besttimelearn.com = anyUser, role=user) - */
  await logout()
  await login('user@besttimelearn.com', 'User@12345')
  await loadAllPosts()
  const userFeed = await feedText()
  check('§17 user sees public post (নতুন ফিচার)', userFeed.includes('নতুন ফিচার'))
  check('§17 user sees user-role private post (সপ্তাহের টার্গেট)',
    userFeed.includes('সপ্তাহের টার্গেট'))
  check('§17 user does NOT see paid_students audience post',
    !userFeed.includes('পেইড স্টুডেন্টদের জন্য'))
  check('§19 user does NOT see admin_only post',
    !userFeed.includes('অ্যাডমিন নোটিশ'))

  /* ---------- admin ------------------------------------------------------- */
  await logout()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await loadAllPosts()
  const adminFeed = await feedText()
  check('§17 admin sees user-private post (সপ্তাহের টার্গেট)',
    adminFeed.includes('সপ্তাহের টার্গেট'))
  check('§19 admin sees admin_only post (অ্যাডমিন নোটিশ)',
    adminFeed.includes('অ্যাডমিন নোটিশ'))
  check('§19 admin sees paid_students audience post',
    adminFeed.includes('পেইড স্টুডেন্টদের জন্য'))
  check('§15 admin_only badge rendered for the admin',
    await page.evaluate(() => document.body.innerText.includes('Only Admin')))

  /* ---------- §27 — audience selector is admin-only ---------------------- */
  await logout()
  await login('student@besttimelearn.com', 'Student@12345')
  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await pause(400)
  const studentOptions = await page.evaluate(() => {
    const select = document.querySelector('#visibility')
    return select ? [...select.querySelectorAll('option')].map((o) => o.value) : []
  })
  check(
    '§27 audience selector shows public/private/unlisted only for non-admin (no audience values)',
    ['public', 'private', 'unlisted'].every((v) => studentOptions.includes(v)) &&
      ['admin_only', 'paid_students', 'users', 'selected_users'].every((v) => !studentOptions.includes(v)),
  )

  await logout()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await pause(400)
  const adminOptions = await page.evaluate(() => {
    const select = document.querySelector('#visibility')
    return select ? [...select.querySelectorAll('option')].map((o) => o.value) : []
  })
  check('§27 audience selector shows Public/Private/Unlisted/Only Admin/Paid/Users/Selected for admin',
    ['public', 'private', 'unlisted', 'admin_only', 'paid_students', 'users', 'selected_users'].every((v) => adminOptions.includes(v)))

  /* ---------- §27 E2E — admin publishes a paid_students post ---------- */
  const marker = `visibility-smoke-${markerOf}`
  await setReactInput('#title', marker)
  await setReactInput(
    '#body',
    'ভিজিবিলিটি স্মোক টেস্ট — এই পোস্টটি শুধু নির্বাচিত অডিয়েন্সের জন্য।',
  )
  await page.select('#visibility', 'paid_students')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 10000 })
  await waitForArticles()
  await pause(400)
  const adminFeedAfter = await feedText()
  check('§27 admin-authored paid_students post is visible to admin',
    adminFeedAfter.includes(marker))

  await logout()
  await login('user@besttimelearn.com', 'User@12345')
  const userFeedAfter = await feedText()
  check('§27 regular user does NOT see the admin paid_students post',
    !userFeedAfter.includes(marker))

  /* cleanup — admin soft-deletes the smoke post */
  await logout()
  await login('admin@besttimelearn.com', 'Admin@12345')
  const deleted = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const article = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes('visibility-smoke-'))
    const menu = article
      ? [...article.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? '') === 'আরও বিকল্প')
      : null
    menu?.click()
    await sleep(250)
    const del = [...document.querySelectorAll('[role="menuitem"]')].find((b) =>
      (b.textContent ?? '').includes('Delete'))
    del?.click()
    await sleep(250)
    // confirmation modal → confirm
    const confirm = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('Delete করো'))
    confirm?.click()
    await sleep(400)
    return { found: Boolean(article), clicked: Boolean(menu && del && confirm) }
  })
  check('§19 admin can soft-delete a smoke post (cleanup)',
    deleted.found && deleted.clicked)

  /* === switch to student for owner-scoped checks (§18/§21/§28/§32-edit) === */
  await logout()
  await login('student@besttimelearn.com', 'Student@12345')

  /* ---------- §18/§21 — profile shows the owner's own posts --------------- */
  await page.goto(BASE + '/profile', { waitUntil: 'networkidle2' })
  await page.waitForFunction(() => document.body.innerText.trim().length > 80, { timeout: 10000 })
  await pause(400)
  check('§18/§21 profile lists the owner\'s own seeded private post',
    (await feedText()).includes('ব্যক্তিগত টার্গেট ২০২৬'))

  /* ---------- §32 — visibility_changed audit via the EDIT flow -------------- */
  await page.goto(BASE + '/create?edit=post-1', { waitUntil: 'networkidle2' })
  await pause(500)
  // post-1 is seeded public → flip to private via the composer's select
  await page.select('#visibility', 'private')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 10000 })
  await waitForArticles()
  await pause(400)
  const audit = await page.evaluate(() => {
    try {
      const events = JSON.parse(window.localStorage.getItem('btl.security-events') ?? '[]')
      return events.filter((e) => ['visibility_changed', 'audience_changed'].includes(e.action))
        .map((e) => ({ action: e.action, detail: e.detail ?? '' }))
    } catch {
      return []
    }
  })
  check('§32 visibility_changed audit event recorded (public → private)',
    audit.some((e) => e.action === 'visibility_changed' && e.detail.includes('public') && e.detail.includes('private')))
  // restore public so the seeded demo stays tidy for the next run
  await page.goto(BASE + '/create?edit=post-1', { waitUntil: 'networkidle2' })
  await pause(500)
  await page.select('#visibility', 'public')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 10000 })
  await waitForArticles()

  /* ---------- §28 — owner can duplicate own post ---------------------------- */
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await waitForArticles()
  await pause(500)
  const dupFlow = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const card = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes('আজকের স্টাডি প্ল্যান'))
    const menu = card
      ? [...card.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? '') === 'আরও বিকল্প')
      : null
    menu?.click()
    await sleep(250)
    const dup = [...document.querySelectorAll('[role="menuitem"]')].find((b) =>
      (b.textContent ?? '').includes('ডুপ্লিকেট'))
    dup?.click()
    await sleep(600)
    return { menuClicked: Boolean(menu), dupClicked: Boolean(dup), path: location.pathname }
  })
  check('§28 ⋮ menu offers ডুপ্লিকেট; navigates to /create?duplicate=',
    dupFlow.menuClicked && dupFlow.dupClicked && dupFlow.path === '/create')
  // prefilled from the source post, with a suffixed title to respect the duplicate block
  const dupState = await page.evaluate(() => ({
    title: document.querySelector('#title')?.value ?? '',
    body: document.querySelector('#body')?.textContent ?? '',
  }))
  check('§28 duplicate form prefilled (suffixed title, same body)',
    dupState.title.includes('কপি') && dupState.body.length > 10)
  // publish the copy as a brand-new post (addPost path)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 10000 })
  await waitForArticles()
  await pause(300)

  /* ---------- §32 — Permission Denied audit for unauthorized deep-link ------ */
  await page.goto(BASE + '/feed?post=post-9', { waitUntil: 'networkidle2' })
  await pause(1200)
  const bannerShown = await page.evaluate(() =>
    document.body.innerText.includes('এই পোস্ট এখন দেখা যাচ্ছে না'))
  check('§32 unauthorized deep-link renders warning banner (no leak)',
    bannerShown)
  const denial = await page.evaluate(() => {
    try {
      const events = JSON.parse(window.localStorage.getItem('btl.security-events') ?? '[]')
      return events.some((e) => e.action === 'visibility_denied')
    } catch {
      return false
    }
  })
  check('§32 visibility_denied audit event recorded for ?post=post-9 (admin_only)',
    denial)

  /* cleanup — delete the duplicated smoke post (student, own post) */
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await waitForArticles()
  await pause(300)
  const cleanup = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const card = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes('কপি'))
    if (!card) return false
    const menu = [...card.querySelectorAll('button')].find((b) =>
      (b.getAttribute('aria-label') ?? '') === 'আরও বিকল্প')
    menu?.click()
    await sleep(250)
    const del = [...document.querySelectorAll('[role="menuitem"]')].find((b) =>
      (b.textContent ?? '').includes('Delete'))
    del?.click()
    await sleep(250)
    const confirm = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('Delete করো'))
    confirm?.click()
    await sleep(400)
    return true
  })
  check('§28 duplicate smoke post cleaned up',
    cleanup)

  check('no console errors / page errors', consoleErrors.length === 0)
  if (consoleErrors.length > 0) {
    console.log('    console errors:', consoleErrors.slice(0, 6))
  }
} catch (error) {
  console.error('SMOKE ERROR:', error)
  results.push(['suite completed without throwing', false])
} finally {
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length === 0 ? 0 : 1)
