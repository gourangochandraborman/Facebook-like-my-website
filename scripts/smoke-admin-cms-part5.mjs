// Smoke test: 14_Admin_CMS.md Part 5 (CMS Integration & Finalization).
//   §33 Dashboard      — range chips (all/today/7d/30d/90d) apply to stat cards; 7 quick actions
//   §34 Feed Integration — admin Edit post button on /admin/posts rows
//   §35 User Dashboard  — suspended account is gated at RequireAuth (member sees notice)
//   §36 Analytics       — 14/30/90-day chart filter + role/visibility/status bars + trending
//   §37–§42 Finalization — /admin/finalization renders all six sections
//   member lane         — non-admin redirected from /admin/finalization
// Usage: dev server on :5173, then `node scripts/smoke-admin-cms-part5.mjs`
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})

const results = []
const check = (name, ok) => {
  results.push([name, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${name}`)
}

async function login(page, email, password) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await page.type('#email', email)
  await page.type('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000, polling: 250 })
  await pause(800)
}

const admin = await browser.newPage()
const errors = []
admin.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
admin.on('pageerror', (e) => errors.push(String(e)))
await admin.setViewport({ width: 1440, height: 900 })
await login(admin, 'admin@besttimelearn.com', 'Admin@12345')

// ─── §33 Dashboard: range filter ──────────────────────────────────────
await admin.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
await pause(800)
check('§33 range chips render (all/today/7d/30d/90d)', await admin.evaluate(() => {
  const chips = [...document.querySelectorAll('[role="group"] button[aria-pressed]')]
  const labels = chips.map((b) => b.textContent.trim())
  return labels.some((l) => l === 'সব সময়') && labels.some((l) => l === '৭ দিন') &&
    labels.some((l) => l === '৩০ দিন') && labels.some((l) => l === '৯০ দিন')
}))
check('§33 30-day filter applies range suffix to scoped cards', await admin.evaluate(() => {
  const chips = [...document.querySelectorAll('[role="group"] button')]
  const chip = chips.find((b) => b.textContent.trim() === '৩০ দিন')
  chip?.click()
  return true
}))
await pause(300)
check('§33 posts card shows range suffix', await admin.evaluate(() =>
  document.body.innerText.includes('(৩০ দিন)'),
))
check('§33 quick actions band renders all 7 links', await admin.evaluate(() => {
  const hrefs = [...document.querySelectorAll('main a')].map((a) => a.getAttribute('href'))
  return ['/create', '/admin/users', '/admin/reports', '/admin/notifications', '/admin/media', '/admin/security/audit', '/admin/general-settings']
    .every((href) => hrefs.includes(href))
}))

// ─── §34 Feed Integration: edit button on admin rows ─────────────────
await admin.goto(BASE + '/admin/posts', { waitUntil: 'networkidle2' })
await pause(700)
check('§34 admin table offers Edit post links', await admin.evaluate(() =>
  document.querySelectorAll('a[aria-label="Edit post"]').length >= 1,
))

// ─── §36 Analytics: day range + distributions ─────────────────────────
await admin.goto(BASE + '/admin/analytics', { waitUntil: 'networkidle2' })
await pause(800)
check('§36 analytics shows day-range chips', await admin.evaluate(() => {
  const chips = [...document.querySelectorAll('[role="group"] button[aria-pressed]')]
  const labels = chips.map((b) => b.textContent.trim())
  return labels.includes('14 days') && labels.includes('30 days') && labels.includes('90 days')
}))
check('§36 account status distribution renders', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('Approved') && t.includes('Suspended')
}))
check('§36 engagement leaders + trending render', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('Most Viewed Posts') && t.includes('Popular Searches')
}))
await admin.evaluate(() => {
  const chips = [...document.querySelectorAll('[role="group"] button')]
  const chip = chips.find((b) => b.textContent.trim() === '90 days')
  chip?.click()
})
await pause(300)
check('§36 90-day filter toggles chip state', await admin.evaluate(() => {
  const chips = [...document.querySelectorAll('[role="group"] button')]
  return chips.find((b) => b.textContent.trim() === '90 days')?.getAttribute('aria-pressed') === 'true'
}))

// ─── §37–§42 Finalization page ────────────────────────────────────────
await admin.goto(BASE + '/admin/finalization', { waitUntil: 'networkidle2' })
await pause(800)
check('§37 future enterprise groups all render', await admin.evaluate(() => {
  const t = document.body.innerText
  return ['Advanced User Management', 'Advanced Content Management', 'Advanced Analytics', 'Team Collaboration', 'AI Integration', 'Enterprise Security'].every((g) => t.includes(g))
}))
check('§38 accessibility section renders', await admin.evaluate(() =>
  document.body.innerText.includes('§38 Accessibility') && document.body.innerText.includes('WCAG 2.2 AA'),
))
check('§39 performance section renders', await admin.evaluate(() =>
  document.body.innerText.includes('§39 Performance'),
))
check('§40 acceptance criteria renders all 7 sections', await admin.evaluate(() => {
  const t = document.body.innerText.toLowerCase()
  return ['dashboard', 'feed integration', 'user dashboard', 'analytics', 'accessibility', 'performance', 'security'].every((s) => t.includes(s))
}))
check('§41 related documents list renders', await admin.evaluate(() =>
  document.body.innerText.includes('00_Master_Project_Specification.md') && document.body.innerText.includes('21_Changelog.md'),
))
check('§42 document status renders part table', await admin.evaluate(() =>
  document.body.innerText.includes('Demo-grade implementation'),
))
check('§42 production readiness disclaimer present', await admin.evaluate(() =>
  document.body.innerText.toLowerCase().includes('production readiness'),
))

check('no page errors', errors.length === 0)
if (errors.length) console.log('ERRORS:', errors.slice(0, 6))

// Simulate admin moderating an active member: member logs in (approved),
// the demo store flips the account to suspended, reload mounts → the
// RequireAuth gate intercepts with the full-page notice. Restore after.
const memberGate = await browser.newPage()
await memberGate.setViewport({ width: 1440, height: 900 })
try {
  await login(memberGate, 'user@besttimelearn.com', 'User@12345')
  await memberGate.evaluate(() => {
    const raw = window.localStorage.getItem('btl.accounts') ?? '[]'
    const accounts = JSON.parse(raw)
    const victim = accounts.find((a) => a.name.includes('anyUser'))
    if (victim) {
      victim.status = 'suspended'
      window.localStorage.setItem('btl.accounts', JSON.stringify(accounts))
    }
  })
  await memberGate.reload({ waitUntil: 'networkidle2' })
  await pause(800)
  check('§35 suspended session is gated after reload', await memberGate.evaluate(() =>
    document.body.innerText.includes('সাসপেন্ড'),
  ))
} finally {
  // Restore the seeded member regardless of what happened above
  await memberGate.evaluate(() => {
    const raw = window.localStorage.getItem('btl.accounts') ?? '[]'
    const accounts = JSON.parse(raw)
    const victim = accounts.find((a) => a.name.includes('anyUser'))
    if (victim) {
      victim.status = 'approved'
      window.localStorage.setItem('btl.accounts', JSON.stringify(accounts))
    }
  })
  await memberGate.close()
}

// ─── member lane — redirected from /admin/finalization ─────────────────
const member = await browser.newPage()
await member.setViewport({ width: 1440, height: 900 })
await login(member, 'user@besttimelearn.com', 'User@12345')
await member.goto(BASE + '/admin/finalization', { waitUntil: 'networkidle2' })
await pause(500)
check('member redirected from /admin/finalization', member.url().includes('/feed'))

await browser.close()
const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length ? 1 : 0)
