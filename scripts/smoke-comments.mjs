// Smoke test: demo-mode comments + save/bookmark flow.
// Usage: node scripts/smoke-comments.mjs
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

async function go(path) {
  await page.goto(BASE + path, { waitUntil: 'networkidle2' })
  // Lazy route chunks (Suspense) resolve asynchronously — wait for painted content.
  await page
    .waitForFunction(() => document.body.innerText.trim().length > 80, { timeout: 10000 })
    .catch(() => {})
  await pause(700)
}

// ---------- 1. Login as the seeded demo student ----------
await go('/login')
await page.type('#email', 'student@besttimelearn.com')
await page.type('#password', 'Student@12345')
await page.click('button[type="submit"]')
await pause(1500)
const afterLogin = await body()
console.log(
  'LOGIN:',
  (await page.url()).includes('/feed') || afterLogin.includes('সব পোস্ট')
    ? 'PASS'
    : 'FAIL',
)

// ---------- 2. Open comments on the "Day 42" post, seed comments visible ----------
const clicked = await page.evaluate(
  () => {
    const cards = Array.from(document.querySelectorAll('article'))
    const card = cards.find((a) => a.textContent?.includes('আজকের স্টাডি প্ল্যান'))
    const commentBtn = card
      ? Array.from(card.querySelectorAll('button')).find((b) => b.textContent.trim().startsWith('Comment'))
      : null
    if (commentBtn) {
      commentBtn.click()
      return true
    }
    return false
  },
)
await pause(600)
const withComments = await body()
console.log('OPEN COMMENTS:', clicked ? 'PASS' : 'FAIL')
console.log(
  'SEED COMMENTS EMPTY (honest zero-engagement seed):',
  withComments.includes('এখনো কোনো কমেন্ট নেই') ? 'PASS' : 'FAIL',
)

// ---------- 3. Add a comment and see it appear ----------
const marker = `smoke comment ${Date.now()}`
await page.evaluate((text) => {
  const el = document.querySelector('[aria-label="কমেন্ট লিখুন"]')
  if (!el) return
  if (el.isContentEditable) {
    el.textContent = text
    el.dispatchEvent(new Event('input', { bubbles: true }))
    return
  }
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value',
  ).set
  setter.call(el, text)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}, marker)
await pause(300)
await page.evaluate(() => {
  document.querySelector('button[aria-label="কমেন্ট পাঠাও"]')?.click()
})
await pause(600)
const afterAdd = await body()
console.log('ADD COMMENT:', afterAdd.includes(marker) ? 'PASS' : 'FAIL')

// ---------- 4. Delete our comment again ----------
const deleted = await page.evaluate(
  () => {
    const rows = Array.from(document.querySelectorAll('li')).filter((li) =>
      li.textContent?.includes('smoke comment'),
    )
    for (const row of rows) {
      const del = row.querySelector('button[aria-label="কমেন্ট মুছো"]')
      if (del) del.click()
    }
    return rows.length
  },
)
await pause(600)
const afterDelete = await body()
console.log(
  'DELETE COMMENT:',
  deleted > 0 && !afterDelete.includes(marker) ? 'PASS' : 'FAIL',
)

// ---------- 5. Save the "Day 42" post, visit /saved, then unsave ----------
const savedClicked = await page.evaluate(() => {
  const cards = Array.from(document.querySelectorAll('article'))
  const card = cards.find((a) => a.textContent?.includes('আজকের স্টাডি প্ল্যান'))
  const saveBtn = card
    ? Array.from(card.querySelectorAll('button')).find((b) =>
        b.getAttribute('aria-pressed') !== null && b.textContent.includes('Save'),
      )
    : null
  if (saveBtn) {
    saveBtn.click()
    return true
  }
  return false
})
await pause(400)
await go('/saved')
const savedPage = await body()
console.log('SAVE TOGGLE:', savedClicked ? 'PASS' : 'FAIL')
console.log(
  'SAVED LISTS POST:',
  savedPage.includes('আজকের স্টাডি প্ল্যান') ? 'PASS' : 'FAIL',
)
await go('/feed')
const unsavedClicked = await page.evaluate(() => {
  const saveBtn = Array.from(document.querySelectorAll('button')).find(
    (b) => b.getAttribute('aria-pressed') === 'true' && b.textContent.includes('Save'),
  )
  if (saveBtn) {
    saveBtn.click()
    return true
  }
  return false
})
await pause(400)
await go('/saved')
const savedEmpty = await body()
console.log('UNSAVE:', unsavedClicked ? 'PASS' : 'FAIL')
console.log(
  'SAVED EMPTY AGAIN:',
  !savedEmpty.includes('আজকের স্টাডি প্ল্যান') ? 'PASS' : 'FAIL',
)

console.log('ERRORS:', errors.length ? errors : 'none')
await browser.close()
process.exit(errors.length ? 1 : 0)
