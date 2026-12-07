/**
 * Admin Panel & CMS smoke test (docs/prompts/Part-03.md).
 * End-to-end on the demo build: admin login → Reports queue (resolve seed
 * report with note) → Analytics renders real stats → Media Library lists
 * seeded images + storage gauge → CMS (rename seeded tag, toggle platform
 * setting) → non-admin /admin redirect → zero console errors.
 *
 * Usage: dev server running, then `node scripts/smoke-admin.mjs`
 * Override target with BTL_SMOKE_BASE (default http://localhost:5173).
 * NOTE: this headless Chrome does not deliver trusted input to RequireAuth
 * pages — clicks go through element .click() (same pattern as the other
 * smoke suites). localStorage assertions verify the stores directly.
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
const clickButtonWithText = (text, scope = 'document') =>
  page.evaluate(
    (t, s) => {
      const root = s === 'dialog' ? document.querySelector('[role="dialog"]') : document
      const button = [...(root?.querySelectorAll('button') ?? [])].find((b) =>
        b.textContent?.includes(t),
      )
      button?.click()
      return Boolean(button)
    },
    text,
    scope,
  )
const login = async (email, password) => {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', email)
  await setReactInput('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
}

try {
  await page.setViewport({ width: 1440, height: 900 })
  await login('admin@besttimelearn.com', 'Admin@12345')
  console.log('admin login ok')

  // --- 1. Reports queue: resolve the seeded report ---------------------
  await page.goto(BASE + '/admin/reports', { waitUntil: 'networkidle2' })
  await pause(500)
  check('reports page renders with seeded spam report', await page.evaluate(() => {
    const text = document.body.innerText
    return text.includes('রিপোর্ট মডারেশন কিউ') && text.includes('সপ্তাহের টার্গেট') && text.includes('স্প্যাম')
  }))
  await clickButtonWithText('সমাধান করো')
  await pause(300)
  await setReactInput('#resolution-note', 'যাচাই করে দেখা হয়েছে — পোস্ট archive করা হয়েছে।')
  check('resolution modal opened', await page.evaluate(() =>
    Boolean(document.querySelector('[role="dialog"][aria-label],[role="dialog"]')),
  ))
  await clickButtonWithText('সমাধান করো', 'dialog')
  await page.waitForFunction(
    () => document.body.innerText.includes('রিপোর্ট সমাধান করা হয়েছে'),
    { timeout: 5000 },
  )
  check('resolve flashes confirmation', true)
  check('report persisted as resolved in store', await page.evaluate(() => {
    try {
      const reports = JSON.parse(window.localStorage.getItem('btl.reports') ?? '[]')
      return reports.every((report) => report.status === 'resolved')
    } catch {
      return false
    }
  }))

  // --- 2. Analytics renders real stats ----------------------------------
  await page.goto(BASE + '/admin/analytics', { waitUntil: 'networkidle2' })
  await pause(500)
  check('analytics page renders stat cards + real sections', await page.evaluate(() => {
    const text = document.body.innerText
    return (
      text.includes('বিশ্লেষণ') &&
      text.includes('মোট লাইক') &&
      text.includes('মোট ইউজার') &&
        text.includes('Last 14 days') &&
      text.includes('শীর্ষ ট্যাগ')
    )
  }))

  // --- 3. Media Library lists seeded images + quota gauge ----------------
  await page.goto(BASE + '/admin/media', { waitUntil: 'networkidle2' })
  await pause(500)
  check('media library renders seeded images and quota gauge', await page.evaluate(() => {
    const text = document.body.innerText
    return (
      text.includes('Total files') &&
      Boolean(document.querySelector('img[src^="data:image"]')) &&
      text.includes('localStorage quota')
    )
  }))

  // --- 4. CMS: rename a seeded tag, verify bulk update -------------------
  await page.goto(BASE + '/admin/cms', { waitUntil: 'networkidle2' })
  await pause(500)
  // Tags tab is the second tab button
  await page.evaluate(() => {
    const tab = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'ট্যাগ')
    tab?.click()
  })
  await pause(400)
  check('seeded tag #DailyPlan is listed', await page.evaluate(() =>
    document.body.innerText.includes('#DailyPlan'),
  ))
  await page.evaluate(() => {
    document.querySelector('button[aria-label="#DailyPlan edit"]')?.click()
  })
  await pause(300)
  await setReactInput('#rename-target', 'DailyPlanSmoke')
  await clickButtonWithText('সেভ করো', 'dialog')
  await page.waitForFunction(
    () => document.body.innerText.includes('DailyPlanSmoke'),
    { timeout: 5000 },
  )
  check('tag renamed across posts in store', await page.evaluate(() => {
    try {
      const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
      return (
        posts.some((p) => (p.tags ?? []).includes('DailyPlanSmoke')) &&
        !posts.some((p) => (p.tags ?? []).includes('DailyPlan'))
      )
    } catch {
      return false
    }
  }))

  // --- 5. CMS settings: toggle comment notifications off and back on -----
  await page.evaluate(() => {
    const tab = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'সেটিংস')
    tab?.click()
  })
  await pause(400)
  const commentSwitch = await page.evaluate(() => {
    const sw = [...document.querySelectorAll('button[role="switch"]')].find((el) =>
      (el.getAttribute('aria-label') ?? '').includes('কমেন্ট'),
    )
    return Boolean(sw)
  })
  check('settings tab shows comment-notification switch', commentSwitch)
  await page.evaluate(() => {
    const sw = [...document.querySelectorAll('button[role="switch"]')].find((el) =>
      (el.getAttribute('aria-label') ?? '').includes('কমেন্ট'),
    )
    sw?.click()
  })
  await pause(300)
  check('comment notifications toggled OFF in settings store', await page.evaluate(() => {
    try {
      const settings = JSON.parse(window.localStorage.getItem('btl.settings') ?? '{}')
      return settings.commentNotifications === false
    } catch {
      return false
    }
  }))
  await page.evaluate(() => {
    const sw = [...document.querySelectorAll('button[role="switch"]')].find((el) =>
      (el.getAttribute('aria-label') ?? '').includes('কমেন্ট'),
    )
    sw?.click()
  })
  await pause(300)
  check('comment notifications restored ON', await page.evaluate(() => {
    try {
      const settings = JSON.parse(window.localStorage.getItem('btl.settings') ?? '{}')
      return settings.commentNotifications === true
    } catch {
      return false
    }
  }))

  // --- 6. Non-admin is redirected away from /admin -----------------------
  // Session lives in localStorage (`btl.session`) shared by all tabs of this
  // browser — drop just the session key to log out, keep the seeded data.
  await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await page.waitForSelector('#email', { timeout: 15000 })
  await pause(300)
  await setReactInput('#email', 'student@besttimelearn.com')
  await setReactInput('#password', 'Student@12345')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
  await pause(600)
  check('non-admin visiting /admin is redirected to /feed', page.url().includes('/feed'))

  // --- 7. No console errors ----------------------------------------------
  const filtered = consoleErrors.filter(
    (e) => !/Download the React DevTools/i.test(e) && !/favicon/i.test(e),
  )
  check('no console errors', filtered.length === 0)
  if (filtered.length) console.log('  console errors:', filtered.slice(0, 5))
} catch (error) {
  console.error('smoke-admin failed:', error)
  results.push(['unhandled failure', false])
} finally {
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nADMIN/CMS SUITE: ${results.length - failed.length} passed, ${failed.length} failed`)
process.exit(failed.length === 0 ? 0 : 1)
