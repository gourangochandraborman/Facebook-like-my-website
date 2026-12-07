/**
 * Responsive sweep — every significant route × viewport [240, 280, 320, 375, 768].
 * Reports horizontal-overflow offenders per route (elements wider than the
 * viewport) and fails loudly if any route overflows.
 * Usage: dev server on BTL_SMOKE_BASE (default http://localhost:5173),
 * then `node scripts/smoke-responsive-mobile.mjs`.
 */
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const VIEWPORTS = [240, 280, 320, 375, 768]

const ADMIN_ROUTES = [
  '/feed',
  '/create',
  '/drafts',
  '/saved',
  '/notifications',
  '/profile',
  '/admin',
  '/admin/analytics',
  '/admin/cms',
  '/admin/reports',
  '/admin/media',
  '/admin/security/registration',
  '/admin/security/verification',
  '/admin/security/audit',
]
const PUBLIC_ROUTES = ['/', '/login', '/register', '/application-status']

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
page.on('pageerror', () => {})
const results = []
const check = (label, ok, extra) => {
  results.push([label, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${label}${extra ? ` — ${extra}` : ''}`)
}
const setViewport = (width) => page.setViewport({ width, height: 568 })
const measure = async () =>
  page.evaluate(() => {
    const doc = document.documentElement
    const isClippedByAncestor = (el) => {
      let cur = el.parentElement
      while (cur) {
        const style = getComputedStyle(cur)
        const ox = style.overflowX
        if (ox === 'hidden' || ox === 'clip' || ox === 'auto' || ox === 'scroll') return true
        cur = cur.parentElement
      }
      return false
    }
    const over = []
    for (const el of document.querySelectorAll('body *')) {
      const rect = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      const extendsRight = rect.right > doc.clientWidth + 0.5 && el.getBoundingClientRect().left < doc.clientWidth
      if (extendsRight && style.position !== 'fixed' && !isClippedByAncestor(el)) {
        const cls = (el.getAttribute('class') ?? '').slice(0, 60)
        over.push(`${el.tagName}.${cls} right=${Math.ceil(rect.right)} w=${Math.ceil(rect.width)}`)
      }
    }
    return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, offenders: over.slice(0, 6) }
  })
const visit = async (path, viewport) => {
  await setViewport(viewport)
  await page.goto(BASE + path, { waitUntil: 'networkidle2', timeout: 30000 })
  await pause(500)
  const { scrollWidth, clientWidth, offenders } = await measure()
  check(
    `${path} @ ${viewport}px`,
    scrollWidth <= clientWidth && offenders.length === 0,
    `scrollW=${scrollWidth} clientW=${clientWidth}${offenders.length ? ' · ' + offenders.join('; ') : ''}`,
  )
}
const setReactInput = (sel, value) =>
  page.evaluate(
    (s, v) => {
      const el = document.querySelector(s)
      if (!el) return false
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    sel,
    value,
  )

try {
  for (const path of PUBLIC_ROUTES) {
    for (const vp of VIEWPORTS) await visit(path, vp)
  }

  // sign in as admin so every app + admin route renders
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', 'admin@besttimelearn.com')
  await setReactInput('#password', 'Admin@12345')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })

  for (const path of ADMIN_ROUTES) {
    for (const vp of VIEWPORTS) await visit(path, vp)
  }
} catch (error) {
  console.error('ERROR:', error)
  results.push(['suite completed without throwing', false])
} finally {
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length === 0 ? 0 : 1)
