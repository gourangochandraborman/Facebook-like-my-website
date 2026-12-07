/**
 * Draft system smoke test (07_Post_Creation.md Part 4 / Part D — Draft System).
 * End-to-end: login → /create → type → autosave persists to the registry →
 * feed hides the draft → /drafts lists it → composer reopens it prefilled →
 * publish consumes the draft into the feed. Zero console errors.
 *
 * Usage: dev server running, then `node scripts/smoke-drafts.mjs`
 * Override target with BTL_SMOKE_BASE (default http://localhost:5173).
 * NOTE: trusted input is not delivered to RequireAuth pages in this headless
 * Chrome — clicks go through element .click() (project-wide pattern).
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
      if (el && el.isContentEditable) {
        el.textContent = v
        el.dispatchEvent(new Event('input', { bubbles: true }))
        return true
      }
      if (!el) return false
      const proto =
        el.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    sel,
    value,
  )

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', 'student@besttimelearn.com')
  await setReactInput('#password', 'Student@12345')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })

  // --- 1. create draft via autosave --------------------------------------
  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await pause(400)
  const title = `ড্রাফ্ট স্মোক ${Date.now()}`
  const body = 'অটোসেভ রেজিস্ট্রি যাচাইয়ের জন্য লিখিত ড্রাফ্ট বডি — টেস্টিং উদ্দেশ্যে।'
  await setReactInput('#title', title)
  await setReactInput('#body', body)
  await page.waitForFunction(
    () => {
      try {
        const drafts = JSON.parse(window.localStorage.getItem('btl.drafts') ?? '[]')
        return drafts.some((d) => d.title?.includes('ড্রাফ্ট স্মোক'))
      } catch {
        return false
      }
    },
    { timeout: 8000 },
  )
  check('autosave persists the draft to the registry', true)

  // --- 2. draft is invisible in the feed ----------------------------------
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(1200)
  check('draft does not appear in the feed', await page.evaluate((t) => {
    return ![...document.querySelectorAll('article')].some((a) => a.innerText.includes(t))
  }, title))

  // --- 3. /drafts lists it -------------------------------------------------
  await page.goto(BASE + '/drafts', { waitUntil: 'networkidle2' })
  await pause(600)
  check('/drafts lists the seeded-typed draft', await page.evaluate((t) => {
    return document.body.innerText.includes(t)
  }, title))

  // --- 4. reopen in composer, prefilled ------------------------------------
  const draftId = await page.evaluate((t) => {
    const drafts = JSON.parse(window.localStorage.getItem('btl.drafts') ?? '[]')
    return drafts.find((d) => d.title?.includes(t))?.id ?? null
  }, 'ড্রাফ্ট স্মোক')
  check('draft id resolvable from store', Boolean(draftId))
  await page.goto(BASE + `/create?draft=${draftId}`, { waitUntil: 'networkidle2' })
  await pause(500)
  check('composer prefilled from the draft', await page.evaluate(
    (expected) => document.querySelector('#title')?.value === expected,
    title,
  ))

  // --- 5. publish consumes the draft ---------------------------------------
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname.startsWith('/feed'), { timeout: 15000 })
  check('publish navigates to /feed', true)
  await page.reload({ waitUntil: 'networkidle2' })
  await pause(1200)
  check('published post is visible in the feed', await page.evaluate((t) => {
    return [...document.querySelectorAll('article')].some((a) => a.innerText.includes(t))
  }, title))
  check('draft consumed from the registry on publish', await page.evaluate((id) => {
    try {
      const drafts = JSON.parse(window.localStorage.getItem('btl.drafts') ?? '[]')
      return !drafts.some((d) => d.id === id)
    } catch {
      return false
    }
  }, draftId))

  // --- 6. empty-state renders after consuming ------------------------------
  await page.goto(BASE + '/drafts', { waitUntil: 'networkidle2' })
  await pause(500)
  check('/drafts renders without crashing', await page.evaluate(() =>
    document.body.innerText.length > 0,
  ))

  const filtered = consoleErrors.filter(
    (e) => !/Download the React DevTools/i.test(e) && !/favicon/i.test(e),
  )
  check('no console errors', filtered.length === 0)
  if (filtered.length) console.log('  console errors:', filtered.slice(0, 5))
} catch (error) {
  console.error('smoke-drafts failed:', error)
  results.push(['unhandled failure', false])
} finally {
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nDRAFTS SUITE: ${results.length - failed.length} passed, ${failed.length} failed`)
process.exit(failed.length === 0 ? 0 : 1)
