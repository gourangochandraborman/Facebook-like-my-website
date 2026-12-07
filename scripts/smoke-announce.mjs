import puppeteer from 'puppeteer-core'
const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true, args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const body = () => page.evaluate(() => document.body.innerText)
const setReactInput = (sel, value) => page.evaluate((s, v) => {
  const el = document.querySelector(s)
  if (el && el.isContentEditable) {
    el.textContent = v
    el.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  }
  const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  setter.call(el, v)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  return true
}, sel, value)
const loginAs = async (email, password) => {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', email)
  await setReactInput('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
}

// 1) Admin creates a uniquely-titled public post
const marker = `Announce Smoke ${Date.now()}`
await loginAs('admin@besttimelearn.com', 'Admin@12345')
await pause(1000)
await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
await pause(400)
await setReactInput('#title', marker)
await setReactInput('#body', 'This is an automated smoke-test announcement for the feed.')
await page.type('#tags', 'Announcement')
await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('পোস্ট করো'))
  btn?.click()
})
await page.waitForFunction(() => location.pathname === '/feed', { timeout: 8000 })
await pause(1000)
console.log('ANNOUNCE CREATED:', (await body()).includes(marker) ? 'PASS' : 'FAIL')

// 2) Student opens notifications — broadcast should be there (unread)
await page.evaluate(() => localStorage.removeItem('btl.session'))
await loginAs('student@besttimelearn.com', 'Student@12345')
await pause(900)
await page.goto(BASE + '/notifications', { waitUntil: 'networkidle2' })
await pause(700)
const studentNotifs = await body()
console.log('STUDENT GOT ANNOUNCEMENT:', studentNotifs.includes('নতুন ঘোষণা') && studentNotifs.includes(marker) ? 'PASS' : 'FAIL')
console.log('STUDENT UNREAD BADGE > 0:', studentNotifs.includes('অপঠিত') ? 'PASS' : 'FAIL')

// 3) Basic user also receives it
await page.evaluate(() => localStorage.removeItem('btl.session'))
await loginAs('user@besttimelearn.com', 'User@12345')
await pause(900)
await page.goto(BASE + '/notifications', { waitUntil: 'networkidle2' })
await pause(700)
const userNotifs = await body()
console.log('USER GOT ANNOUNCEMENT:', userNotifs.includes('নতুন ঘোষণা') && userNotifs.includes(marker) ? 'PASS' : 'FAIL')

// 4) Admin does NOT get own announcement
await page.evaluate(() => localStorage.removeItem('btl.session'))
await loginAs('admin@besttimelearn.com', 'Admin@12345')
await pause(900)
await page.goto(BASE + '/notifications', { waitUntil: 'networkidle2' })
await pause(700)
const adminNotifs = await body()
console.log('ADMIN EXCLUDED:', !adminNotifs.includes(marker) ? 'PASS' : 'FAIL')

console.log('ERRORS:', errors.length ? errors : 'none')
await browser.close()
process.exit(errors.length ? 1 : 0)
