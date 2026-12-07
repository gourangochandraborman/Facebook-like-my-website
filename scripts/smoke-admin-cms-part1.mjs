// Smoke test: 14_Admin_CMS.md Part 1 (Admin CMS Foundation).
//   §06 Sidebar   — filter ("Search Navigation"), collapse toggle (persisted), expandable "Admin CMS" group
//   §07 Top nav   — breadcrumb (Admin › page) + quick actions dropdown (working + disabled entries)
//   §08 Dashboard — 8 stat cards, recent widgets, storage bar, system status, quick actions
//   member lane   — non-admin never sees admin chrome
// Usage: dev server on :5173, then `node scripts/smoke-admin-cms-part1.mjs`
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
await admin.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
await pause(800)

check('/admin renders the CMS foundation (sidebar + dashboard)', await admin.evaluate(() => {
  const t = document.body.innerText.toLowerCase()
  return t.includes('dashboard') && t.includes('admin cms')
}))

// §06 Sidebar — Search Navigation filter
await admin.type('input[data-testid="sidebar-nav-filter"]', 'backup')
await pause(300)
check('sidebar filter narrows the map (Backup matches, Dashboard hidden)', await admin.evaluate(() => {
  const aside = document.querySelector('aside')
  const text = aside?.textContent ?? ''
  return text.includes('Backup') && !text.includes('Dashboard')
}))
await admin.evaluate(() => {
  document.querySelector('[data-testid="sidebar-nav-filter-clear"]')?.click()
})
await pause(300)
check('filter clears (Dashboard returns)', await admin.evaluate(() => {
  const aside = document.querySelector('aside')
  return (aside?.textContent ?? '').includes('Dashboard')
}))
check('complete §06 map present', await admin.evaluate(() => {
  const text = document.querySelector('aside')?.textContent ?? ''
  return ['Dashboard', 'Users', 'Likes', 'Media Library', 'Categories', 'Tags', 'Reports', 'Analytics', 'Security Center', 'Activity Logs', 'General Settings', 'Backups', 'Health']
    .every((label) => text.includes(label))
}))
check('Coming Soon rows reduced to Future AI (Roles/Backups are real now)', await admin.evaluate(() => {
  const aside = document.querySelector('aside')
  const text = aside?.textContent ?? ''
  const labels = [...(aside?.querySelectorAll('span[aria-disabled="true"]') ?? [])].map((el) => el.textContent ?? '')
  const links = [...(aside?.querySelectorAll('a') ?? [])].map((a) => a.textContent?.trim() ?? '')
  return text.includes('Future AI') &&
    labels.some((l) => l.includes('Future AI')) &&
    links.includes('Roles') &&
    links.includes('Backups')
}))

// expandable group
const toggle = async () => admin.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('Admin CMS'))
  btn?.click()
})
const reportsBefore = await admin.evaluate(() =>
  [...document.querySelectorAll('aside[aria-label="প্রধান নেভিগেশন"] a')].some((a) => a.textContent.includes('Reports')),
)
await toggle()
await pause(300)
check('“Admin CMS” group collapses the admin section', await admin.evaluate(
  (before) => before && ![...document.querySelectorAll('aside[aria-label="প্রধান নেভিগেশন"] a')].some((a) => a.textContent.includes('Reports')),
  reportsBefore,
))
await toggle()
await pause(300)
check('“Admin CMS” group expands again', await admin.evaluate(() =>
  [...document.querySelectorAll('aside[aria-label="প্রধান নেভিগেশন"] a')].some((a) => a.textContent.includes('Reports')),
))

// collapse toggle (+ persisted state)
const asideWidth = () => admin.evaluate(() => {
  const el = document.querySelector('aside[aria-label="প্রধান নেভিগেশন"]')
  return el ? Math.round(el.getBoundingClientRect().width) : -1
})
await admin.evaluate(() => {
  document.querySelector('button[aria-label="সাইডবার গুটিয়ে নিন"]')?.click()
})
await pause(350)
check('collapse toggle shrinks the sidebar to icons', (await asideWidth()) <= 72)
await admin.reload({ waitUntil: 'networkidle2' })
await pause(700)
check('collapse state persists across reload (localStorage)', (await asideWidth()) <= 72)
await admin.evaluate(() => {
  document.querySelector('button[aria-label="সাইডবার খুলুন"]')?.click()
})
await pause(350)
check('collapse toggle restores the full sidebar', (await asideWidth()) >= 200)

// ── §07 Breadcrumb + Quick Actions ──────────────────────────────────────────
check('breadcrumb renders on /admin (Admin › Dashboard)', await admin.evaluate(() => {
  const crumb = document.querySelector('[aria-current="page"]')
  return crumb?.textContent.trim() === 'Dashboard'
}))
await admin.goto(BASE + '/admin/analytics', { waitUntil: 'networkidle2' })
await pause(600)
check('breadcrumb follows the route (Admin › Analytics)', await admin.evaluate(() =>
  document.querySelector('[aria-current="page"]')?.textContent.trim() === 'Analytics',
))
await admin.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(600)
check('breadcrumb absent outside the admin area', await admin.evaluate(() =>
  !document.querySelector('header [aria-current="page"]'),
))
await admin.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
await pause(700)
await admin.evaluate(() => {
  document.querySelector('button[aria-label="কুইক অ্যাকশন"]')?.click()
})
await pause(300)
check('quick actions menu opens with working + disabled items', await admin.evaluate(() => {
  const menu = document.querySelector('[role="menu"][aria-label="কুইক অ্যাকশন"]')
  if (!menu) return false
  const text = menu.textContent ?? ''
  return text.includes('পোস্ট তৈরি') && text.includes('রিপোর্ট কিউ') &&
    text.includes('Media Library') && text.includes('নোটিফিকেশন পাঠান')
}))
await admin.keyboard.press('Escape')
await pause(200)
check('Escape closes the quick actions menu', await admin.evaluate(() =>
  !document.querySelector('[role="menu"][aria-label="কুইক অ্যাকশন"]'),
))

// ── §08 Dashboard overview ──────────────────────────────────────────────────
const dashboardText = await admin.evaluate(() => document.body.innerText)
for (const label of [
  'মোট অ্যাকাউন্ট', 'পেইড স্টুডেন্ট', 'মোট পোস্ট', 'মোট কমেন্ট',
  'মোট লাইক', 'অপঠিত নোটিফিকেশন', 'খোলা রিপোর্ট', 'স্টোরেজ (ডেমো)',
]) {
  check(`statistics card present — ${label}`, dashboardText.includes(label))
}
for (const label of ['সাম্প্রতিক পোস্ট', 'সাম্প্রতিক সদস্য', 'সাম্প্রতিক কমেন্ট', 'শেষ নোটিফিকেশন']) {
  check(`recent widget present — ${label}`, dashboardText.includes(label))
}
check('system status widget renders real client signals', await admin.evaluate(() => {
  const cards = [...document.querySelectorAll('h1,h2,h3,p,a,[title]')].map((el) => el.textContent ?? '')
  const card = document.body.innerText
  return card.includes('System Status') &&
    card.includes('Authentication') && card.includes('Visibility') && card.includes('Search') &&
    card.includes('Full health')
}))
check('realtime events card present as Coming Soon', await admin.evaluate(() =>
  document.body.innerText.includes('Realtime Events'),
))
check('quick actions band on the dashboard', await admin.evaluate(() =>
  document.body.innerText.includes('কুইক অ্যাকশন'),
))

check('no page errors', errors.length === 0)
if (errors.length) console.log('ERRORS:', errors.slice(0, 6))

// ── member lane — non-admin must not see admin chrome ───────────────────────
const member = await browser.newPage()
await member.setViewport({ width: 1440, height: 900 })
await login(member, 'user@besttimelearn.com', 'User@12345')
await member.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(700)
check('non-admin: no Admin CMS group in the sidebar', await member.evaluate(() =>
  ![...document.querySelectorAll('button')].some((b) => b.textContent.trim().startsWith('Admin CMS')),
))
check('non-admin: no quick actions button', await member.evaluate(() =>
  !document.querySelector('button[aria-label="কুইক অ্যাকশন"]'),
))
await member.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
await pause(700)
check('non-admin: visiting /admin redirects to /feed', member.url().includes('/feed'))

await browser.close()
const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length ? 1 : 0)
