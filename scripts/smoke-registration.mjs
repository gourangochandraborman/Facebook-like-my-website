/**
 * Registration update — smoke test ("তুমি কে?" flow).
 *
 *   R1. /register renders the "তুমি কে?" question with 3 options
 *   R2. nothing chosen + submit → validation error "তুমি কে"
 *   R3. student path → batch dropdown appears with seeded Batch 1 & Batch 2
 *   R4. student submit without batch → "কোন ব্যাচের স্টুডেন্ট" error
 *   R5. team path → role dropdown (Mentor · Teacher · Support Mentor)
 *   R6. team submit without role → "তোমার রোল" error
 *   R7. external path → external checkbox appears; without tick → "স্টুডেন্ট নন" error
 *   R8. external happy path submits; stored request carries applicantKind=external
 *   R9. CMS & Settings → "ব্যাচ সমূহ" tab lists the registry (Batch 1, Batch 2)
 *  R10. admin can add a batch (Batch 7)
 *  R11. admin can rename it (ব্যাচ ৭)
 *  R12. admin can delete it; the row disappears from the registry
 *  R13. the new registry is consumed by the registration dropdown
 *  R14. verification center shows the seeded applicants' identity chips
 *  R15. admin panel (Accounts) shows chip for the demo accounts
 *  R16. no console errors
 *
 * Fresh browser profile per run → seeds are untouched. Read/write only inside
 * the ephemeral profile. Usage: dev server on BTL_SMOKE_BASE
 * (default http://localhost:5173), then `node scripts/smoke-registration.mjs`.
 */
import puppeteer from 'puppeteer-core'
import { writeFileSync, mkdirSync } from 'node:fs'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const tmp = 'scripts/.tmp'
mkdirSync(tmp, { recursive: true })
writeFileSync(
  `${tmp}/register-nid.png`,
  Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y2p3wAAAABJRU5ErkJggg==',
    'base64',
  ),
)
writeFileSync(`${tmp}/register-intro.mp4`, Buffer.alloc(2048, 1))

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })
const consoleErrors = []
page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
page.on('pageerror', (e) => consoleErrors.push(String(e)))

const results = []
const check = (label, ok) => {
  results.push([label, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${label}`)
}
const body = () => page.evaluate(() => document.body.innerText)
const setReactInput = (selector, value) =>
  page.evaluate(
    (s, v) => {
      const el = document.querySelector(s)
      if (!el) return false
      const prototype =
        el instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype
      const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    selector,
    value,
  )
const fillIdentity = async ({ nid, email, password }) => {
  await setReactInput('#name', 'Smoke Registration User')
  await setReactInput('#phone', '01788887777')
  await setReactInput('#email', email)
  await setReactInput('#nid', nid)
  await setReactInput('#password', password)
  await setReactInput('#confirmPassword', password)
  await setReactInput('#message', 'Smoke — registration update check.')
  await (await page.$('#nid-front')).uploadFile(`${tmp}/register-nid.png`)
  await (await page.$('#nid-back')).uploadFile(`${tmp}/register-nid.png`)
  await (await page.$('#video')).uploadFile(`${tmp}/register-intro.mp4`)
}
const submit = () =>
  page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
const login = async (email, password) => {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', email)
  await setReactInput('#password', password)
  await submit()
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  await page.waitForFunction(
    () => document.querySelectorAll('article').length > 0,
    { timeout: 10000 },
  )
  await pause(400)
}
const logout = async () => {
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const toggle = document.querySelector('[aria-label^="অ্যাকাউন্ট মেনু"]')
    toggle?.click()
    let button = null
    for (let i = 0; i < 20 && !button; i += 1) {
      await sleep(100)
      button = [...document.querySelectorAll('button')].find((b) =>
        (b.textContent ?? '').includes('লগআউট'))
    }
    button?.click()
  })
  await page.waitForFunction(() => !window.localStorage.getItem('btl.session'), {
    timeout: 10000,
  })
  await pause(300)
}

try {
  /* ================= R1–R7 · the "তুমি কে?" question ================= */
  await page.goto(BASE + '/register', { waitUntil: 'networkidle2' })
  await pause(500)

  const whoYouAreVisible = await page.evaluate(() => {
    const text = document.body.innerText
    return (
      text.includes('তুমি কে?') &&
      Boolean(document.querySelector('#applicantKind-btldit_student')) &&
      Boolean(document.querySelector('#applicantKind-btldit_team')) &&
      Boolean(document.querySelector('#applicantKind-external'))
    )
  })
  check('R1 /register shows "তুমি কে?" with the 3 options', whoYouAreVisible)

  await submit()
  await pause(400)
  check(
    'R2 submit without choosing → "তুমি কে" validation error',
    (await body()).includes('তুমি কে — তা বেছে নিন'),
  )

  // --- student path ---
  await page.click('#applicantKind-btldit_student')
  await pause(200)
  const batchInfo = await page.evaluate(() => {
    const select = document.querySelector('#batchName')
    const options = select ? [...select.querySelectorAll('option')].map((o) => o.value) : []
    return { present: Boolean(select), options }
  })
  check('R3 student path reveals batch dropdown', batchInfo.present)
  check(
    'R3 dropdown lists seeded batches (Batch 1, Batch 2)',
    batchInfo.options.includes('Batch 1') && batchInfo.options.includes('Batch 2'),
  )
  await fillIdentity({ nid: '1999888777666', email: 'smoke-student@example.com', password: 'Smoke@12345' })
  await page.click('#consent')
  await submit()
  await pause(500)
  check(
    'R4 student submit without batch → "কোন ব্যাচের স্টুডেন্ট" error',
    (await body()).includes('কোন ব্যাচের স্টুডেন্ট'),
  )
  await page.select('#batchName', 'Batch 1')
  await submit()
  await page.waitForFunction(() => location.pathname === '/feed' || document.body.innerText.includes('আবেদন জমা হয়েছে'), { timeout: 10000 }).catch(() => {})
  await pause(600)
  const kycStudent = await page.evaluate(() => {
    const requests = JSON.parse(window.localStorage.getItem('btl.requests') ?? '[]')
    return requests.find((r) => r.email === 'smoke-student@example.com')
  })
  check(
    'R4 stored request → applicantKind=btldit_student, batchName=Batch 1',
    kycStudent?.applicantKind === 'btldit_student' && kycStudent?.batchName === 'Batch 1',
  )

  // --- team path ---
  await page.goto(BASE + '/register', { waitUntil: 'networkidle2' })
  await pause(400)
  await page.click('#applicantKind-btldit_team')
  await pause(200)
  const teamInfo = await page.evaluate(() => {
    const select = document.querySelector('#teamRole')
    const options = select ? [...select.querySelectorAll('option')].map((o) => o.textContent) : []
    return { present: Boolean(select), options }
  })
  check('R5 team path reveals role dropdown', teamInfo.present)
  check(
    'R5 dropdown offers Mentor · Teacher · Support Mentor',
    ['Mentor', 'Teacher', 'Support Mentor'].every((label) =>
      teamInfo.options.some((option) => (option ?? '').includes(label)),
    ),
  )
  // role select must NOT leak batch select, and vice versa
  check(
    'R5 student-only batch dropdown stays hidden for team',
    await page.evaluate(() => !document.querySelector('#batchName')),
  )
  await fillIdentity({ nid: '1999777666555', email: 'smoke-team@example.com', password: 'Smoke@12345' })
  await page.click('#consent')
  await submit()
  await pause(400)
  check(
    'R6 team submit without role → "তোমার রোল" error',
    (await body()).includes('তোমার রোল'),
  )

  // --- external path (happy path, full submit) ---
  await page.goto(BASE + '/register', { waitUntil: 'networkidle2' })
  await pause(400)
  await page.click('#applicantKind-external')
  await pause(200)
  check(
    'R7 external path reveals the external checkbox (rest stays as before)',
    await page.evaluate(() => {
      const box = document.querySelector('#externalConfirmed')
      return Boolean(box) && !document.querySelector('#batchName') && !document.querySelector('#teamRole')
    }),
  )
  await fillIdentity({ nid: '1999666555444', email: 'smoke-external@example.com', password: 'Smoke@12345' })
  await page.click('#consent')
  await submit()
  await pause(400)
  check(
    'R7 external submit without ticking → "স্টুডেন্ট নন" error',
    (await body()).includes('স্টুডেন্ট নন'),
  )
  await page.click('#externalConfirmed')
  await submit()
  await pause(1200)
  check(
    'R8 external happy path submits (আবেদন জমা হয়েছে)',
    (await body()).includes('আবেদন জমা হয়েছে'),
  )
  const kycExternal = await page.evaluate(() => {
    const requests = JSON.parse(window.localStorage.getItem('btl.requests') ?? '[]')
    return requests.find((r) => r.email === 'smoke-external@example.com')
  })
  check(
    'R8 stored request → applicantKind=external (no batch/teamRole)',
    kycExternal?.applicantKind === 'external' &&
      !kycExternal?.batchName &&
      !kycExternal?.teamRole,
  )

  /* ================= R9–R13 · CMS & Settings → ব্যাচ সমূহ ================= */
  await login('admin@besttimelearn.com', 'Admin@12345')
  await page.goto(BASE + '/admin/cms', { waitUntil: 'networkidle2' })
  await pause(500)
  await page.evaluate(() => {
    const tab = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('ব্যাচ সমূহ'))
    tab?.click()
  })
  await pause(400)
  const cmsBody = await body()
  check(
    'R9 CMS shows "ব্যাচ সমূহ" with seeded Batch 1 & Batch 2 + usage counts',
    cmsBody.includes('BTLDIT ব্যাচ সমূহ') &&
      cmsBody.includes('Batch 1') &&
      cmsBody.includes('Batch 2') &&
      cmsBody.includes('টি আবেদন'),
  )

  // add Batch 7
  await setReactInput('[aria-label="নতুন ব্যাচের নাম"]', 'Batch 7')
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('যোগ করো'))
    button?.click()
  })
  await pause(500)
  check(
    'R10 admin can add Batch 7',
    (await body()).includes('Batch 7'),
  )

  // rename Batch 7 → ব্যাচ ৭
  await page.evaluate(() => {
    document.querySelector('[aria-label="Batch 7 — নাম বদল করো"]')?.click()
  })
  await pause(300)
  await setReactInput('#rename-target', 'ব্যাচ ৭')
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('সেভ করো'))
    button?.click()
  })
  await pause(500)
  check(
    'R11 admin can rename a batch (ব্যাচ ৭)',
    (await body()).includes('ব্যাচ ৭'),
  )

  // delete it — row button disappears
  await page.evaluate(() => {
    document.querySelector('[aria-label="ব্যাচ ৭ — মুছে ফেলো"]')?.click()
  })
  await pause(300)
  await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]')
    const button = [...(dialog?.querySelectorAll('button') ?? [])].find((b) =>
      (b.textContent ?? '').includes('মুছে ফেলো'))
    button?.click()
  })
  await pause(500)
  check(
    'R12 admin can delete a batch (row button gone)',
    await page.evaluate(
      () => !document.querySelector('[aria-label="ব্যাচ ৭ — মুছে ফেলো"]'),
    ),
  )

  // registration dropdown reflects the registry after add/rename/delete round-trip
  await logout()
  await page.goto(BASE + '/register', { waitUntil: 'networkidle2' })
  await pause(400)
  await page.click('#applicantKind-btldit_student')
  await pause(200)
  const batchesAfter = await page.evaluate(() => {
    const select = document.querySelector('#batchName')
    return select ? [...select.querySelectorAll('option')].map((o) => o.value) : []
  })
  check(
    'R13 dropdown consumes the managed registry (Batch 7 gone, defaults intact)',
    batchesAfter.includes('Batch 1') &&
      batchesAfter.includes('Batch 2') &&
      !batchesAfter.includes('Batch 7'),
  )

  /* ================= R14–R15 · admin review surfaces ================= */
  await login('admin@besttimelearn.com', 'Admin@12345')
  await page.goto(BASE + '/admin/security/verification', { waitUntil: 'networkidle2' })
  await pause(500)
  const verificationBody = await body()
  check(
    'R14 Verification Center shows seeded identity chips (BTLDIT স্টুডেন্ট / External / Mentor)',
    verificationBody.includes('BTLDIT স্টুডেন্ট') &&
      verificationBody.includes('External') &&
      verificationBody.includes('Mentor'),
  )

  await page.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
  await pause(500)
  const adminBody = await body()
  check(
    'R15 admin panel Accounts table shows identity chips',
    (adminBody.match(/BTLDIT স্টুডেন্ট/g) ?? []).length >= 1,
  )

  check('R16 no console errors / page errors', consoleErrors.length === 0)
  if (consoleErrors.length > 0) {
    console.log('    console errors:', consoleErrors.slice(0, 6))
  }
} catch (error) {
  console.error('SMOKE ERROR:', error)
  results.push(['suite completed without throwing', false])
} finally {
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length === 0 ? 0 : 1)
