import puppeteer from 'puppeteer-core'
import { writeFileSync, mkdirSync } from 'node:fs'

const BASE = process.env.BTL_SMOKE_BASE ?? process.env.BASE_URL ?? 'http://localhost:5173'
const tmp = 'scripts/.tmp'
mkdirSync(tmp, { recursive: true })
writeFileSync(
  `${tmp}/passport.png`,
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y2p3wAAAABJRU5ErkJggg==',
    'base64',
  ),
)
writeFileSync(`${tmp}/intro.mp4`, Buffer.alloc(2048, 1))

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})

const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(e.message))

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const body = () => page.evaluate(() => document.body.innerText)

async function go(path) {
  await page.goto(BASE + path, { waitUntil: 'networkidle2' })
  // Lazy route chunks (Suspense) resolve asynchronously — wait for painted content.
  await page
    .waitForFunction(() => document.body.innerText.trim().length > 80, { timeout: 10000 })
    .catch(() => {})
  await pause(400)
}

// ---------- 1. Registration (public) ----------
const smokeEmail = `smoke${Date.now()}@example.com`
await go('/register')
await page.type('#name', 'Smoke Test User')
await page.type('#phone', '01799999999')
await page.type('#email', smokeEmail)
await page.select('#docType', 'nid')
await page.type('#nid', '1995123456789')
await (await page.$('#nid-front')).uploadFile(`${tmp}/passport.png`)
await (await page.$('#nid-back')).uploadFile(`${tmp}/passport.png`)
await (await page.$('#video')).uploadFile(`${tmp}/intro.mp4`)
await page.type('#password', 'Smoke@12345')
await page.type('#confirmPassword', 'Smoke@12345')
await page.type('#message', 'Automated smoke test application.')
// "তুমি কে?" — external path (বাকি সব আগের মতো)
await page.click('#applicantKind-external')
await page.click('#externalConfirmed')
await page.click('#consent')
await page.click('button[type="submit"]')
await pause(1500)
const afterRegister = await body()
console.log('REGISTER:', afterRegister.includes('আবেদন জমা হয়েছে') ? 'PASS' : 'FAIL')
console.log('  pending badge:', afterRegister.includes('Pending Review') ? 'PASS' : 'FAIL')
console.log(
  '  request ID shown:',
  afterRegister.includes('BTL-') ? 'PASS' : 'FAIL',
)
const kyc = await page.evaluate((email) => {
  const requests = JSON.parse(localStorage.getItem('btl.requests') || '[]')
  return requests.find((request) => request.email === email)
}, smokeEmail)
console.log(
  'KYC METADATA:',
  kyc?.docType === 'nid' &&
    kyc?.nidFrontFileName &&
    kyc?.nidBackFileName &&
    kyc?.consentAt &&
    kyc?.reviewState === 'pending'
    ? 'PASS'
    : 'FAIL',
)

// ---------- 2. Admin login ----------
await go('/login')
await page.type('#email', 'admin@besttimelearn.com')
await page.type('#password', 'Admin@12345')
await page.click('button[type="submit"]')
await page.waitForFunction(() => location.pathname === '/feed', { timeout: 8000 })
console.log('LOGIN:', 'PASS')

// ---------- 3. Review and approve the submitted application ----------
await go('/admin/security/verification')
await page.type('input[aria-label="আবেদন খুঁজুন"]', smokeEmail)
// Search is debounced — wait for the matching review link to actually appear.
await page.waitForFunction(
  () =>
    [...document.querySelectorAll('a')].some((a) =>
      (a.getAttribute('href') ?? '').startsWith('/admin/security/verification/req-'),
    ),
  { timeout: 10000 },
)
await page.evaluate(() => {
  const link = Array.from(document.querySelectorAll('a')).find((item) =>
    item.getAttribute('href')?.startsWith('/admin/security/verification/req-'),
  )
  link?.click()
})
await page.waitForFunction(
  () => location.pathname.startsWith('/admin/security/verification/req-'),
  { timeout: 8000 },
)
// The pathname changes instantly while the Suspense fallback still renders —
// wait for the actual review page (its Approve button) to mount.
await page.waitForFunction(
  () =>
    [...document.querySelectorAll('button')].some((b) =>
      (b.textContent ?? '').includes('Approve application'),
    ),
  { timeout: 12000 },
)
await page.evaluate(() => {
  document
    .querySelectorAll('input[type="checkbox"]')
    .forEach((checkbox) => checkbox.click())
})
await pause(200)
await page.evaluate(() => {
  const button = Array.from(document.querySelectorAll('button')).find((item) =>
    item.textContent?.includes('Approve application'),
  )
  button?.click()
})
await pause(250)
await page.evaluate(() => {
  const dialog = Array.from(document.querySelectorAll('[role="dialog"]')).at(-1)
  const button = Array.from(dialog?.querySelectorAll('button') ?? []).find(
    (item) => item.textContent?.trim().includes('Approve'),
  )
  button?.click()
})
await pause(800)
const afterApprove = await body()
console.log(
  'APPROVE:',
  afterApprove.includes('আবেদন অনুমোদিত হয়েছে') ||
    afterApprove.includes('Approved')
    ? 'PASS'
    : 'FAIL',
)

// ---------- 4. Registration lock ----------
await go('/admin/security')
await page.evaluate(() => {
  const sw = document.querySelector('button[aria-label="রেজিস্ট্রেশন চালু/বন্ধ"]')
  sw?.click()
})
await pause(400)
await page.evaluate(() => {
  const buttons = Array.from(document.querySelectorAll('button'))
  buttons.find((b) => b.textContent?.includes('তালা লাগাও'))?.click()
})
await pause(500)
await go('/register')
const locked = await body()
console.log('LOCK:', locked.includes('রেজিস্ট্রেশন এখন বন্ধ') ? 'PASS' : 'FAIL')

// unlock again
await go('/admin/security')
await page.evaluate(() => {
  document.querySelector('button[aria-label="রেজিস্ট্রেশন চালু/বন্ধ"]')?.click()
})
await pause(300)
await page.evaluate(() => {
  const buttons = Array.from(document.querySelectorAll('button'))
  buttons.find((b) => b.textContent?.includes('চালু করো'))?.click()
})
await pause(500)
await go('/register')
console.log('UNLOCK:', (await body()).includes('অ্যাকাউন্টের জন্য আবেদন') ? 'PASS' : 'FAIL')

// ---------- 5. Create a post ----------
await go('/create')
await page.type('#title', 'Smoke Test Plan — Day 1')
await page.type('#body', 'This post was created by the automated smoke test to verify the feed flow.')
await page.type('#tags', 'SmokeTest, QA')
await page.click('button[type="submit"]')
await page.waitForFunction(() => location.pathname === '/feed', { timeout: 8000 })
// Feed intentionally shows skeletons for ~650ms after mount — wait past it.
await pause(1100)
const feed = await body()
console.log('CREATE POST:', feed.includes('Smoke Test Plan — Day 1') ? 'PASS' : 'FAIL')

console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none')
await browser.close()
