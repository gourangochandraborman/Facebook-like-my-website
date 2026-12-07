import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? process.env.BASE_URL ?? 'http://localhost:5173'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})

const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })

const errors = []
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`)
})
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))

async function visit(path) {
  await page.goto(BASE + path, { waitUntil: 'networkidle2' })
  await new Promise((resolve) => setTimeout(resolve, 400))
  const text = await page.evaluate(() => document.body.innerText.slice(0, 220))
  console.log(`\n=== ${path} ===`)
  console.log(text.replace(/\n+/g, ' | ').slice(0, 200))
  return text
}

await visit('/')
await visit('/register')
await visit('/login')

// Log in as the demo admin.
await page.type('#email', 'admin@besttimelearn.com')
await page.type('#password', 'Admin@12345')
await Promise.all([
  page.click('button[type="submit"]'),
  page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {}),
])
await new Promise((resolve) => setTimeout(resolve, 800))
console.log('\n=== after login ===')
console.log(page.url())
const feedText = await page.evaluate(() => document.body.innerText.slice(0, 300))
console.log(feedText.replace(/\n+/g, ' | ').slice(0, 260))

await visit('/admin')
await visit('/create')
await visit('/profile')
await visit('/notifications')
await visit('/saved')

console.log('\n=== console/page errors ===')
console.log(errors.length ? errors.join('\n') : 'none')

await browser.close()
