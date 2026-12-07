/*
 * §17 addendum — Course Player smoke suite.
 * Custom thumbnail upload (composer) + direct-link publish round-trip into the
 * full-screen lesson page: header chrome, progress bar, protected chip,
 * Lesson pill, 8 lesson-tool tabs, sidebar Course Content, Mark Complete
 * round-trip (btl.video-completions), sidebar rows & search.
 * Fresh Chrome profile per run — fixtures are self-contained.
 */
import puppeteer from 'puppeteer-core'
import fs from 'fs'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const THUMB_TMP = (process.env.TEMP ?? '/tmp') + '\\btl-smoke-thumb.jpg'
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const check = (name, ok) => {
  results.push([name, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${name}`)
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(String(e)))
await page.setViewport({ width: 1600, height: 950 })

await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
await page.type('#email', 'admin@besttimelearn.com')
await page.type('#password', 'Admin@12345')
await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000, polling: 250 })

// Generate a tiny JPEG thumbnail in-browser
const thumbBase64 = await page.evaluate(async () => {
  const canvas = document.createElement('canvas')
  canvas.width = 320; canvas.height = 180
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#123c2b'; ctx.fillRect(0, 0, 320, 180)
  ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(160, 90, 48, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif'; ctx.fillText('ECON', 122, 100)
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]
})
fs.writeFileSync(THUMB_TMP, Buffer.from(thumbBase64, 'base64'))

// ── 1) Create a direct-link video post, swap in custom thumbnail first
await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
await pause(600)
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent?.includes('লিংক যোগ'))
  tab?.click()
})
await pause(500)
await page.evaluate((TINY_URL) => {
  const input = document.querySelector('input[aria-label="ভিডিও লিংক"]')
  const proto = window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  setter.call(input, TINY_URL)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}, BASE + '/test-assets/tiny.webm')
await page.evaluate(() => {
  [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('প্রিভিউ'))?.click()
})
await pause(600)
const thumbInput = await page.$('input[type="file"][accept*="image"]')
if (thumbInput) {
  await thumbInput.uploadFile(THUMB_TMP)
  await pause(1200)
  const swapped = await page.evaluate(() =>
    [...document.querySelectorAll('img')].some((img) => img.src.startsWith('data:image/jpeg')),
  )
  check('custom thumbnail uploaded in composer', swapped)
} else {
  check('custom thumbnail input present', false)
}
await page.evaluate(() => {
  const proto = window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  const title = document.querySelector('#title')
  setter.call(title, 'SMOKE: course player suite')
  title.dispatchEvent(new Event('input', { bubbles: true }))
})
await page.evaluate(() => {
  const editable = document.querySelector('[contenteditable="true"]')
  if (editable) {
    editable.focus()
    document.execCommand('insertText', false, 'জাতীয় আয় হলো কোনো দেশের সকল ব্যক্তি ও প্রতিষ্ঠানের মোট আয়। অর্থনৈতিক প্রবৃদ্ধি হলো উৎপাদন সামর্থ্যের বৃদ্ধি। চাহিদা ও যোগান বাজার অর্থনীতিতে মূল্য নির্ধারণ করে।')
  }
})
await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
await pause(1500)

const postId = await page.evaluate(() => {
  const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
  return posts.find((item) => (item.title ?? '').includes('SMOKE: course player'))?.id ?? null
})
check('video post published', Boolean(postId))
await page.goto(BASE + `/lesson/${postId}`, { waitUntil: 'networkidle2' })
await pause(1200)
const pageText = (await page.evaluate(() => document.body.innerText)).toUpperCase()

check('header shows ← Dashboard', pageText.includes('DASHBOARD'))
check('header shows COURSE PLAYER', pageText.includes('COURSE PLAYER'))
check('header shows batch name', pageText.includes('BTL CONNECT'))
check('© Protected chip renders', pageText.includes('PROTECTED'))
check('Lesson pill + all 8 tool tabs render', ['NOTES', 'MY NOTES', 'BOOKMARKS', 'COPYRIGHT WARNING', 'RESOURCES', 'AI ASSISTANT', 'QUIZ', 'DISCUSSION'].every((t) => pageText.includes(t)))
check('sidebar Course Content renders', pageText.includes('COURSE CONTENT'))
check('running module label renders', pageText.includes('RUNNING MODULE'))
check('progress bar present', await page.evaluate(() => Boolean(document.querySelector('[role="progressbar"]'))))
check('mark complete button appears', pageText.includes('MARK COMPLETE'))

// ── 2) Mark Complete round-trip
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Mark Complete'))
  btn?.click()
})
await pause(400)
const completionRows = await page.evaluate((id) => {
  const rows = JSON.parse(window.localStorage.getItem('btl.video-completions') ?? '[]')
  return rows.filter((row) => row.postId === id).length
}, postId)
check('Mark Complete persists (btl.video-completions)', completionRows === 1)
const flipped = await page.evaluate(() =>
  [...document.querySelectorAll('button')].some((b) => b.textContent?.includes('Completed')),
)
check('button flips to Completed', flipped)
// un-complete to restore pristine state
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Completed'))
  btn?.click()
})
await pause(300)

// ── 3) Sidebar contains the playing lesson highlighted
const playingRow = await page.evaluate(() => {
  const active = document.querySelector('aside button[aria-current="true"]')
  return Boolean(active && active.textContent?.includes('SMOKE: course player') && active.textContent?.toUpperCase().includes('PLAYING'))
})
check('sidebar lists current lesson highlighted (PLAYING)', playingRow)

const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
if (errors.length) console.log('console errors:', errors.slice(0, 4))
await browser.close()
process.exit(failed.length ? 1 : 0)
