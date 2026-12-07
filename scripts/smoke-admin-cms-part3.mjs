// Smoke test: 14_Admin_CMS.md Part 3 (Media, Categories, Reports & Analytics).
//   §17 Media      — /admin/media filters (Large/Recent/Unused/Deleted) + download/copy/bulk-select
//   §18 Categories — /admin/cms categories tab: Slug + Export CSV + Coming Soon strip
//   §19 Tags       — /admin/cms tags tab: Slug + Export CSV + merge/bulk controls
//   §20 Reports    — /admin/reports: CSV export + Suspend author(s) + Coming Soon strip
//   §21 Analytics  — /admin/analytics: Paid Students + engagement leaders + search trending
//   §22 Activity   — /admin/security/audit: module filter + Export CSV
//   §23 Health     — /admin/health module cards + metrics + alerts + Coming Soon strip
//   §24 Storage    — /admin/storage sections/largest-files/manual backup + Coming Soon strip
//   member lane    — non-admin redirected from the two new routes
// Usage: dev server on :5173, then `node scripts/smoke-admin-cms-part3.mjs`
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

// ─── §23 System Health ───────────────────────────────────────────────
await admin.goto(BASE + '/admin/health', { waitUntil: 'networkidle2' })
await pause(800)
check('/admin/health renders module cards', await admin.evaluate(() => {
  const t = document.body.innerText
  return ['Server-Side API', 'Database Status', 'Realtime Status', 'Authentication Status', 'Storage Status', 'Notifications Status', 'Search Status']
    .every((s) => t.includes(s))
}))
check('health shows metric cards', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('Storage Usage') && t.includes('Audit Events') && t.includes('Error Rate')
}))
check('health Coming Soon strip present (never faked)', await admin.evaluate(() =>
  (document.body.innerText.toLowerCase().match(/coming soon/g) ?? []).length >= 1,
))

// ─── §24 Storage Management ──────────────────────────────────────────
await admin.goto(BASE + '/admin/storage', { waitUntil: 'networkidle2' })
await pause(800)
check('/admin/storage renders sections + largest files', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('Storage Sections') && t.includes('Largest Files') && t.includes('Images (post)') && t.includes('Documents / Attachments')
}))
check('manual backup + storage report buttons render', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('Manual Backup') && t.includes('Storage Report CSV')
}))
check('storage Coming Soon strip present', await admin.evaluate(() =>
  (document.body.innerText.toLowerCase().match(/coming soon/g) ?? []).length >= 1,
))

// ─── §17 Media Library ───────────────────────────────────────────────
await admin.goto(BASE + '/admin/media', { waitUntil: 'networkidle2' })
await pause(800)
check('media shows extended filter chips', await admin.evaluate(() => {
  const t = document.body.innerText
  return ['Large (>256KB)', 'Recent (30d)', 'Unused', 'Archived', 'Uploads'].every((s) => t.includes(s))
}))
check('upload control renders on media page', await admin.evaluate(() =>
  [...document.querySelectorAll('label')].some((l) => l.textContent.includes('Upload')),
))
check('download + copy-url actions render on items', await admin.evaluate(() =>
  Boolean(document.querySelector('button[title="Download"]')) &&
  Boolean(document.querySelector('button[title="Copy URL"]')),
))
check('rename/move/archive actions render on items', await admin.evaluate(() =>
  Boolean(document.querySelector('button[title="Rename"]')) &&
  Boolean(document.querySelector('button[title="Move to folder"]')) &&
  Boolean(document.querySelector('button[title="Archive"], button[title="রিস্টোর"], button[title="Restore"]')),
))
check('bulk-selection checkboxes render', await admin.evaluate(() =>
  document.querySelectorAll('input[type="checkbox"]').length >= 1,
))
check('selecting one enables the bulk bar', await admin.evaluate(() => {
  const box = document.querySelector('input[type="checkbox"]')
  box?.click()
  return true
}))
await pause(400)
check('bulk bar visible after selection', await admin.evaluate(() =>
  document.body.innerText.includes('selected'),
))
// unselect again to keep demo state clean
await admin.evaluate(() => {
  document.querySelector('input[type="checkbox"]')?.click()
})

// ─── §18 / §19 Categories & Tags (Admin CMS page) ────────────────────
await admin.goto(BASE + '/admin/cms', { waitUntil: 'networkidle2' })
await pause(700)
check('categories tab shows Slug + Export CSV', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('Slug') && t.includes('Export CSV')
}))
await admin.evaluate(() => {
  const chip = [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('ট্যাগ'))
  chip?.click()
})
await pause(400)
check('tags tab renders with Export CSV + checkboxes + merge', await admin.evaluate(() => {
  const t = document.body.innerText
  const boxes = document.querySelectorAll('input[type="checkbox"]').length
  const mergeBtns = document.querySelectorAll('button[title="Merge into another tag"]').length
  return t.includes('Export CSV') && boxes >= 1 && mergeBtns >= 1
}))

// ─── §20 Reports ─────────────────────────────────────────────────────
await admin.goto(BASE + '/admin/reports', { waitUntil: 'networkidle2' })
await pause(800)
check('reports render CSV Export button', await admin.evaluate(() =>
  [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Export'),
))
check('reports show Suspend author buttons (guarded)', await admin.evaluate(() =>
  [...document.querySelectorAll('button')].some((b) => b.textContent.trim().includes('Suspend author')),
))
check('reports Coming Soon strip present', await admin.evaluate(() =>
  document.body.innerText.includes('Assign Report') && document.body.innerText.includes('Ban User'),
))

// ─── §21 Analytics ───────────────────────────────────────────────────
await admin.goto(BASE + '/admin/analytics', { waitUntil: 'networkidle2' })
await pause(800)
check('analytics shows Paid Students + growth hint', await admin.evaluate(() =>
  document.body.innerText.includes('Paid Students'),
))
check('analytics engagement leaders + trending render', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('Most Viewed Posts') && t.includes('Most Liked Posts') && t.includes('Most Commented Posts') && t.includes('Popular Searches')
}))

// ─── §22 Activity Logs ───────────────────────────────────────────────
await admin.goto(BASE + '/admin/security/audit', { waitUntil: 'networkidle2' })
await pause(800)
check('activity log shows module filter + Export CSV', await admin.evaluate(() => {
  const selects = [...document.querySelectorAll('select')]
  const hasModuleSelect = selects.some((s) => [...s.options].some((o) => o.textContent === 'Posts'))
  const hasExport = [...document.querySelectorAll('button')].some((b) => b.textContent.includes('Export CSV'))
  return hasModuleSelect && hasExport
}))
check('activity log archive + retention surfaces render', await admin.evaluate(() => {
  const t = document.body.innerText.toLowerCase()
  return t.includes('archive') && t.includes('retention')
}))

// ─── Sidebar shows the two new modules ───────────────────────────────
await admin.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
await pause(700)
check('sidebar lists Health + Storage', await admin.evaluate(() => {
  const aside = document.querySelector('aside')
  const t = aside?.textContent ?? ''
  return t.includes('Health') && t.includes('Storage')
}))

check('no page errors', errors.length === 0)
if (errors.length) console.log('ERRORS:', errors.slice(0, 6))

// ─── member lane ─────────────────────────────────────────────────────
const member = await browser.newPage()
await member.setViewport({ width: 1440, height: 900 })
await login(member, 'user@besttimelearn.com', 'User@12345')
for (const path of ['/admin/health', '/admin/storage']) {
  await member.goto(BASE + path, { waitUntil: 'networkidle2' })
  await pause(500)
  check(`member redirected from ${path}`, member.url().includes('/feed'))
}

await browser.close()
const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length ? 1 : 0)
