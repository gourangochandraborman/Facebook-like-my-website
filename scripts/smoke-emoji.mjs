// One-off verification: full Unicode emoji picker + custom emoji upload flow.
import puppeteer from 'puppeteer-core'

const BASE = process.env.BASE_URL || 'http://localhost:5173'
const PNG = 'C:\\Users\\USER\\AppData\\Local\\Temp\\opencode\\emoji-test.png'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})

const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000 })
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(e.message))

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
let failures = 0
const check = (label, ok) => {
  console.log(ok ? 'PASS' : 'FAIL', '-', label)
  if (!ok) failures += 1
}

const go = async (path) => {
  await page.goto(BASE + path, { waitUntil: 'networkidle2' })
  await page
    .waitForFunction(() => document.body.innerText.trim().length > 80, { timeout: 10000 })
    .catch(() => {})
  await pause(700)
}

// ---------- 1. Login as demo student ----------
await go('/login')
await page.type('#email', 'student@besttimelearn.com')
await page.type('#password', 'Student@12345')
await page.click('button[type="submit"]')
await pause(1500)
console.log('LOGIN url:', await page.url())

// ---------- 2. Open comments on the first post with a comment button ----------
const opened = await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button')).filter((b) =>
    b.textContent.trim().startsWith('Comment'),
  )
  if (btns[0]) {
    btns[0].click()
    return true
  }
  return false
})
await pause(600)
check('comment section opened', opened)
// Scroll the composer into view (it may start below the fold).
await page.evaluate(() => {
  document.querySelector('#comment-body')?.scrollIntoView({ block: 'center' })
})
await pause(400)

// ---------- 3. Click the smiley in the lightweight toolbar ----------
const smileyClicked = await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button[aria-label="ইমোজি পিকার খুলুন"]'))
  const target = btns[btns.length - 1]
  if (target) {
    target.click()
    return true
  }
  return false
})
await pause(500)
check('smiley button clicked', smileyClicked)

// ---------- 4. Panel visible, fixed positioned, reasonably sized ----------
const panel = await page.evaluate(() => {
  const el = document.querySelector('div[role="dialog"][aria-label="ইমোজি পিকার"]')
  if (!el) return null
  const r = el.getBoundingClientRect()
  const style = window.getComputedStyle(el)
  return { top: r.top, bottom: r.bottom, left: r.left, height: r.height, width: r.width, position: style.position }
})
console.log('panel rect:', panel)
check('panel visible & fixed', !!panel && panel.position === 'fixed' && panel.height > 150 && panel.width >= 300)
check('panel not clipped (inside viewport)', !!panel && panel.top >= 0 && panel.bottom <= 1000 && panel.left >= 0)

// ---------- 5. Full Unicode set rendered (smileys group ~170) ----------
const smileyCount = await page.evaluate(() => {
  const panel = document.querySelector('div[role="dialog"][aria-label="ইমোজি পিকার"]')
  if (!panel) return -1
  return panel.querySelectorAll('button.text-xl').length
})
console.log('smileys group count:', smileyCount)
check('smileys group shows 150+ emojis', smileyCount >= 150)

// ---------- 6. Emoji total across categories via search ----------
await page.type('div[role="dialog"][aria-label="ইমোজি পিকার"] input[aria-label="ইমোজি খুঁজুন"]', 'face')
await pause(400)
const faceCount = await page.evaluate(() => {
  const panel = document.querySelector('div[role="dialog"][aria-label="ইমোজি পিকার"]')
  return panel ? panel.querySelectorAll('button.text-xl').length : -1
})
console.log('search "face" matches:', faceCount)
check('global search returns many "face" matches', faceCount >= 30)
// Clear the search box like a real user: click to focus, Ctrl+A, Backspace.
const searchInput = 'div[role="dialog"][aria-label="ইমোজি পিকার"] input[aria-label="ইমোজি খুঁজুন"]'
await page.click(searchInput)
await page.keyboard.down('Control')
await page.keyboard.press('KeyA')
await page.keyboard.up('Control')
await page.keyboard.press('Backspace')
await pause(300)

// ---------- 7. Insert a unicode emoji into the comment box ----------
await page.evaluate(() => {
  const panel = document.querySelector('div[role="dialog"][aria-label="ইমোজি পিকার"]')
  const btn = panel?.querySelectorAll('button.text-xl')[0]
  btn?.click()
})
await pause(300)
const editorHasEmoji = await page.evaluate(() => {
  const el = document.querySelector('#comment-body')
  return !!el && /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(el.textContent ?? '')
})
check('unicode emoji inserted into comment editor', editorHasEmoji)

// ---------- 8. Upload a custom emoji ----------
await page.evaluate(() => {
  const panel = document.querySelector('div[role="dialog"][aria-label="ইমোজি পিকার"]')
  const tabs = panel ? Array.from(panel.querySelectorAll('button[title]')) : []
  // Custom tab is always the last titled button in the tab strip.
  tabs[tabs.length - 1]?.click()
})
await pause(200)
const fileInput = await page.$('div[role="dialog"][aria-label="ইমোজি পিকার"] input[type="file"]')
if (!fileInput) {
  check('custom file input present', false)
} else {
  await fileInput.uploadFile(PNG)
  await pause(800)
  const customCount = await page.evaluate(() =>
    JSON.parse(window.localStorage.getItem('btl.custom-emojis') ?? '[]').length,
  )
  console.log('custom emojis stored:', customCount)
  check('custom emoji stored in localStorage', customCount === 1)

  const inserted = await page.evaluate(() => {
    const panel = document.querySelector('div[role="dialog"][aria-label="ইমোজি পিকার"]')
    // The upload tile also matches aria-label^="কাস্টম ইমোজি" — scope to the
    // per-emoji wrapper (.group/custom) so we hit the insert button, not upload/delete.
    const btn = panel?.querySelector('[class*="group/custom"] button[aria-label^="কাস্টম ইমোজি"]:not([aria-label$="মুছো"])')
    if (!btn) {
      return {
        ok: false,
        debug: {
          exists: !!panel,
          pressed: panel
            ? Array.from(panel.querySelectorAll('button[title]')).map((b) => [b.title, b.getAttribute('aria-pressed')])
            : null,
          inputValue: panel?.querySelector('input')?.value ?? null,
          stored: JSON.parse(window.localStorage.getItem('btl.custom-emojis') ?? '[]').map((e) => e.name),
        },
      }
    }
    btn.click()
    const state = {
      ok: true,
      editorHtml: document.querySelector('#comment-body')?.innerHTML.slice(0, 600),
      storedLen: (JSON.parse(window.localStorage.getItem('btl.custom-emojis') ?? '[]')[0]?.dataUrl ?? '').length,
    }
    return state
  })
  if (!inserted.ok) console.log('DEBUG:', JSON.stringify(inserted, null, 1))
  if (!inserted.ok) console.log('DEBUG:', JSON.stringify(inserted.debug, null, 1))
  check('custom emoji button clicked', inserted.ok)
  await pause(300)
  const editorHasCustom = await page.evaluate(() => {
    const el = document.querySelector('#comment-body')
    return !!el && el.querySelectorAll('img.btl-emoji').length >= 1
  })
  check('custom emoji <img class=btl-emoji> inserted into editor', editorHasCustom)
}

// ---------- 9. Type a word and submit the comment ----------
// (verify the sanitizer keeps the custom emoji through write+render)
await page.type('#comment-body', ' custom test')
await pause(300)
await page.evaluate(() => {
  const btn = document.querySelector('button[aria-label="কমেন্ট পাঠাও"]')
  btn?.click()
})
await pause(1200)
const rendered = await page.evaluate(() => {
  const imgs = Array.from(document.querySelectorAll('li img.btl-emoji'))
  return { imgCount: imgs.length, firstWidth: imgs[0]?.getAttribute('width') }
})
console.log('rendered custom emoji imgs in comments:', rendered.imgCount)
check('custom emoji survives sanitize + render in comment', rendered.imgCount >= 1)

console.log('\npage errors:', errors.length ? errors : 'none')
check('no page/console errors', errors.length === 0)

await browser.close()
console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
