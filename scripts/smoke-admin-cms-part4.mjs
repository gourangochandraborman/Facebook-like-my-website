// Smoke test: 14_Admin_CMS.md Part 4 (Settings, Security & System Administration).
//   §25 General Settings — identity form + Export/Reset/Save + Coming Soon strip
//   §26 Auth Settings    — registration toggle + password policy fields + session terminate
//   §27 Roles (upgrade)  — Permission Categories table + Export CSV + Reset
//   §28 Security Center  — score cards + modules + incidents + report button
//   §29 Backups          — create/verify surfaces + restore-gated modal shell
//   §30 System Config    — module inventory + environment table + export snapshot
//   §31 Maintenance      — enable → member sees maintenance gate → disable (restores state)
//   §32 API Management   — internal API inventory + toggles + external grid
//   member lane          — non-admin redirected from every new /admin/* route
// Usage: dev server on :5173, then `node scripts/smoke-admin-cms-part4.mjs`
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

// ─── §25 General Settings ────────────────────────────────────────────
await admin.goto(BASE + '/admin/general-settings', { waitUntil: 'networkidle2' })
await pause(700)
check('/admin/general-settings renders identity form + actions', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('General Settings') && t.includes('Platform Name') && t.includes('Support Email') &&
    [...document.querySelectorAll('button')].some((b) => b.textContent.trim().includes('Export Settings')) &&
    [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Reset') &&
    [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Save')
}))
check('general settings coming soon strip present', await admin.evaluate(() =>
  (document.body.innerText.toLowerCase().match(/coming soon/g) ?? []).length >= 3,
))

// ─── §26 Authentication Settings ──────────────────────────────────────
await admin.goto(BASE + '/admin/auth-settings', { waitUntil: 'networkidle2' })
await pause(700)
check('/admin/auth-settings renders registration toggle + password policy', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('Authentication Settings') &&
    Boolean(document.querySelector('#min-pw-len')) &&
    Boolean(document.querySelector('#max-attempts')) &&
    Boolean(document.querySelector('#session-timeout')) &&
    Boolean(document.querySelector('role[aria-label], [role="switch"]') || document.querySelector('[role="switch"]'))
}))
check('terminate session + coming soon strip render', await admin.evaluate(() =>
  document.body.innerText.includes('Terminate Session') &&
  document.body.innerText.includes('OTP') &&
  document.body.innerText.includes('IP Restrictions'),
))

// ─── §27 Roles upgrade ───────────────────────────────────────────────
await admin.goto(BASE + '/admin/roles', { waitUntil: 'networkidle2' })
await pause(700)
check('roles page shows Permission Categories table + export', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('Permission Categories') && t.includes('Backups') && t.includes('Activity Logs') &&
    [...document.querySelectorAll('button')].some((b) => b.textContent.includes('Export Permission Matrix')) &&
    [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Reset Permissions')
}))

// ─── §28 Security Center ─────────────────────────────────────────────
await admin.goto(BASE + '/admin/security-center', { waitUntil: 'networkidle2' })
await pause(700)
check('/admin/security-center renders score + modules + report', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('Security Center') && t.includes('Security Score') && t.includes('Risk Level') &&
    t.includes('Security Modules') && t.includes('Recent Incidents') &&
    [...document.querySelectorAll('button')].some((b) => b.textContent.includes('Generate Security Report'))
}))
check('security center coming soon strip present', await admin.evaluate(() =>
  document.body.innerText.includes('AI Threat Detection') && document.body.innerText.includes('Force Logout'),
))

// ─── §29 Backups ─────────────────────────────────────────────────────
await admin.goto(BASE + '/admin/backups', { waitUntil: 'networkidle2' })
await pause(700)
check('/admin/backups renders create + verify + inventory', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('Backup & Restore') && document.body.innerText.includes('Create / Download Backup') &&
    t.includes('Verify Backup') && t.includes('Demo Inventory')
}))
check('backups coming soon + auto backup render', await admin.evaluate(() =>
  document.body.innerText.includes('Cross-Region') && document.body.innerText.includes('Automatic Backup'),
))

// ─── §30 System Configuration ─────────────────────────────────────────
await admin.goto(BASE + '/admin/config', { waitUntil: 'networkidle2' })
await pause(700)
check('/admin/config renders module inventory + environment table', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('System Configuration') && t.includes('Application') && t.includes('Database') && t.includes('Environment') &&
    t.includes('Development') && t.includes('Staging')
}))

// ─── §32 API Management ───────────────────────────────────────────────
await admin.goto(BASE + '/admin/api', { waitUntil: 'networkidle2' })
await pause(700)
check('/admin/api renders internal API inventory + external grid', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('API & Integrations') && t.includes('Authentication API') && t.includes('Posts API') &&
    t.includes('Google OAuth') && t.includes('Stripe') && t.includes('SSLCommerz') &&
    document.querySelectorAll('[role="switch"]').length >= 9
}))

// ─── Sidebar lists the new modules ────────────────────────────────────
await admin.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
await pause(700)
check('sidebar lists Part 4 modules', await admin.evaluate(() => {
  const aside = document.querySelector('aside')
  const t = aside?.textContent ?? ''
  return ['Security Center', 'General Settings', 'Authentication', 'System Config', 'Maintenance', 'API & Integrations', 'Backups'].every((l) => t.includes(l)) && !t.includes('Future AI\n')
}))

check('no page errors', errors.length === 0)
if (errors.length) console.log('ERRORS:', errors.slice(0, 6))

// ─── §31 Maintenance Mode — full round trip ────────────────────────────
await admin.goto(BASE + '/admin/maintenance', { waitUntil: 'networkidle2' })
await pause(700)
check('/admin/maintenance renders status + toggle', await admin.evaluate(() =>
  document.body.innerText.includes('Maintenance Mode') &&
  [...document.querySelectorAll('[role="switch"]')].length >= 1,
))
try {
  // enable maintenance (confirm modal → Maintenance ON button)
  await admin.evaluate(() => {
    const sw = document.querySelector('[role="switch"]')
    sw?.click()
  })
  await pause(400)
  await admin.evaluate(() => {
    const btn = [...document.querySelectorAll('[role="dialog"] button')].find((b) => b.textContent.includes('Maintenance ON'))
    btn?.click()
  })
  await pause(500)
  check('maintenance enabled (switch ON)', await admin.evaluate(() =>
    [...document.querySelectorAll('[role="switch"]')].some((s) => s.getAttribute('aria-checked') === 'true'),
  ))
  // member sees the maintenance gate on /feed
  const memberLane = await browser.newPage()
  await memberLane.setViewport({ width: 1440, height: 900 })
  await login(memberLane, 'user@besttimelearn.com', 'User@12345')
  await memberLane.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(800)
  check('non-admin sees maintenance gate on /feed', await memberLane.evaluate(() =>
    document.body.innerText.toLowerCase().includes('maintenance'),
  ))
  await memberLane.close()
  // localStorage session is shared per-origin — log the admin page in again
  await login(admin, 'admin@besttimelearn.com', 'Admin@12345')
  await admin.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
  await pause(600)
  check('admin bypasses maintenance gate', await admin.evaluate(() => location.pathname.startsWith('/admin')))
  // audit logged
  check('maintenance_enabled written to audit log', await admin.evaluate(() => {
    const raw = window.localStorage.getItem('btl.security-events') ?? '[]'
    return JSON.parse(raw).some((e) => e.action === 'maintenance_enabled')
  }))
  // disable again — restore the demo to normal
  await admin.goto(BASE + '/admin/maintenance', { waitUntil: 'networkidle2' })
  await pause(500)
  await admin.evaluate(() => {
    const sw = document.querySelector('[role="switch"]')
    sw?.click()
  })
  await pause(500)
  check('maintenance disabled again (restored)', await admin.evaluate(() =>
    [...document.querySelectorAll('[role="switch"]')].every((s) => s.getAttribute('aria-checked') === 'false'),
  ))
} finally {
  // Guaranteed restore: if anything above failed, force the flag off again.
  await admin.goto(BASE + '/admin/maintenance', { waitUntil: 'networkidle2' })
  await pause(400)
  const stillOn = await admin.evaluate(() =>
    [...document.querySelectorAll('[role="switch"]')].some((s) => s.getAttribute('aria-checked') === 'true'),
  )
  if (stillOn) {
    await admin.evaluate(() => {
      const sw = document.querySelector('[role="switch"]')
      sw?.click()
    })
    await pause(500)
    console.log('  NOTE · maintenance force-disabled in finally')
  }
}

// ─── member lane — redirected from every new admin route ───────────────
const member = await browser.newPage()
await member.setViewport({ width: 1440, height: 900 })
await login(member, 'user@besttimelearn.com', 'User@12345')
for (const path of ['/admin/general-settings', '/admin/auth-settings', '/admin/security-center', '/admin/backups', '/admin/config', '/admin/maintenance', '/admin/api']) {
  await member.goto(BASE + path, { waitUntil: 'networkidle2' })
  await pause(400)
  check(`member redirected from ${path}`, member.url().includes('/feed'))
}

await browser.close()
const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length ? 1 : 0)
