// Smoke test: wide-palette color picker (text color + highlight) in Create Post.
// Usage: node scripts/smoke-colors.mjs   (preview server must run on :4173)
import puppeteer from 'puppeteer-core'

const BASE = process.env.BASE_URL || 'http://localhost:4173'

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true,
  args: ['--no-sandbox'],
})

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
let failures = 0
const check = (label, ok, extra) => {
  console.log(ok ? 'PASS' : 'FAIL', '-', label)
  if (!ok) {
    if (extra !== undefined) console.log('      got:', JSON.stringify(extra).slice(0, 500))
    failures += 1
  }
}

const errors = []
const context = await browser.createBrowserContext()
const page = await context.newPage()
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push(e.message))
await page.setViewport({ width: 1440, height: 1000 })

await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
await page.type('#email', 'admin@besttimelearn.com')
await page.type('#password', 'Admin@12345')
await page.click('button[type="submit"]')
await pause(1500)
await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
await page.waitForSelector('#body', { timeout: 10000 })
await pause(500)

const editorHtml = () => page.evaluate(() => document.querySelector('#body')?.innerHTML)
const type = async (text) => {
  await page.click('#body')
  await pause(150)
  await page.type('#body', text)
  await pause(150)
}
const selectText = (needle) =>
  page.evaluate((needle) => {
    const root = document.querySelector('#body')
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    let node
    while ((node = walker.nextNode())) {
      const i = node.data.indexOf(needle)
      if (i !== -1) {
        const range = document.createRange()
        range.setStart(node, i)
        range.setEnd(node, i + needle.length)
        const sel = window.getSelection()
        sel.removeAllRanges()
        sel.addRange(range)
        return true
      }
    }
    return false
  }, needle)

const openPopup = async (label) => {
  // Close any popups still open from a previous step before toggling this one.
  await page.keyboard.press('Escape')
  await pause(80)
  const ok = await page.evaluate((label) => {
    const btn = document.querySelector(`button[aria-label="${label}"]`)
    if (btn) btn.click()
    return !!btn
  }, label)
  await pause(250)
  return ok
}
const popupCells = () =>
  page.evaluate(() =>
    document.querySelectorAll('div[role="dialog"][aria-label$="পিকার"] button[aria-label^="রঙ #"]').length,
  )
const clickCell = (hex) =>
  page.evaluate((hex) => {
    const btn = document.querySelector(`div[role="dialog"][aria-label$="পিকার"] button[aria-label="রঙ ${hex}"]`)
    if (btn) btn.click()
    return !!btn
  }, hex)

/* ---------- 1. Text color picker opens & is wide ---------- */
await type('colorful sample text here')
await selectText('sample')
check('popup opens', await openPopup('টেক্সট রঙ — আরও রঙ'))
const cellCount = await popupCells()
console.log('text-color palette cells:', cellCount)
check('wide palette (≥ 80 cells)', cellCount >= 80, cellCount)

/* ---------- 2. Pick a green tone → span with color ---------- */
check('click #35e953 cell', await clickCell('#35e953'))
await pause(300)
const afterPick = await editorHtml()
console.log('editor:', afterPick)
check('green color applied to selection', /color:\s*(rgb\(53,\s*233,\s*83\)|#35e953)/i.test(afterPick ?? ''), afterPick)
check('unselected text not recolored', !/color:\s*(rgb\(53,\s*233,\s*83\)|#35e953)[^<]*here/i.test(afterPick ?? ''), afterPick)

/* ---------- 3. Recent colors now shown ---------- */
await selectText('sample')
await openPopup('টেক্সট রঙ — আরও রঙ')
const recentCount = await page.evaluate(() => {
  const dlg = document.querySelector('div[role="dialog"][aria-label$="পিকার"]')
  if (!dlg) return -1
  const headings = Array.from(dlg.querySelectorAll('p')).map((p) => p.textContent)
  const idx = headings.findIndex((h) => h === 'সাম্প্রতিক')
  if (idx === -1) return 0
  // count cells inside the recent grid only (first 10-col grid after the heading)
  const grids = Array.from(dlg.querySelectorAll('.grid-cols-10'))
  return grids.length > 0 ? grids[0].querySelectorAll('button').length : 0
})
console.log('recent cells:', recentCount)
check('recent colors remembered', recentCount >= 1, recentCount)

/* ---------- 4. Highlight picker applies background ---------- */
await selectText('sample')
check('highlight popup opens', await openPopup('হাইলাইট — আরও রঙ'))
const hlCells = await popupCells()
check('highlight palette is wide too', hlCells >= 80, hlCells)
check('click #186ddc cell', await clickCell('#186ddc'))
await pause(300)
const afterHl = await editorHtml()
console.log('editor:', afterHl)
check('highlight applied', /background(-color)?:\s*(rgb\(24,\s*109,\s*220\)|#186ddc)/i.test(afterHl ?? ''), afterHl)

/* ---------- 5. Clear (মুছো) resets ---------- */
await selectText('sample')
await openPopup('টেক্সট রঙ — আরও রঙ')
await page.evaluate(() => {
  const dlg = document.querySelector('div[role="dialog"][aria-label$="পিকার"]')
  const clearBtn = dlg ? Array.from(dlg.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') ?? '').includes('মুছো')) : null
  clearBtn?.click()
})
await pause(300)
const afterClear = await editorHtml()
console.log('editor after clear:', afterClear)
check(
  'clear action resets color (green removed, highlight kept)',
  !/rgb\(53,\s*233,\s*83\)|#35e953/i.test(afterClear ?? '') && /background-color/i.test(afterClear ?? ''),
  afterClear,
)

console.log('\npage errors:', errors.length ? errors : 'none')
check('no page/console errors', errors.length === 0)
await context.close()
await browser.close()
console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
