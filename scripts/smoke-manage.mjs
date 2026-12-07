import puppeteer from 'puppeteer-core'
const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true, args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })
await page.evaluateOnNewDocument(() => {
  // grants clipboard for copy test
  try { Object.defineProperty(navigator, '__grant', { value: true }) } catch {}
})
const errors = []
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()))
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const body = () => page.evaluate(() => document.body.innerText)
const url = () => page.url()
const setReactInput = (sel, value) => page.evaluate((s, v) => {
  const el = document.querySelector(s)
  if (!el) return false
  const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  setter.call(el, v)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  return true
}, sel, value)
const clickMenuItem = async (label) => page.evaluate((l) => {
  const item = Array.from(document.querySelectorAll('[role="menuitem"]')).find((b) => b.textContent?.trim().includes(l))
  if (item) { item.click(); return true }
  return false
}, label)

// ---------- LOGIN as paid student (owner of post-1) ----------
await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
await pause(400)
await setReactInput('#email', 'student@besttimelearn.com')
await setReactInput('#password', 'Student@12345')
await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
await page.waitForFunction(() => location.pathname === '/feed', { timeout: 9000 })
await pause(1000)
console.log('LOGIN:', url().includes('/feed') ? 'PASS' : 'FAIL')

// ---------- 2. Hide flow on a visible post (post-8, "আজকের রিডিং টেবিল") ----------
const hideClicked = await page.evaluate(() => {
  const card = Array.from(document.querySelectorAll('article')).find((a) => a.textContent?.includes('আজকের রিডিং টেবিল'))
  const btn = card?.querySelector('button[aria-label="আরও বিকল্প"]')
  if (btn) { btn.click(); return true }
  return false
})
await pause(300)
const hideItem = await clickMenuItem('আমার ফিড থেকে লুকাও')
await pause(500)
const afterHide = await body()
console.log('OPEN MENU:', hideClicked ? 'PASS' : 'FAIL')
console.log('HIDE ITEM:', hideItem ? 'PASS' : 'FAIL')
console.log('HIDDEN CHIP:', afterHide.includes('লুকানো 1') ? 'PASS' : 'FAIL')
console.log('POST GONE FROM FEED:', !afterHide.includes('আজকের রিডিং টেবিল') ? 'PASS' : 'FAIL')

// show again
const showClicked = await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('লুকানো 1') && b.textContent?.includes('দেখাও'))
  if (btn) { btn.click(); return true }
  return false
})
await pause(400)
const afterShow = await body()
console.log('SHOW AGAIN:', showClicked && afterShow.includes('আজকের রিডিং টেবিল') ? 'PASS' : 'FAIL')

// ---------- 3. Copy link ----------
await page.evaluate(() => {
  const card = Array.from(document.querySelectorAll('article')).find((a) => a.textContent?.includes('আজকের স্টাডি প্ল্যান'))
  card?.querySelector('button[aria-label="আরও বিকল্প"]')?.click()
  return true
})
await pause(250)
const copyItem = await clickMenuItem('লিংক কপি')
await pause(400)
const afterCopy = await body()
console.log('COPY LINK NOTICE:', copyItem && afterCopy.includes('লিংক কপি হয়েছে') ? 'PASS' : 'FAIL')

// ---------- 4. Edit flow ----------
await page.evaluate(() => {
  const card = Array.from(document.querySelectorAll('article')).find((a) => a.textContent?.includes('আজকের স্টাডি প্ল্যান'))
  card?.querySelector('button[aria-label="আরও বিকল্প"]')?.click()
  return true
})
await pause(250)
await clickMenuItem('এডিট করো')
await page.waitForFunction(() => location.pathname === '/create' && location.search.includes('edit='), { timeout: 8000 })
await pause(400)
const prefillTitle = await page.evaluate(() => document.querySelector('#title')?.value)
console.log('EDIT PREFILLED TITLE:', prefillTitle === 'আজকের স্টাডি প্ল্যান — Day 42' ? 'PASS' : `FAIL (${prefillTitle})`)
const newTitle = 'আজকের স্টাডি প্ল্যান — Day 43'
await setReactInput('#title', newTitle)
await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('আপডেট করো'))
  btn?.click()
})
await page.waitForFunction(() => location.pathname === '/feed', { timeout: 8000 })
await pause(1400)
const afterEditUrl = await page.url()
const afterEdit = await body()
console.log('URL AFTER EDIT:', afterEditUrl)
console.log('TEXT HAS Skeleton-msg:', afterEdit.includes('আরও পোস্ট লোড হচ্ছে') || afterEdit.includes('আরও পোস্ট লোড করো'))
console.log('TEXT HAS ErrorState:', afterEdit.includes('ফিড লোড করা যায়নি'))
console.log('TEXT HAS Day 43:', afterEdit.includes('Day 43'))
console.log('TEXT (head):', afterEdit.replace(/\n+/g, ' | ').slice(0, 400))
console.log('EDIT SAVED + DEEPLINK:', afterEdit.includes(newTitle) ? 'PASS' : 'FAIL')
console.log('EDITED LABEL:', afterEdit.includes('Edited') ? 'PASS' : 'FAIL')

// ---------- 5. Delete (soft) flow as owner ----------
await page.evaluate(() => {
  const card = Array.from(document.querySelectorAll('article')).find((a) => a.textContent?.includes('Day 43'))
  card?.querySelector('button[aria-label="আরও বিকল্প"]')?.click()
  return true
})
await pause(250)
const deleteItem = await clickMenuItem('Delete করুন')
await pause(300)
const confirmClick = await page.evaluate(() => {
  const dialog = Array.from(document.querySelectorAll('[role="dialog"]')).at(-1)
  const btn = Array.from(dialog?.querySelectorAll('button') ?? []).find((b) => b.textContent?.trim() === 'Delete করো')
  if (btn) { btn.click(); return true }
  return false
})
await pause(500)
const afterDelete = await body()
console.log('SOFT DELETE CONFIRM:', deleteItem && confirmClick ? 'PASS' : 'FAIL')
console.log('DELETED NOTICE:', afterDelete.includes('delete হয়েছে') ? 'PASS' : 'FAIL')
console.log('POST HIDDEN:', !afterDelete.includes('Day 43') ? 'PASS' : 'FAIL')

// ---------- 6. Login as admin → Deleted filter → restore ----------
await page.evaluate(() => localStorage.removeItem('btl.session'))
await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
await pause(400)
await setReactInput('#email', 'admin@besttimelearn.com')
await setReactInput('#password', 'Admin@12345')
await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
await page.waitForFunction(() => location.pathname === '/feed', { timeout: 9000 })
await pause(1000)
// open the Deleted admin chip
const deletedChip = await page.evaluate(() => {
  const chip = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.trim() === '🗑 Deleted')
  if (chip) { chip.click(); return true }
  return false
})
await pause(700)
const deletedView = await body()
console.log('ADMIN DELETED VIEW:', deletedChip && deletedView.includes('Day 43') ? 'PASS' : 'FAIL')
// restore via ⋮ → Restore করুন
await page.evaluate(() => {
  const card = Array.from(document.querySelectorAll('article')).find((a) => a.textContent?.includes('Day 43'))
  card?.querySelector('button[aria-label="আরও বিকল্প"]')?.click()
  return true
})
await pause(250)
const restoreItem = await clickMenuItem('Restore করুন')
await pause(300)
const restoreClick = await page.evaluate(() => {
  const dialog = Array.from(document.querySelectorAll('[role="dialog"]')).at(-1)
  const btn = Array.from(dialog?.querySelectorAll('button') ?? []).find((b) => b.textContent?.trim() === 'Restore করো')
  if (btn) { btn.click(); return true }
  return false
})
await pause(500)
const afterRestore = await body()
console.log('RESTORE CONFIRM:', restoreItem && restoreClick ? 'PASS' : 'FAIL')
console.log('RESTORE NOTICE:', afterRestore.includes('restore হয়েছে') ? 'PASS' : 'FAIL')

// back to the normal feed (post left the Deleted view after restore)
await page.evaluate(() => {
  const clear = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'ফিল্টার মুছো')
  clear?.click()
})
await pause(700)

// ---------- 7. Pin toggle (admin) — pin the restore post, check lane order ----------
await page.evaluate(() => {
  const card = Array.from(document.querySelectorAll('article')).find((a) => a.textContent?.includes('Day 43'))
  card?.querySelector('button[aria-label="আরও বিকল্প"]')?.click()
  return true
})
await pause(250)
const pinItem = await clickMenuItem('পিন করুন')
await pause(500)
const articlesAfterPin = await page.evaluate(() => Array.from(document.querySelectorAll('article')).map((a) => a.textContent))
const day43Index = articlesAfterPin.findIndex((t) => t.includes('Day 43'))
console.log('PIN TOGGLE:', pinItem ? 'PASS' : 'FAIL')
console.log('PINNED FIRST LANE:', day43Index === 0 ? 'PASS' : `FAIL (index=${day43Index})`)

// ---------- 8. Audit log written ----------
const audit = await page.evaluate(() => JSON.parse(localStorage.getItem('btl.security-events') || '[]').map((e) => e.action))
console.log('AUDIT delete_post:', audit.includes('delete_post') ? 'PASS' : 'FAIL')
console.log('AUDIT restore_post:', audit.includes('restore_post') ? 'PASS' : 'FAIL')
console.log('AUDIT pin_post:', audit.includes('pin_post') ? 'PASS' : 'FAIL')

// ---------- 9. Share modal (public post) ----------
await page.evaluate(() => {
  const clear = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'ফিল্টার মুছো')
  clear?.click()
})
await pause(500)
await page.evaluate(() => {
  const card = Array.from(document.querySelectorAll('article')).find((a) => a.textContent?.includes('Day 43'))
  card?.querySelector('button[aria-label="আরও বিকল্প"]')?.click()
  return true
})
await pause(250)
await clickMenuItem('শেয়ার করো')
await pause(350)
const shareModal = await body()
console.log('SHARE MODAL:', shareModal.includes('পোস্ট শেয়ার করো') ? 'PASS' : 'FAIL')
const copyInModal = await page.evaluate(() => {
  const dialog = Array.from(document.querySelectorAll('[role="dialog"]')).at(-1)
  const btn = Array.from(dialog?.querySelectorAll('button') ?? []).find((b) => b.textContent?.includes('কপি লিংক'))
  if (btn) { btn.click(); return true }
  return false
})
await pause(400)
const afterShareCopy = await body()
console.log('SHARE COPY LINK:', copyInModal && afterShareCopy.includes('লিংক কপি হয়েছে') ? 'PASS' : 'FAIL')
console.log('PAGE ERRORS:', errors.length ? errors : 'none')

process.exit(0)
