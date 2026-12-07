import puppeteer from 'puppeteer-core'
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const BASE = 'http://localhost:5173'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('PAGE EXCEPTION:', String(e)))
page.on('pageerror', (e) => console.log('PAGE ERROR:', String(e)))
await page.setViewport({ width: 1440, height: 950 })
await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
await page.type('#email', 'admin@besttimelearn.com')
await page.type('#password', 'Admin@12345')
await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000, polling: 250 })
// seed a platform video post directly in store (skip 6-minute create flow)
await page.evaluate(() => {
  const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
  const p = posts. find((item) => (item.title ?? '').includes('SMOKE: v4'))
  console.log('v4 post exists:', Boolean(p))
})
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(800)
const labels = await page.evaluate(() =>
  [...document.querySelectorAll('button')].map((b) => b.getAttribute('aria-label')).filter(Boolean),
)
console.log('button aria-labels containing lesson:', labels.filter((l) => l.includes('লেশন')))
console.log('total buttons:', labels.length)
await browser.close()
