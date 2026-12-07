// Smoke test: Search (feed filtering) + comment → author notification (demo).
// Usage: node scripts/smoke-search.mjs   (BASE_URL env overrides; default 5173)
import puppeteer from 'puppeteer-core'

const BASE = process.env.BASE_URL || 'http://localhost:5173'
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

const setInput = (selector, value) =>
  page.evaluate(
    (sel, text) => {
      const el = document.querySelector(sel)
      if (!el) return false
      if (el.isContentEditable) {
        el.textContent = text
        el.dispatchEvent(new Event('input', { bubbles: true }))
        return true
      }
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value',
      ).set
      setter.call(el, text)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    selector,
    value,
  )

async function loginAs(email, password) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setInput('#email', email)
  await setInput('#password', password)
  await page.evaluate(() => {
    document.querySelector('button[type="submit"]')?.click()
  })
  await pause(1800)
}

// ---------- 1. Login as the demo student ----------
await loginAs('student@besttimelearn.com', 'Student@12345')
console.log('LOGIN:', (await page.url()).includes('/feed') ? 'PASS' : 'FAIL')

// ---------- 2. Type 'react' in search → feed filters ----------
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(500)
const typed = await setInput('input[aria-label="গ্লোবাল সার্চ"]', 'react')
await pause(600)
const afterSearch = await body()
console.log('SEARCH TYPED:', typed ? 'PASS' : 'FAIL')
console.log(
  'URL HAS q=react:',
  (await page.url()).includes('q=react') ? 'PASS' : 'FAIL',
)
console.log(
  'RESULT CHIP + React post:',
  afterSearch.includes('টি ফলাফল') && afterSearch.includes('আজকের স্টাডি প্ল্যান')
    ? 'PASS'
    : 'FAIL',
)

// ---------- 3. Gibberish search → search-specific empty state ----------
await setInput('input[aria-label="গ্লোবাল সার্চ"]', 'xyzzy_no_post_xyz')
await pause(600)
const gibberish = await body()
console.log(
  'SEARCH EMPTY STATE:',
  gibberish.includes('‘xyzzy_no_post_xyz’ দিয়ে কোনো পোস্ট নেই') ? 'PASS' : 'FAIL',
)

// ---------- 4. Clear search via × button ----------
await page.evaluate(() => {
  const btn = document.querySelector('button[aria-label="সার্চ মুছো"]')
  if (btn) btn.click()
})
await pause(500)
const afterClear = await body()
console.log(
  'CLEAR SEARCH:',
  !afterClear.includes('টি ফলাফল') && afterClear.includes('সব পোস্ট')
    ? 'PASS'
    : 'FAIL',
)

// ---------- 5. Comment on the admin's announcement post ----------
// search 'announcement' → only admin's post visible; open its comments; add one
await setInput('input[aria-label="গ্লোবাল সার্চ"]', 'announcement')
await pause(500)
const openBtn = await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll('button')).find((b) =>
    b.textContent.trim().startsWith('Comment'),
  )
  if (btn) {
    btn.click()
    return true
  }
  return false
})
await pause(500)
const commentMarker = `notif test ${Date.now()}`
await setInput('[aria-label="কমেন্ট লিখুন"]', commentMarker)
await pause(200)
await page.evaluate(() => {
  document.querySelector('button[aria-label="কমেন্ট পাঠাও"]')?.click()
})
await pause(700)
const afterComment = await body()
console.log('COMMENT ON ADMIN POST:', afterComment.includes(commentMarker) ? 'PASS' : 'FAIL')
console.log('OPEN COMMENTS BUTTON:', openBtn ? 'PASS' : 'FAIL')

// ---------- 6. Reload as admin → notification arrived ----------
await page.evaluate(() => localStorage.removeItem('btl.session'))
await loginAs('admin@besttimelearn.com', 'Admin@12345')
await page.goto(BASE + '/notifications', { waitUntil: 'networkidle2' })
await pause(500)
const notifPage = await body()
console.log(
  'ADMIN GOT COMMENT NOTIFICATION:',
  notifPage.includes('নতুন কমেন্ট') ? 'PASS' : 'FAIL',
)

console.log('ERRORS:', errors.length ? errors : 'none')
await browser.close()
process.exit(errors.length ? 1 : 0)
