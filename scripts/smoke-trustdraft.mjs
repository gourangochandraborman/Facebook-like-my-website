import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })
const errors = []
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})
page.on('pageerror', (error) => errors.push(error.message))
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const body = () => page.evaluate(() => document.body.innerText)
const testReason = `Automated trust-draft review ${Date.now()}`

async function setReactInput(selector, value) {
  await page.$eval(
    selector,
    (element, nextValue) => {
      const prototype =
        element instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype
      const setter = Object.getOwnPropertyDescriptor(
        prototype,
        'value',
      )?.set
      setter?.call(element, nextValue)
      element.dispatchEvent(new Event('input', { bubbles: true }))
    },
    value,
  )
}

async function clickReact(selector) {
  await page.$eval(selector, (element) => {
    element.click()
  })
}

async function login(email, password) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle2' })
  await setReactInput('#email', email)
  await setReactInput('#password', password)
  await clickReact('button[type="submit"]')
  await page.waitForFunction(() => location.pathname === '/feed', {
    timeout: 8000,
  })
  await pause(300)
}

// Student submits a deletion request with reauthentication.
await login('student@besttimelearn.com', 'Student@12345')
await page.goto(`${BASE}/settings/delete-account`, {
  waitUntil: 'networkidle2',
})
await setReactInput('#delete-password', 'Student@12345')
await setReactInput('#delete-reason', testReason)
await clickReact('input[type="checkbox"]')
await page.evaluate(() => {
  const button = Array.from(document.querySelectorAll('button')).find((item) =>
    item.textContent?.includes('Deletion request জমা দাও'),
  )
  button?.click()
})
await pause(400)
await page.evaluate(() => {
  const dialog = Array.from(document.querySelectorAll('[role="dialog"]')).at(-1)
  const button = Array.from(dialog?.querySelectorAll('button') ?? []).find(
    (item) => item.textContent?.includes('হ্যাঁ, জমা দাও'),
  )
  button?.click()
})
await pause(1200)
const submitted = await body()
console.log(
  'DELETE REQUEST:',
  submitted.includes('Deletion request pending review') ? 'PASS' : 'FAIL',
)

// Admin reviews it in the dedicated Security Center.
await page.evaluate(() => localStorage.removeItem('btl.session'))
await login('admin@besttimelearn.com', 'Admin@12345')
await page.goto(`${BASE}/admin/security/trust-vault`, {
  waitUntil: 'networkidle2',
})
await pause(500)
const vaultText = await body()
console.log(
  'TRUST-DRAFT VISIBLE:',
  vaultText.includes('Trust-Draft Vault') && vaultText.includes(testReason)
    ? 'PASS'
    : 'FAIL',
)

await setReactInput(
  '#vault-note',
  'Automated review complete; deletion approved for QA.',
)
await page.evaluate(() => {
  const button = Array.from(document.querySelectorAll('button')).find((item) =>
    item.textContent?.includes('Deletion approve'),
  )
  button?.click()
})
await pause(300)
await page.evaluate(() => {
  const dialog = Array.from(document.querySelectorAll('[role="dialog"]')).at(-1)
  const button = Array.from(dialog?.querySelectorAll('button') ?? []).find(
    (item) => item.textContent?.includes('Approve deletion'),
  )
  button?.click()
})
await pause(800)
const afterDelete = await body()
console.log(
  'ACCOUNT DELETED:',
  afterDelete.includes('Deletion approved') ? 'PASS' : 'FAIL',
)
console.log(
  'SNAPSHOT KEPT:',
  afterDelete.includes('Trust-Draft') &&
    afterDelete.includes('REVIEW NOTE') &&
    afterDelete.includes('Automated review complete')
    ? 'PASS'
    : 'FAIL',
)

console.log('ERRORS:', errors.length ? errors.join(' | ') : 'none')
await browser.close()
