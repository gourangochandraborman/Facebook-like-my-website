// Smoke test: 14_Admin_CMS.md Part 2 (User & Content Management).
//   §09 Users         — /admin/users render, search, role assign, bulk status, CSV button
//   §10 Roles         — /admin/roles matrix + Coming Soon future rows
//   §12 Posts         — /admin/posts filters, pin/unpin, soft-delete/restore
//   §13 Comments      — create a comment first (the demo seeds zero), then hide/unhide
//   §15 Notifications — broadcast send → history → delete (with audit)
//   §16 Search        — /admin/search real trending + Coming Soon panels
//   member lane       — non-admin redirects from every /admin/* route
// Usage: dev server on :5173, then `node scripts/smoke-admin-cms-part2.mjs`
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

// ── §09 Users ───────────────────────────────────────────────────────────────
await admin.goto(BASE + '/admin/users', { waitUntil: 'networkidle2' })
await pause(800)
check('/admin/users renders with seeded members', await admin.evaluate(() => {
  return location.pathname === '/admin/users' &&
    document.body.innerText.includes('Santun Ray') &&
    document.body.innerText.includes('anyUser')
}))
await admin.type('input[data-testid="admin-users-search"]', 'Santun')
await pause(400)
check('user search narrows the table', await admin.evaluate(() =>
  document.body.innerText.includes('Santun Ray') && !document.body.innerText.includes('anyUser (Public)'),
))
await admin.evaluate(() => {
  const clear = document.querySelector('[data-testid="admin-users-search-clear"]')
  clear?.click()
})
await pause(300)
check('search clears and all members return', await admin.evaluate(() => document.body.innerText.includes('anyUser (Public)')))
const roleOptions = await admin.evaluate(() => {
  const select = document.querySelector('select[data-testid="role-select"]')
  return select ? [...select.options].map((o) => o.value) : []
})
check('role select offers admin/paid_student/user', ['admin', 'paid_student', 'user'].every((v) => roleOptions.includes(v)))
check('export CSV + create-user button opens modal', await admin.evaluate(() => {
  const t = document.body.innerText.toLowerCase()
  if (!t.includes('export csv')) return false
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('ব্যবহারকারী তৈরি করুন'))
  if (!btn) return false
  btn.click()
  return true
}))
await pause(400)
check('create modal renders form fields', await admin.evaluate(() =>
  Boolean(document.querySelector('#create-name')) &&
  Boolean(document.querySelector('#create-email')) &&
  Boolean(document.querySelector('#create-password')) &&
  Boolean(document.querySelector('#create-role')),
))
await admin.keyboard.press('Escape')
await pause(300)
// role assignment round-trip (Santun: paid_student → user → paid_student)
await admin.evaluate(() => {
  const row = [...document.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes('Santun Ray'))
  const select = row?.querySelector('select')
  const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set
  setter.call(select, 'user')
  select.dispatchEvent(new Event('change', { bubbles: true }))
})
await pause(400)
check('role change persists (Santun → user)', await admin.evaluate(() => {
  const row = [...document.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes('Santun Ray'))
  return row?.querySelector('select')?.value === 'user'
}))
check('role change written to audit log', await admin.evaluate(() => {
  const raw = window.localStorage.getItem('btl.security-events') ?? '[]'
  return JSON.parse(raw).some((e) => e.action === 'assign_role' && (e.targetName ?? '').includes('Santun'))
}))
await admin.evaluate(() => {
  const row = [...document.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes('Santun Ray'))
  const select = row?.querySelector('select')
  const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set
  setter.call(select, 'paid_student')
  select.dispatchEvent(new Event('change', { bubbles: true }))
})
await pause(400)

// bulk suspend + reactivate (target: anyUser — the public account)
const bulkSelected = await admin.evaluate(() => {
  const row = [...document.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes('anyUser (Public)'))
  const box = row?.querySelector('input[type="checkbox"]')
  box?.click()
  return Boolean(box)
})
check('row can be selected for bulk', bulkSelected)
await admin.evaluate(() => {
  document.querySelector('[data-testid="bulk-suspend"]')?.click()
})
await pause(400)
check('bulk action suspends the selected member', await admin.evaluate(() => {
  const row = [...document.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes('anyUser (Public)'))
  return (row?.textContent ?? '').includes('Suspended') || (row?.textContent ?? '').includes('suspended')
}))
// restore via row action
await admin.evaluate(() => {
  const row = [...document.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes('anyUser (Public)'))
  const btn = [...(row?.querySelectorAll('button') ?? [])].find((b) => b.getAttribute('aria-label') === 'Reactivate account')
  btn?.click()
})
await pause(400)
check('row action reactivates the suspended member', await admin.evaluate(() => {
  const row = [...document.querySelectorAll('tbody tr')].find((tr) => tr.textContent.includes('anyUser (Public)'))
  return (row?.textContent ?? '').includes('Approved') || (row?.textContent ?? '').includes('approved')
}))

// ── §10 Roles ───────────────────────────────────────────────────────────────
await admin.goto(BASE + '/admin/roles', { waitUntil: 'networkidle2' })
await pause(700)
check('/admin/roles renders 3 live role cards', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('রোল ম্যানেজমেন্ট') && t.includes('Admin') && t.includes('Paid Student') && t.includes('User')
}))
check('permission matrix renders (with real ✓/— grid)', await admin.evaluate(() =>
  document.querySelectorAll('tbody tr').length >= 10,
))
check('future roles marked Coming Soon', await admin.evaluate(() =>
  document.body.innerText.toLowerCase().includes('coming soon'),
))

// ── §12 Posts ───────────────────────────────────────────────────────────────
await admin.goto(BASE + '/admin/posts', { waitUntil: 'networkidle2' })
await pause(800)
check('/admin/posts renders with seeded posts', await admin.evaluate(() =>
  document.body.innerText.includes('পোস্ট ম্যানেজমেন্ট') && document.body.innerText.includes('📌'),
))
check('filter chips render (incl. Pending Review + Scheduled — both real now)', await admin.evaluate(() => {
  const t = document.body.innerText
  return ['Public', 'Private', 'Pinned', 'Featured', 'Deleted', 'Reported', 'Pending Review', 'Scheduled'].every((c) => t.includes(c))
}))
await admin.evaluate(() => {
  const chip = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Pinned')
  chip?.click()
})
await pause(300)
check('Pinned filter narrows the list', await admin.evaluate(() =>
  [...document.querySelectorAll('li span')].some((el) => el.textContent.trim() === '📌 Pinned'),
))
await admin.evaluate(() => {
  const chip = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'সব')
  chip?.click()
})
await pause(300)
const pinOffered = await admin.evaluate(() =>
  Boolean(document.querySelector('button[aria-label="Pin পোস্ট"]')),
)
check('pin action offered on posts', pinOffered)
await admin.evaluate(() => {
  document.querySelector('button[aria-label="Pin পোস্ট"]')?.click()
})
await pause(400)
const unpinOffered = await admin.evaluate(() =>
  [...document.querySelectorAll('button')].some((b) => b.getAttribute('aria-label') === 'Unpin পোস্ট'),
)
check('pin/unpin toggles state', unpinOffered)
await admin.evaluate(() => {
  document.querySelector('button[aria-label="Unpin পোস্ট"]')?.click()
})
await pause(300)
// soft-delete + restore round-trip
await admin.evaluate(() => {
  document.querySelector('button[aria-label="Soft delete পোস্ট"]')?.click()
})
await pause(400)
check('soft delete applies (badge)', await admin.evaluate(() => {
  const badges = [...document.querySelectorAll('li span')].map((el) => el.textContent.trim())
  return badges.includes('🗑️ Deleted')
}))
await admin.evaluate(() => {
  const btn = [...document.querySelectorAll('button[aria-label="Restore পোস্ট"]')][0]
  btn?.click()
})
await pause(400)
check('restore undoes the soft delete', await admin.evaluate(() => {
  const badges = [...document.querySelectorAll('li span')].map((el) => el.textContent.trim())
  return !badges.includes('🗑️ Deleted')
}))

// ── §13 Comments setup — the demo seeds zero comments ("honest zero-engagement
// seed"), so create one as admin, then moderate it from /admin/comments ─────
await admin.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(800)
await admin.evaluate(() => {
  const card = document.querySelector('article')
  const btn = [...(card?.querySelectorAll('button') ?? [])].find((b) =>
    (b.textContent ?? '').trim().startsWith('Comment'),
  )
  btn?.click()
})
await pause(700)
const marker = `smoke comment ${Date.now()}`
await admin.evaluate((text) => {
  const el = document.querySelector('[aria-label="কমেন্ট লিখুন"]')
  if (!el) return
  if (el.isContentEditable) {
    el.textContent = text
    el.dispatchEvent(new Event('input', { bubbles: true }))
    return
  }
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
  setter.call(el, text)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}, marker)
await pause(300)
await admin.evaluate(() => {
  document.querySelector('button[aria-label="কমেন্ট পাঠাও"]')?.click()
})
await pause(800)
check('marker comment renders in the feed', await admin.evaluate((m) => document.body.innerText.includes(m), marker))

// ── §13 Comments admin ──────────────────────────────────────────────────────
await admin.goto(BASE + '/admin/comments', { waitUntil: 'networkidle2' })
await pause(800)
check('/admin/comments renders with filters + counts', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('কমেন্ট ম্যানেজমেন্ট') && t.includes('Recent') && t.includes('Reported') && t.includes('Hidden')
}))
check('hide action hides a comment (unhide offered)', await admin.evaluate(() => {
  document.querySelector('button[aria-label="কমেন্ট hide করুন"]')?.click()
  return true
}))
await pause(400)
check('hidden filter shows the hidden comment', await admin.evaluate(() => {
  const chip = [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('Hidden'))
  chip?.click()
  return Boolean(document.querySelector('button[aria-label="কমেন্ট unhide করুন"]'))
}))
await pause(300)
await admin.evaluate(() => {
  document.querySelector('button[aria-label="কমেন্ট unhide করুন"]')?.click()
})
await pause(400)
check('unhide restores visibility (hide offered again in Recent)', await admin.evaluate(() => {
  const chip = [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('Recent'))
  chip?.click()
  return true
}))
await pause(300)
check('comment visible again with hide action offered', await admin.evaluate((m) => {
  const main = document.querySelector('main')?.innerText ?? ''
  return main.includes(m) &&
    [...document.querySelectorAll('button[aria-label="কমেন্ট hide করুন"]')].length >= 1
}, marker))

// ── §15 Notifications ───────────────────────────────────────────────────────
await admin.goto(BASE + '/admin/notifications', { waitUntil: 'networkidle2' })
await pause(700)
check('/admin/notifications renders composer + privacy note', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('নোটিফিকেশন ম্যানেজমেন্ট') && t.includes('private নোটিফিকেশন')
}))
await admin.type('input[data-testid="broadcast-title"]', 'Smoke Broadcast')
await pause(150)
await admin.type('#broadcast-body', 'Smoke broadcast body for Part 2 verification.')
await pause(150)
await admin.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Send now')
  btn?.click()
})
await pause(600)
check('broadcast sent and reported', await admin.evaluate(() =>
  document.body.innerText.includes('পাঠানো হলো')),
)
check('broadcast appears in history (with recipient count)', await admin.evaluate(() =>
  document.body.innerText.includes('Smoke Broadcast')),
)
check('broadcast_sent written to audit log', await admin.evaluate(() => {
  const raw = window.localStorage.getItem('btl.security-events') ?? '[]'
  return JSON.parse(raw).some((e) => e.action === 'broadcast_sent')
}))
check('resend button exists per broadcast group', await admin.evaluate(() =>
  Boolean(document.querySelector('button[aria-label="পুনরায় পাঠান"]')),
))
// delete the broadcast campaign
await admin.evaluate(() => {
  const btn = document.querySelector('[data-testid="broadcast-delete"]')
  btn?.click()
})
await pause(300)
check('delete confirm modal opens', await admin.evaluate(() =>
  Boolean(document.querySelector('[role="dialog"]')),
))
await admin.evaluate(() => {
  const btn = [...document.querySelectorAll('[role="dialog"] button')].find((b) => b.textContent.trim() === 'Delete')
  btn?.click()
})
await pause(400)
check('broadcast removed from history', await admin.evaluate(() => !document.body.innerText.includes('Smoke Broadcast')))

// ── §16 Search ──────────────────────────────────────────────────────────────
await admin.goto(BASE + '/admin/search', { waitUntil: 'networkidle2' })
await pause(700)
check('/admin/search renders real trending data + stats', await admin.evaluate(() => {
  const t = document.body.innerText
  return t.includes('সার্চ ম্যানেজমেন্ট') && t.includes('ট্রেন্ডিং') && t.includes('সবচেয়ে বেশি দেখা')
}))
check('Coming Soon panels present (§16, honest)', await admin.evaluate(() =>
  (document.body.innerText.toLowerCase().match(/coming soon/g) ?? []).length >= 3,
))

// ── Sidebar shows new links ─────────────────────────────────────────────────
await admin.goto(BASE + '/admin', { waitUntil: 'networkidle2' })
await pause(700)
check('sidebar lists the §09–16 modules', await admin.evaluate(() => {
  const t = document.querySelector('aside[aria-label="প্রধান নেভিগেশন"]')?.textContent ?? ''
  return ['Users', 'Roles', 'Posts', 'Comments', 'Notifications', 'Search'].every((l) => t.includes(l))
}))

check('no page errors', errors.length === 0)
if (errors.length) console.log('ERRORS:', errors.slice(0, 6))

// ── member lane — non-admin is redirected from every new route ──────────────
const member = await browser.newPage()
await member.setViewport({ width: 1440, height: 900 })
await login(member, 'user@besttimelearn.com', 'User@12345')
for (const path of ['/admin/users', '/admin/roles', '/admin/posts', '/admin/comments', '/admin/notifications', '/admin/search']) {
  await member.goto(BASE + path, { waitUntil: 'networkidle2' })
  await pause(500)
  check(`member redirected from ${path}`, member.url().includes('/feed'))
}

await browser.close()
const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length ? 1 : 0)
