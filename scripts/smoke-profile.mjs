/**
 * Profile customization + password visibility — smoke test.
 *
 *   P1. demo accounts renamed (Santun Ray / anyUser (Public)) — admin table
 *   P2. /profile shows the signed-in user's (new) name
 *   P3. password field is type=password by default; eye toggle → type=text; back
 *   P4. profile edit modal opens with current name prefilled
 *   P5. name can be edited and is persisted (localStorage + UI after reload)
 *   P6. profile picture can be uploaded; avatar <img> appears in topbar + profile
 *   P7. avatar can be removed; initials fallback returns
 *   P8. validation: 2-char name rejected
 *   P9. admin Accounts table no longer mentions "Rafi Ahmed"/"Nusrat Jahan"
 *   P10. no console errors
 *
 * Fresh temp profile per run — seeds live, localStorage mutations are ephemeral.
 * Usage: dev server on BTL_SMOKE_BASE (default http://localhost:5173).
 */
import puppeteer from 'puppeteer-core'
import { writeFileSync, mkdirSync } from 'node:fs'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const tmp = 'scripts/.tmp'
mkdirSync(tmp, { recursive: true })
writeFileSync(
  `${tmp}/avatar.png`,
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y2p3wAAAABJRU5ErkJggg==',
    'base64',
  ),
)

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
const consoleErrors = []
page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
page.on('pageerror', (e) => consoleErrors.push(String(e)))

const results = []
const check = (label, ok) => {
  results.push([label, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${label}`)
}
const setReactInput = (selector, value) =>
  page.evaluate(
    (s, v) => {
      const el = document.querySelector(s)
      if (!el) return false
      const prototype =
        el instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype
      const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    selector,
    value,
  )
const login = async (email, password) => {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', email)
  await setReactInput('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  await pause(400)
}
const logout = async () => {
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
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
  await page.waitForFunction(() => !window.localStorage.getItem('btl.session'), {
    timeout: 10000,
  })
  await pause(300)
}

try {
  /* ---------- P1/P9 · renamed accounts -------------------------------- */
  await login('admin@besttimelearn.com', 'Admin@12345')
  await page.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
  await pause(500)
  const adminBody = await page.evaluate(() => document.body.innerText)
  check(
    "P1 admin table shows 'Santun Ray' and 'anyUser (Public)'",
    adminBody.includes('Santun Ray') && adminBody.includes('anyUser (Public)'),
  )
  check(
    "P9 old names 'Rafi Ahmed' / 'Nusrat Jahan' are gone from admin table",
    !adminBody.includes('Rafi Ahmed') && !adminBody.includes('Nusrat Jahan'),
  )
  await logout()

  /* ---------- P3 · password visibility toggle (login page) --------------- */
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  check(
    'P3 password input defaults to type=password',
    (await page.$eval('#password', (el) => el.getAttribute('type'))) === 'password',
  )
  await page.click('button[aria-label="পাসওয়ার্ড দেখো"]')
  check(
    'P3 eye toggle makes the password visible (type=text)',
    (await page.$eval('#password', (el) => el.getAttribute('type'))) === 'text',
  )
  await page.click('button[aria-label="পাসওয়ার্ড লুকাও"]')
  check(
    'P3 eye toggle hides the password again (type=password)',
    (await page.$eval('#password', (el) => el.getAttribute('type'))) === 'password',
  )

  /* ---------- P2/P4–P8 · profile customization --------------------------- */
  await setReactInput('#email', 'student@besttimelearn.com')
  await setReactInput('#password', 'Student@12345')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  await pause(400)

  await page.goto(BASE + '/profile', { waitUntil: 'networkidle2' })
  await pause(500)
  check(
    "P2 /profile shows the renamed student account ('Santun Ray')",
    (await page.evaluate(() => document.body.innerText)).includes('Santun Ray'),
  )

  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('এডিট করো'))
    button?.click()
  })
  await pause(400)
  check(
    'P4 edit modal opens with the current name prefilled',
    (await page.$eval('#profile-name', (el) => el.value)) === 'Santun Ray',
  )

  await setReactInput('#profile-name', 'Santun QA')
  await (await page.$('input[type="file"]')).uploadFile(`${tmp}/avatar.png`)
  await pause(600)
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('সেভ করো'))
    button?.click()
  })
  await pause(800)
  check(
    'P5/P6 save succeeds and shows the confirmation',
    (await page.evaluate(() => document.body.innerText)).includes('প্রোফাইল আপডেট হয়েছে'),
  )
  const account = await page.evaluate(() => {
    const accounts = JSON.parse(window.localStorage.getItem('btl.accounts') ?? '[]')
    return accounts.find((a) => a.email === 'student@besttimelearn.com')
  })
  check(
    "P5 stored account carries the new name 'Santun QA'",
    account?.name === 'Santun QA',
  )
  check(
    'P6 stored account carries an avatar data URL',
    typeof account?.avatarUrl === 'string' &&
      account.avatarUrl.startsWith('data:image/jpeg'),
  )
  check(
    'P6 topbar renders the uploaded avatar <img>',
    await page.evaluate(
      () => document.querySelectorAll('header img[alt]').length >= 1,
    ),
  )

  // reload — the change is durable (session re-read from the store)
  await page.reload({ waitUntil: 'networkidle2' })
  await pause(600)
  check(
    'P5 name persists after reload',
    (await page.evaluate(() => document.body.innerText)).includes('Santun QA'),
  )

  // remove the avatar again
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('এডিট করো'))
    button?.click()
  })
  await pause(400)
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('ছবি সরাও'))
    button?.click()
  })
  await pause(300)
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('সেভ করো'))
    button?.click()
  })
  await pause(800)
  const accountAfter = await page.evaluate(() => {
    const accounts = JSON.parse(window.localStorage.getItem('btl.accounts') ?? '[]')
    return accounts.find((a) => a.email === 'student@besttimelearn.com')
  })
  check('P7 avatar removal persists (initials fallback returns)', !accountAfter?.avatarUrl)

  // validation — a 2-char name is rejected
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('এডিট করো'))
    button?.click()
  })
  await pause(400)
  await setReactInput('#profile-name', 'An')
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('সেভ করো'))
    button?.click()
  })
  await pause(600)
  check(
    'P8 two-character name is rejected with an inline error',
    (await page.evaluate(() => document.body.innerText)).includes('কমপক্ষে ৩ অক্ষর'),
  )

  check('P10 no console errors / page errors', consoleErrors.length === 0)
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
