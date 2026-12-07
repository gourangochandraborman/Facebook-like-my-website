// Smoke test: 15_Student_Dashboard.md Part 7 — Account Settings,
// Profile, Password & Privacy.
//
// Covers:
//   • authenticated /settings + auth-guard redirect
//   • profile validation, persistence, username/bio/website and safe links
//   • protected account fields stay read-only
//   • password change (wrong current password, policy, success) with hashed
//     storage; sign-in with the new password
//   • enforceable discoverability privacy in Members + global member search,
//     with admin moderation bypass intact
//   • notification preferences reuse one editor through /notifications?prefs=1
//   • existing reviewed deletion flow linked, no duplicate destructive UI
//   • responsive layout with no horizontal overflow
//
// The whole btl.* localStorage is snapshotted and restored in `finally`.
//
// Usage: dev server on :5173, then `node scripts/smoke-dashboard-part7.mjs`
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })

const consoleErrors = []
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => consoleErrors.push(String(error)))

const results = []
const check = (name, ok) => {
  results.push([name, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${name}`)
}

const setReactValue = (selector, value) =>
  page.evaluate(
    (s, v) => {
      const element = document.querySelector(s)
      if (!element) return false
      const prototype =
        element.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype
      const setter = Object.getOwnPropertyDescriptor(prototype, 'value').set
      setter.call(element, v)
      element.dispatchEvent(new Event('input', { bubbles: true }))
      element.dispatchEvent(new Event('change', { bubbles: true }))
      return true
    },
    selector,
    value,
  )

const valueOf = (selector) =>
  page.evaluate((s) => document.querySelector(s)?.value ?? null, selector)

const body = () => page.evaluate(() => document.body.innerText)

const login = async (email, password) => {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(350)
  await setReactValue('#email', email)
  await setReactValue('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', {
    timeout: 20000,
    polling: 250,
  })
  await pause(600)
}

const waitForSettings = async () => {
  await page.waitForFunction(
    () =>
      document.body.innerText.includes('Account Settings') &&
      Boolean(document.querySelector('[role="tablist"]')),
    { timeout: 20000, polling: 100 },
  )
  await pause(200)
}

const waitForText = (text) =>
  page.waitForFunction(
    (expected) => document.body.innerText.includes(expected),
    { timeout: 20000, polling: 100 },
    text,
  )

const clickButton = (label) =>
  page.evaluate((text) => {
    const button = [...document.querySelectorAll('button')].find((node) =>
      (node.textContent ?? '').trim().includes(text),
    )
    button?.click()
    return Boolean(button)
  }, label)

const goto = async (path, readyText) => {
  await page.goto(BASE + path, { waitUntil: 'networkidle2' })
  if (readyText) await waitForText(readyText)
  else await pause(500)
}

const accountFor = (email) =>
  page.evaluate((target) => {
    const accounts = JSON.parse(window.localStorage.getItem('btl.accounts') ?? '[]')
    return accounts.find((account) => account.email === target) ?? null
  }, email)

let snapshot = null

try {
  console.log('== login as paid student ==')
  await login('student@besttimelearn.com', 'Student@12345')

  snapshot = await page.evaluate(() => {
    const entries = {}
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index)
      if (key && key.startsWith('btl.')) {
        entries[key] = window.localStorage.getItem(key)
      }
    }
    return entries
  })

  // ── Route + sections ───────────────────────────────────────────────────
  await goto('/settings')
  await waitForSettings()
  let text = await body()
  check('/settings renders the Account Settings heading', text.includes('Account Settings'))
  check('all six settings sections are exposed as tabs', (await page.$$('[role="tab"]')).length === 6)
  for (const label of [
    'Profile Information',
    'Account Information',
    'Password & Security',
    'Privacy Settings',
    'Notification Preferences',
    'Account Lifecycle',
  ]) {
    check(`settings tab exists: ${label}`, text.includes(label))
  }

  const initialName = await valueOf('#settings-name')
  const initialUsername = await valueOf('#settings-username')
  check('profile form is populated from the account store', initialName === 'Santun Ray')
  check('username is present and editable', Boolean(initialUsername && initialUsername.length >= 3))
  const saveDisabledWhenClean = await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((node) =>
      (node.textContent ?? '').includes('Save Changes'),
    )
    return button?.disabled ?? null
  })
  check('Save Changes is disabled while the profile is unchanged', saveDisabledWhenClean === true)

  // ── Profile validation ─────────────────────────────────────────────────
  await setReactValue('#settings-name', 'A')
  await clickButton('Save Changes')
  await waitForText('Full name must be at least 3 characters.')
  text = await body()
  check('too-short full name is rejected', text.includes('Full name must be at least 3 characters.'))
  check('validation announces an alert state', Boolean(await page.$('[role="alert"]')))

  await setReactValue('#settings-name', 'Santun Ray')
  await setReactValue('#settings-username', 'bad name!')
  await clickButton('Save Changes')
  await waitForText('Username can use lowercase letters')
  check('invalid username is rejected', (await body()).includes('Username can use lowercase letters'))

  await setReactValue('#settings-username', initialUsername)
  await setReactValue('#settings-website', 'javascript:alert(1)')
  await clickButton('Save Changes')
  await waitForText('Website must use an http:// or https:// address.')
  check('non-http(s) website is rejected', (await body()).includes('Website must use an http:// or https:// address.'))

  // ── Profile persistence ────────────────────────────────────────────────
  await setReactValue('#settings-website', 'example.com')
  await setReactValue('#settings-bio', 'Part 7 smoke bio — persisted safely.')
  await clickButton('Save Changes')
  await waitForText('Profile updated successfully.')
  check('valid profile save reports success', (await body()).includes('Profile updated successfully.'))

  const savedProfile = await accountFor('student@besttimelearn.com')
  check(
    'bio is persisted in the account row',
    savedProfile?.bio === 'Part 7 smoke bio — persisted safely.',
  )
  check(
    'bare website is normalized to https://',
    savedProfile?.website === 'https://example.com/',
  )
  check('profile save records an audit event', await page.evaluate(() => {
    const events = JSON.parse(window.localStorage.getItem('btl.security-events') ?? '[]')
    return events.some(
      (event) => event.actorId === 'usr-student' && event.action === 'profile_updated',
    )
  }))

  await goto('/profile', 'Part 7 smoke bio — persisted safely.')
  const profileHref = await page.evaluate(() => {
    const links = [...document.querySelectorAll('a')]
    return links.find((link) => (link.textContent ?? '').includes('https://example.com/'))?.getAttribute('href') ?? null
  })
  check('Profile shows the saved bio', (await body()).includes('Part 7 smoke bio — persisted safely.'))
  check('Profile renders the website as a safe https link', profileHref === 'https://example.com/')

  // ── Protected account information ──────────────────────────────────────
  await goto('/settings?tab=account', 'Account Information')
  text = await body()
  check('account tab shows the sign-in email', text.includes('student@besttimelearn.com'))
  check('account tab explains protected identity fields', text.includes('Protected identity, role and status fields'))
  const editableEmail = await page.$$eval(
    'input, textarea',
    (elements, email) => elements.some((element) => element.value === email),
    'student@besttimelearn.com',
  )
  check('email is not exposed as an editable input', editableEmail === false)

  // ── Notification preferences reuse ─────────────────────────────────────
  await goto('/settings?tab=notifications', 'Notification Preferences')
  text = await body()
  check('notification summary lists real preference groups', text.includes('Comments on my posts') && text.includes('Essential security & system notices'))
  const prefsLink = await page.evaluate(
    () => document.querySelector('a[href="/notifications?prefs=1"]')?.getAttribute('href') ?? null,
  )
  check('notification preferences link to the single editor', prefsLink === '/notifications?prefs=1')
  await page.evaluate(() => document.querySelector('a[href="/notifications?prefs=1"]')?.click())
  await waitForText('নোটিফিকেশন সেটিংস')
  check('?prefs=1 opens the existing Notifications preference dialog', (await body()).includes('নোটিফিকেশন সেটিংস'))

  // ── Lifecycle link ─────────────────────────────────────────────────────
  await goto('/settings?tab=danger', 'Account Lifecycle')
  text = await body()
  const deletionHref = await page.evaluate(
    () => document.querySelector('a[href="/settings/delete-account"]')?.getAttribute('href') ?? null,
  )
  check('lifecycle section links to the existing deletion flow', deletionHref === '/settings/delete-account')
  check('lifecycle section states deactivation is unavailable', text.includes('Deactivation is not implemented'))

  // ── Password change ────────────────────────────────────────────────────
  await goto('/settings?tab=security', 'Change Password')
  check(
    'email verification is honestly marked unavailable',
    (await body()).includes('Not tracked in demo'),
  )
  await setReactValue('#settings-current-password', 'WrongPass1')
  await setReactValue('#settings-new-password', 'Student@67890')
  await setReactValue('#settings-confirm-password', 'Student@67890')
  await clickButton('Update Password')
  await waitForText('Current password is incorrect.')
  check('wrong current password is rejected', (await body()).includes('Current password is incorrect.'))

  await setReactValue('#settings-current-password', 'Student@12345')
  await setReactValue('#settings-new-password', 'short1')
  await setReactValue('#settings-confirm-password', 'short1')
  await clickButton('Update Password')
  await waitForText('Password must be at least 10 characters.')
  check('password policy is enforced on change', (await body()).includes('Password must be at least 10 characters.'))

  await setReactValue('#settings-new-password', 'Student@67890')
  await setReactValue('#settings-confirm-password', 'Student@67890')
  await clickButton('Update Password')
  await waitForText('Password updated successfully.')
  check('valid password change reports success', (await body()).includes('Password updated successfully.'))

  const changedAccount = await accountFor('student@besttimelearn.com')
  check('password change writes a new hash', Boolean(changedAccount?.passwordHash && changedAccount.passwordHash.length > 20))
  check('password change records a changed-at timestamp', Boolean(changedAccount?.passwordChangedAt))
  check(
    'new password is never stored in plaintext',
    Boolean(changedAccount) && !JSON.stringify(changedAccount).includes('Student@67890'),
  )

  await setReactValue('#settings-current-password', 'Student@67890')
  await setReactValue('#settings-new-password', 'Student@12345')
  await setReactValue('#settings-confirm-password', 'Student@12345')
  await clickButton('Update Password')
  await waitForText('This password was used before')
  check(
    'the password just replaced cannot be reused immediately',
    (await body()).includes('This password was used before'),
  )

  await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  await login('student@besttimelearn.com', 'Student@67890')
  check('sign-in works with the new password', page.url().includes('/feed'))

  await goto('/settings?tab=security', 'Security Overview')
  check('security history records the password change', (await body()).includes('Password changed'))

  // ── Privacy persistence + enforcement ─────────────────────────────────
  await goto('/settings?tab=privacy', 'Privacy Settings')
  const privacySwitch = await page.$('[role="switch"][aria-label="Show my profile in Members and global search"]')
  check('privacy switch is rendered with an accessible label', Boolean(privacySwitch))
  await page.evaluate(() => {
    const element = document.querySelector(
      '[role="switch"][aria-label="Show my profile in Members and global search"]',
    )
    element?.click()
  })
  await pause(200)
  check('privacy switch updates its state', (await page.evaluate(() => document.querySelector('[role="switch"]')?.getAttribute('aria-checked'))) === 'false')
  await clickButton('Save Privacy Settings')
  await waitForText('Privacy settings updated successfully.')
  check('privacy save reports verified success', (await body()).includes('Privacy settings updated successfully.'))
  const storedPrivacy = await page.evaluate(() =>
    JSON.parse(window.localStorage.getItem('btl.privacy-prefs-usr-student') ?? 'null'),
  )
  check('discoverability preference is persisted as off', storedPrivacy?.discoverable === false)

  // Another member cannot discover the hidden profile.
  await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  await login('user@besttimelearn.com', 'User@12345')
  await goto('/members', 'Members')
  check(
    'hidden member is absent from the Members directory for non-admins',
    !(await body()).includes('Santun Ray'),
  )
  await page.focus('[data-testid="search-form-desktop"] input')
  await setReactValue('[data-testid="search-form-desktop"] input', 'Santun')
  await pause(800)
  const searchText = await page.evaluate(
    () => document.querySelector('#global-search-listbox')?.innerText ?? '',
  )
  check(
    'hidden member is absent from global member search for non-admins',
    !searchText.includes('Santun Ray'),
  )

  // Admin moderation bypass stays intact.
  await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  await login('admin@besttimelearn.com', 'Admin@12345')
  await goto('/members', 'Members')
  check('admin still sees the hidden member for moderation', (await body()).includes('Santun Ray'))

  // ── Responsive layout ──────────────────────────────────────────────────
  for (const width of [240, 375, 768, 1280]) {
    await page.setViewport({ width, height: 900 })
    await page.goto(BASE + '/settings?tab=profile', { waitUntil: 'networkidle2' })
    await waitForSettings()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    check(`settings layout has no horizontal overflow at ${width}px`, overflow <= 1)
  }
  await page.setViewport({ width: 1440, height: 1000 })

  // ── Auth guard ─────────────────────────────────────────────────────────
  await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  await page.goto(BASE + '/settings', { waitUntil: 'networkidle2' })
  await page.waitForFunction(() => location.pathname === '/login', { timeout: 15000 })
  check('/settings redirects to /login without a session', page.url().includes('/login'))

  // ── Restore ────────────────────────────────────────────────────────────
  await page.evaluate((entries) => {
    for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
      const key = window.localStorage.key(index)
      if (key && key.startsWith('btl.')) window.localStorage.removeItem(key)
    }
    for (const [key, value] of Object.entries(entries)) {
      if (value !== null) window.localStorage.setItem(key, value)
    }
  }, snapshot)

  check('no console errors', consoleErrors.length === 0)
  if (consoleErrors.length > 0) console.log('console errors:', consoleErrors)
} catch (error) {
  console.error('FATAL:', error)
  check('fatal error', false)
} finally {
  if (snapshot) {
    try {
      await page.evaluate((entries) => {
        for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
          const key = window.localStorage.key(index)
          if (key && key.startsWith('btl.')) window.localStorage.removeItem(key)
        }
        for (const [key, value] of Object.entries(entries)) {
          if (value !== null) window.localStorage.setItem(key, value)
        }
      }, snapshot)
    } catch {
      /* page may be closed */
    }
  }
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(
  `\nPart 7 account-settings smoke: ${results.length - failed.length}/${results.length} PASS`,
)
if (failed.length) {
  console.log('failed:', failed.map(([name]) => name).join(' | '))
  process.exitCode = 1
}
