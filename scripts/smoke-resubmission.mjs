import puppeteer from 'puppeteer-core'
import { writeFileSync, mkdirSync } from 'node:fs'

const BASE = process.env.BASE_URL || 'http://localhost:4174'
const tmp = 'scripts/.tmp'
mkdirSync(tmp, { recursive: true })
writeFileSync(
  `${tmp}/resubmit-check.png`,
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y2p3wAAAABJRU5ErkJggg==',
    'base64',
  ),
)
writeFileSync(`${tmp}/resubmit-check.mp4`, Buffer.alloc(2048, 1))

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
const errors = []
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})
page.on('pageerror', (error) => errors.push(error.message))
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const body = () => page.evaluate(() => document.body.innerText)

async function setReactInput(selector, value) {
  await page.$eval(selector, (element, nextValue) => {
    const prototype = element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype
    const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set
    setter?.call(element, nextValue)
    element.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
}

// Seeded resubmission applicant: Jahid Hossain / req-1005.
await page.goto(`${BASE}/application-status`, { waitUntil: 'networkidle2' })
await setReactInput('#status-ref', 'BTL-2026-1005')
await setReactInput('#status-phone', '+8801777777777')
await page.$eval('button[type="submit"]', (button) => button.click())
await pause(500)
console.log(
  'RESUBMISSION STATUS:',
  (await body()).includes('Resubmission') ? 'PASS' : 'FAIL',
)
await page.evaluate(() => {
  const button = Array.from(document.querySelectorAll('button')).find((item) =>
    item.textContent?.includes('আবার জমা দাও'),
  )
  button?.click()
})
await page.waitForFunction(() => location.pathname === '/register')
await pause(500)
const resubmissionBody = await body()
console.log(
  'RESUBMISSION MODE:',
  resubmissionBody.includes('Resubmission mode') &&
    resubmissionBody.includes('BTL-2026-1005')
    ? 'PASS'
    : 'FAIL',
)
console.log(
  'PASSWORD HIDDEN:',
  (await page.$('#password')) === null ? 'PASS' : 'FAIL',
)
console.log(
  'EMAIL DISABLED:',
  (await page.$eval('#email', (el) => el.disabled)) ? 'PASS' : 'FAIL',
)
console.log(
  'PHONE DISABLED:',
  (await page.$eval('#phone', (el) => el.disabled)) ? 'PASS' : 'FAIL',
)

await setReactInput('#nid', '1997123456783')
await (await page.$('#nid-front')).uploadFile(`${tmp}/resubmit-check.png`)
await (await page.$('#nid-back')).uploadFile(`${tmp}/resubmit-check.png`)
await (await page.$('#video')).uploadFile(`${tmp}/resubmit-check.mp4`)
await setReactInput('#message', 'ভালো আলোতে আবার ভিডিও দিলাম।')
await page.$eval('#consent', (checkbox) => checkbox.click())
await page.$eval('button[type="submit"]', (button) => button.click())
await pause(1800)
const submitted = await body()
console.log(
  'RESUBMISSION SUBMIT:',
  submitted.includes('আবেদন জমা হয়েছে') ? 'PASS' : 'FAIL',
)
const saved = await page.evaluate(() => {
  const requests = JSON.parse(localStorage.getItem('btl.requests') || '[]')
  return requests.find((request) => request.id === 'req-1005')
})
console.log(
  'REQUEST UPDATED IN PLACE:',
  saved?.reviewState === 'pending' &&
    saved?.reviewNote === undefined &&
    saved?.nidFrontFileName === 'resubmit-check.png' &&
    saved?.nidBackFileName === 'resubmit-check.png' &&
    saved?.videoFileName === 'resubmit-check.mp4'
    ? 'PASS'
    : 'FAIL',
)
console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none')
await browser.close()
