// Smoke test: 13_Search.md — Part 6 (Finalization · Accessibility & performance).
//   §41 Keyboard  — Home/End jump to first/last option; Arrow keys move; Escape closes
//   §41 Combobox  — desktop: input role=combobox + aria-expanded/controls/autocomplete/activedescendant;
//                   options carry role=option + aria-selected; mobile: dialog semantics, no combobox
//   §41 Reader    — every option has a non-empty accessible name; aria-live count region exists
//   §41 Mobile    — full-screen overlay (role=dialog aria-modal) opens on focus, Escape closes
// Usage: dev server on :5173, then `node scripts/smoke-search-part6.mjs`
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})

const results = []
const check = (name, ok) => {
  results.push([name, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${name}`)
}

async function login(page, email, password) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await page.type('#email', email)
  await page.type('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000, polling: 250 })
  await pause(800)
}

const page = await browser.newPage()
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(String(e)))
await page.setViewport({ width: 1440, height: 900 })
await login(page, 'user@besttimelearn.com', 'User@12345')

// ── §41 Desktop combobox semantics ──────────────────────────────────────────
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(600)
await page.keyboard.press('/')
await pause(400)
check('input exposes combobox semantics after opening', await page.evaluate(() => {
  const el = document.querySelector('input[role="combobox"]')
  return el?.getAttribute('role') === 'combobox'
    && el?.getAttribute('aria-expanded') === 'true'
    && el?.getAttribute('aria-controls') === 'global-search-listbox'
    && el?.getAttribute('aria-autocomplete') === 'list'
}))
await page.type('input[aria-label="গ্লোবাল সার্চ"]', 'React')
await pause(600)
check('listbox is rendered with aria options', await page.evaluate(() => {
  const list = document.querySelector('#global-search-listbox[role="listbox"]')
  const options = list?.querySelectorAll('[role="option"]') ?? []
  return Boolean(list) && options.length >= 1
}))
check('every option has a non-empty accessible name', await page.evaluate(() =>
  [...document.querySelectorAll('#global-search-listbox [role="option"]')]
    .every((el) => (el.textContent ?? '').trim().length > 0),
))
check('aria-live result-count region exists', await page.evaluate(() =>
  Boolean(document.querySelector('[data-testid="global-search-count"][role="status"]')),
))

const firstOptionId = await page.evaluate(() =>
  document.querySelector('#global-search-listbox [role="option"]')?.getAttribute('id') ?? null,
)
check('options carry stable DOM ids', Boolean(firstOptionId))

await page.keyboard.press('ArrowDown')
await pause(250)
check('ArrowDown sets aria-activedescendant to the first option', await page.evaluate(
  (expected) => (document.querySelector('input[role="combobox"]')?.getAttribute('aria-activedescendant') ?? null) === expected,
  firstOptionId,
))
check('first option reports aria-selected=true', await page.evaluate(
  (id) => document.getElementById(id)?.getAttribute('aria-selected') === 'true',
  firstOptionId,
))

const lastOptionId = await page.evaluate(() => {
  const options = document.querySelectorAll('#global-search-listbox [role="option"]')
  return options[options.length - 1]?.getAttribute('id') ?? null
})
await page.keyboard.press('End')
await pause(250)
check('End jumps to the last option', await page.evaluate(
  (expected) => (document.querySelector('input[role="combobox"]')?.getAttribute('aria-activedescendant') ?? null) === expected && expected !== null,
  lastOptionId,
))
await page.keyboard.press('Home')
await pause(250)
check('Home jumps back to the first option', await page.evaluate(
  (expected) => (document.querySelector('input[role="combobox"]')?.getAttribute('aria-activedescendant') ?? null) === expected,
  firstOptionId,
))
await page.keyboard.press('Escape')
await pause(200)
check('Escape closes the listbox and collapses the combobox', await page.evaluate(() => {
  const el = document.querySelector('input[role="combobox"]')
  return !document.querySelector('#global-search-listbox') && el?.getAttribute('aria-expanded') === 'false'
}))

// ── §41 Mobile overlay stays a dialog, not a combobox ───────────────────────
await page.setViewport({ width: 390, height: 844 })
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(600)
await page.evaluate(() => {
  const mobileInput = [...document.querySelectorAll('input[aria-label="গ্লোবাল সার্চ"]')]
    .find((el) => el.offsetParent !== null)
  mobileInput?.focus()
})
await pause(500)
check('mobile focus opens the full-screen overlay (dialog)', await page.evaluate(() => {
  const overlay = document.querySelector('[data-testid="global-search-overlay"]')
  return overlay?.getAttribute('role') === 'dialog' && overlay?.getAttribute('aria-modal') === 'true'
}))
check('mobile input is not a combobox', await page.evaluate(() => {
  const overlayInput = document.querySelector('[data-testid="global-search-overlay"] input')
  return overlayInput?.getAttribute('role') !== 'combobox' &&
    !overlayInput?.hasAttribute('aria-activedescendant')
}))
await page.keyboard.press('Escape')
await pause(300)
check('Escape closes the overlay', await page.evaluate(() => !document.querySelector('[data-testid="global-search-overlay"]')))

await page.setViewport({ width: 1440, height: 900 })

check('no page errors', errors.length === 0)
if (errors.length) console.log('ERRORS:', errors)
const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
await browser.close()
process.exit(failed.length ? 1 : 0)
