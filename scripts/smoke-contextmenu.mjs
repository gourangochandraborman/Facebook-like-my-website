// Smoke test: right-click context menu in the Create Post editor.
// Tests: Paste · Paste without formatting · Undo · Redo · Select All · Bold · Copy · Cut
// Usage: node scripts/smoke-contextmenu.mjs   (preview server must run on :4173)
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
    if (extra !== undefined) console.log('      got:', JSON.stringify(extra).slice(0, 600))
    failures += 1
  }
}

const errors = []
const context = await browser.createBrowserContext()
await context.overridePermissions(BASE, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write'])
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

const editorHtml = () => page.evaluate(() => document.querySelector('#body')?.innerHTML ?? '')
const editorText = () => page.evaluate(() => document.querySelector('#body')?.innerText ?? '')
const setClipboard = (type, payload) =>
  page.evaluate((type, payload) => {
    if (type === 'plain') return navigator.clipboard.writeText(payload)
    const html = payload
    const plain = payload.replace(/<[^>]*>/g, '')
    const item = new ClipboardItem({
      'text/html': new Blob([html], { type: 'text/html' }),
      'text/plain': new Blob([plain], { type: 'text/plain' }),
    })
    return navigator.clipboard.write([item])
  }, type, payload)
const rightClick = async () => {
  await page.click('#body', { button: 'right' })
  await pause(300)
}
const clickMenuItem = (label) =>
  page.evaluate((label) => {
    const menu = document.querySelector('[role="menu"][aria-label="এডিটর কর্মকাণ্ড"]')
    if (!menu) return { found: false, reason: 'menu not open' }
    const btn = Array.from(menu.querySelectorAll('button[role="menuitem"]')).find((b) =>
      b.textContent?.includes(label),
    )
    if (!btn) return { found: false, reason: 'item not found' }
    const r = btn.getBoundingClientRect()
    return {
      found: true,
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
    }
  }, label)
const menuClick = async (label) => {
  const info = await clickMenuItem(label)
  if (!info.found) return info
  // Trusted user gesture — required for execCommand('cut') and friends.
  await page.mouse.click(info.x, info.y)
  return info
}

const clearEditor = () =>
  page.evaluate(() => {
    const el = document.querySelector('#body')
    if (el) el.innerHTML = ''
    el?.dispatchEvent(new Event('input', { bubbles: true }))
  })

/* ---------- 1. Paste inserts clipboard text ---------- */
await page.type('#body', 'seed text')
await setClipboard('plain', 'CLIPBOARD_PASTE_OK')
await rightClick()
const pasteClick = await menuClick('পেস্ট')
console.log('paste click:', pasteClick)
await pause(400)
check('পেস্ট inserts clipboard text', (await editorText()).includes('CLIPBOARD_PASTE_OK'))

/* ---------- 2. Paste without formatting inserts RAW text ---------- */
await clearEditor()
await page.type('#body', 'x')
await setClipboard('rich', '<b>RICH_BOLD_PASTE</b>')
await rightClick()
const plainClick = await menuClick('ফরম্যাটিং ছাড়া পেস্ট')
console.log('plain-paste click:', plainClick)
await pause(400)
const afterPlain = await editorHtml()
console.log('editor after plain paste:', afterPlain)
check('plain-paste inserted the text', (await editorText()).includes('RICH_BOLD_PASTE'), afterPlain)
check('plain-paste stripped <b> formatting', !/<b>/i.test(afterPlain), afterPlain)

/* ---------- 3. Rich paste keeps sanitized formatting ---------- */
await clearEditor()
await page.type('#body', 'x')
await setClipboard('rich', '<b>RICH_KEPT</b>')
await rightClick()
const richClick = await menuClick('পেস্ট')
console.log('rich-paste click:', richClick)
await pause(400)
const afterRich = await editorHtml()
console.log('editor after rich paste:', afterRich)
check('rich paste keeps <b>', /<b[^>]*>RICH_KEPT<\/b>/i.test(afterRich), afterRich)

/* ---------- 4. Undo / Redo ---------- */
await clearEditor()
await page.type('#body', 'undo test')
await pause(200)
await rightClick()
await menuClick('আনডু')
await pause(400)
const afterUndo = await editorText()
check('undo removes last typed text', !afterUndo.includes('undo test'), afterUndo)
await rightClick()
await menuClick('রিডু')
await pause(400)
const afterRedo = await editorText()
check('redo restores the text', afterRedo.includes('undo test'), afterRedo)

/* ---------- 5. Select All ---------- */
await clearEditor()
await page.type('#body', 'select all test content')
await pause(200)
await rightClick()
await menuClick('সব সিলেক্ট')
await pause(200)
const selText = await page.evaluate(() => String(window.getSelection()))
check('select all captures editor text', selText.includes('select all test content'), selText)

/* ---------- 6. Bold from context menu ---------- */
await clearEditor()
await page.type('#body', 'bold me')
await pause(200)
await page.evaluate(() => {
  const root = document.querySelector('#body')
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const node = walker.nextNode()
  const range = document.createRange()
  range.setStart(node, 0)
  range.setEnd(node, node.data.length)
  const sel = window.getSelection()
  sel.removeAllRanges()
  sel.addRange(range)
})
await pause(200)
await rightClick()
await menuClick('বোল্ড')
await pause(400)
const afterBold = await editorHtml()
check(
  'bold applied from menu',
  /(<(b|strong)[^>]*>bold me<\/(b|strong)>|<span[^>]*font-weight:\s*bold[^>]*>bold me<\/span>)/i.test(
    afterBold,
  ),
  afterBold,
)

/* ---------- 7. Copy ---------- */
await clearEditor()
await page.type('#body', 'copy me')
await pause(200)
await page.evaluate(() => {
  const root = document.querySelector('#body')
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const node = walker.nextNode()
  const range = document.createRange()
  range.setStart(node, 0)
  range.setEnd(node, node.data.length)
  const sel = window.getSelection()
  sel.removeAllRanges()
  sel.addRange(range)
})
await pause(150)
await setClipboard('plain', 'COPY_WAS_SET_EXTERNALLY')
await rightClick()
await menuClick('কপি')
await pause(400)
const copied = await page.evaluate(() => navigator.clipboard.readText())
console.log('clipboard after copy:', copied)
check('copy writes selection to clipboard', copied.includes('copy me'), copied)

/* ---------- 8. Cut ---------- */
await rightClick()
await menuClick('কাট')
await pause(400)
const afterCut = await editorText()
check('cut removes selection from editor', !afterCut.includes('copy me'), afterCut)
const cutCopied = await page.evaluate(() => navigator.clipboard.readText())
check('cut wrote selection to clipboard', cutCopied.includes('copy me'), cutCopied)

console.log('\npage errors:', errors.length ? errors : 'none')
check('no page/console errors', errors.length === 0)
await context.close()
await browser.close()
console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
