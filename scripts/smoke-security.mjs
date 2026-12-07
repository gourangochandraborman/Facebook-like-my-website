/**
 * Validation & Security smoke test (07_Post_Creation.md Part 5 / Part E).
 * End-to-end: duplicate post blocked + audited · rate limit blocks the 9th
 * publish · comment rate limit blocks the 21st comment · duplicate upload
 * flagged in the media list · no console errors.
 *
 * Usage: dev server running, then `node scripts/smoke-security.mjs`
 * Override target with BTL_SMOKE_BASE (default http://localhost:5173).
 * NOTE: trusted input is not delivered to RequireAuth pages in this headless
 * Chrome — clicks go through element .click() (project-wide pattern).
 * Rate-limit windows are seeded/restore via localStorage directly.
 */
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const tmpPng = path.join(os.tmpdir(), 'btl-smoke-security.png')
fs.writeFileSync(tmpPng, PNG_1PX)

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
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    sel,
    value,
  )
const login = async () => {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', 'student@besttimelearn.com')
  await setReactInput('#password', 'Student@12345')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
}

try {
  await page.setViewport({ width: 1440, height: 900 })
  await login('student@besttimelearn.com')
  console.log('login ok')

  // --- 1. duplicate post blocked (seed post-1 title by usr-student) -------
  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#title', 'আজকের স্টাডি প্ল্যান — Day 42')
  await setReactInput('#body', 'এই বডি পুরোপুরি নতুন লেখা — টেস্টিং উদ্দেশ্যে ডুপ্লিকেট চেক যাচাই।')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await pause(400)
  const dupAlert = await page.evaluate(
    () => document.querySelector('[role="alert"]')?.textContent ?? '',
  )
  check('duplicate post blocked (within 24h) with reason', dupAlert.includes('ডুপ্লিকেট'))

  // --- 2. rate limit blocks a publish after 8 in the window ---------------
  await page.evaluate(() => {
    const now = Date.now()
    window.localStorage.setItem(
      'btl.rate-limits',
      JSON.stringify({ 'postCreate:usr-student': Array(8).fill(now) }),
    )
  })
  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#title', `রেট লিমিট টেস্ট ${Date.now()}`)
  await setReactInput(
    '#body',
    'এটি রেট-লিমিট যাচাইয়ের জন্য পর্যাপ্ত দীর্ঘ বডি — আটটি পোস্ট জানালায় দেখানো হয়েছে।',
  )
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await pause(400)
  const rateAlert = await page.evaluate(
    () => document.querySelector('[role="alert"]')?.textContent ?? '',
  )
  check('9th publish in the window blocked with cooldown message', rateAlert.includes('অনেক বেশি'))
  await page.evaluate(() => window.localStorage.setItem('btl.rate-limits', '{}'))

  // --- 3. duplicate upload flagged after first upload ----------------------
  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await pause(400)
  const fileInput = await page.$('input[type="file"][accept*=".pdf"]')
  await fileInput.uploadFile(tmpPng)
  await page.waitForFunction(() => document.body.innerText.includes('✓ প্রস্তুত'), { timeout: 10000 })
  check('first upload reaches ready state', true)
  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await pause(400)
  const fileInput2 = await page.$('input[type="file"][accept*=".pdf"]')
  await fileInput2.uploadFile(tmpPng)
  await page.waitForFunction(() => document.body.innerText.includes('✓ প্রস্তুত'), { timeout: 10000 })
  await pause(300)
  check('same file uploaded again is flagged as duplicate', await page.evaluate(() =>
    document.body.innerText.includes('আগে আপলোড করা'),
  ))

  // --- 4. comment rate limit blocks the 21st comment -----------------------
  await page.evaluate(() => {
    const now = Date.now()
    window.localStorage.setItem(
      'btl.rate-limits',
      JSON.stringify({ 'commentCreate:usr-student': Array(20).fill(now) }),
    )
  })
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(1500)
  const commentBoxOpened = await page.evaluate(() => {
    const card = [...document.querySelectorAll('article')].find((a) =>
      a.textContent?.includes('আজকের স্টাডি প্ল্যান'),
    )
    const btn = card
      ? [...card.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('Comment'))
      : null
    btn?.click()
    return Boolean(btn)
  })
  check('comment box reachable', commentBoxOpened)
  await pause(600)
  await page.evaluate(() => {
    const el = document.querySelector('[aria-label="কমেন্ট লিখুন"]')
    if (!el) return
    if (el.isContentEditable) {
      el.textContent = 'রেট লিমিট টেস্ট'
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    ).set
    setter.call(el, 'রেট লিমিট টেস্ট')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await pause(300)
  await page.evaluate(() => {
    document.querySelector('button[aria-label="কমেন্ট পাঠাও"]')?.click()
  })
  await pause(400)
  const alertText = await page.evaluate(() => {
    const el = [...document.querySelectorAll('[role="alert"]')].find((a) =>
      a.textContent?.includes('অনেক বেশি'),
    )
    return el?.textContent ?? ''
  })
  check('21st comment blocked with cooldown message', alertText.includes('অনেক বেশি'))
  await page.evaluate(() => window.localStorage.setItem('btl.rate-limits', '{}'))

  // --- 5. audit log shows the block event ----------------------------------
  const auditText = await page.evaluate(() => {
    try {
      const events = JSON.parse(window.localStorage.getItem('btl.security-events') ?? '[]')
      return events.map((e) => `${e.action} ${e.detail ?? ''}`).join('\n')
    } catch {
      return ''
    }
  })
  check('duplicate block written to the audit trail', /publish_blocked/i.test(auditText))
  check('rate limit written to the audit trail', /rate_limited/i.test(auditText))

  // --- 6. no console errors --------------------------------------------------
  const filtered = consoleErrors.filter(
    (e) => !/Download the React DevTools/i.test(e) && !/favicon/i.test(e),
  )
  check('no console errors', filtered.length === 0)
  if (filtered.length) console.log('  console errors:', filtered.slice(0, 5))
} catch (error) {
  console.error('smoke-security failed:', error)
  results.push(['unhandled failure', false])
} finally {
  try { fs.unlinkSync(tmpPng) } catch { /* ignore */ }
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nSECURITY SUITE: ${results.length - failed.length} passed, ${failed.length} failed`)
process.exit(failed.length === 0 ? 0 : 1)
