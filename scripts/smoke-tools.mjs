// Smoke test: (a) editor toolbar sticky below the app header on scroll,
// (b) "সব টুল" all-tools popup from the selection floating toolbar,
// (c) post body character limit is 10000.
// Usage: node scripts/smoke-tools.mjs   (preview server must run on :4173)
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
await pause(600)

const editorHtml = () => page.evaluate(() => document.querySelector('#body')?.innerHTML)

/* ---------- 1. Footer counter shows 10000 ---------- */
await page.click('#body')
await page.type('#body', 'limit check')
await pause(300)
const counter = await page.evaluate(() => {
  const nodes = Array.from(document.querySelectorAll('[aria-live="polite"]'))
  return nodes.map((n) => n.innerText).join(' || ')
})
console.log('footer:', counter.replace(/\n/g, ' | '))
check('counter shows /10000', /\/10000/.test(counter ?? ''), counter)

/* ---------- 2. Toolbar sticky below header while scrolled ---------- */
await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
await pause(400)
const scrollY = await page.evaluate(() => window.scrollY)
console.log('scrollY after scrollTo(max):', scrollY)
check('window scrolled', scrollY > 100, scrollY)
const sticky = await page.evaluate(() => {
  const toolbar = document.querySelector('[role="toolbar"][aria-label="টেক্সট ফরম্যাটিং"]')
  if (!toolbar) return null
  const r = toolbar.getBoundingClientRect()
  const cs = window.getComputedStyle(toolbar)
  return { top: r.top, bottom: r.bottom, sticky: cs.position }
})
console.log('sticky:', sticky)
check('toolbar sticky position', !!sticky && sticky.sticky === 'sticky', sticky)
check('toolbar still visible at max scroll (never hidden)', !!sticky && sticky.bottom > 0 && sticky.top < 1000, sticky)

// Toolbar must be compact (~2 rows) now and the text area must be larger.
const toolbarMetrics = await page.evaluate(() => {
  const toolbar = document.querySelector('[role="toolbar"][aria-label="টেক্সট ফরম্যাটিং"]')
  const editor = document.querySelector('#body')
  const rows = toolbar ? Array.from(toolbar.querySelectorAll('div')).filter((d) => d.className.includes('overflow-x-auto')).length : -1
  return {
    toolbarHeight: toolbar?.getBoundingClientRect().height,
    editorMinHeight: editor?.getBoundingClientRect().height,
    rows,
  }
})
console.log('metrics:', toolbarMetrics)
check('toolbar is two compact rows (≤ 80px)', !!toolbarMetrics.toolbarHeight && toolbarMetrics.toolbarHeight <= 80, toolbarMetrics)
check('larger text area (≥ 220px)', !!toolbarMetrics.editorMinHeight && toolbarMetrics.editorMinHeight >= 220, toolbarMetrics)
check('toolbar renders exactly two rows', toolbarMetrics.rows === 2, toolbarMetrics)

/* ---------- 3. Select text → floating toolbar appears with "সব টুল" ---------- */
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
await pause(300)
const floatBar = await page.evaluate(() => {
  const el = document.querySelector('[data-floating-toolbar]')
  return !!el
})
check('§48 floating toolbar appears on selection', floatBar)

// Scroll so the editor area moves up — floating toolbar should still be near the selection
await page.evaluate(() => window.scrollTo(0, 0))
await pause(200)

/* ---------- 4. Click "সব টুল" → popup with the full toolset ---------- */
const clicked = await page.evaluate(() => {
  const btn = document.querySelector('[data-floating-toolbar] button[aria-label="সব টুল"]')
  if (btn) btn.click()
  return !!btn
})
await pause(300)
check('সব টুল button clicked', clicked)

const toolsInfo = await page.evaluate(() => {
  const dlg = document.querySelector('div[role="dialog"][aria-label="সব টুল"]')
  if (!dlg) return null
  const labeled = (name) => !!dlg.querySelector(`button[aria-label="${name}"]`)
  return {
    labeled: {
      h1: labeled('H1'),
      h2: labeled('H2'),
      bold: labeled('Bold'),
      underline: labeled('Underline'),
      quote: labeled('Quote'),
      list: labeled('Bullet list'),
      link: labeled('Link insert'),
      image: labeled('Image insert'),
      // color popups route through the shared renderer
      moreColors: dlg.querySelectorAll('button[aria-label*="আরও রঙ"]').length >= 2,
    },
    totalButtons: dlg.querySelectorAll('button').length,
  }
})
console.log('tools popup:', toolsInfo)
check('সব টুল popup visible', !!toolsInfo, toolsInfo)
check('popup contains headings/lists/quote/link/image/colors', !!toolsInfo && Object.values(toolsInfo.labeled).every(Boolean), toolsInfo?.labeled)
check('popup has the full toolset (≥ 50 buttons)', !!toolsInfo && toolsInfo.totalButtons >= 50, toolsInfo?.totalButtons)

/* ---------- 5. Use a tool from the popup (H1) ---------- */
await page.evaluate(() => {
  const dlg = document.querySelector('div[role="dialog"][aria-label="সব টুল"]')
  const btn = dlg?.querySelector('button[aria-label="H1"]')
  btn?.click()
})
await pause(300)
const html = await editorHtml()
console.log('editor:', html)
check('H1 from popup converts selection', /<h1[^>]*>limit check<\/h1>/.test(html ?? ''), html)

/* ---------- 6. Escape closes the popup ---------- */
await page.keyboard.press('Escape')
await pause(200)
const stillOpen = await page.evaluate(() => !!document.querySelector('div[role="dialog"][aria-label="সব টুল"]'))
check('Escape closes সব টুল popup', !stillOpen)

// Capture the toolbar + editor area for visual verification.
await page.evaluate(() => window.scrollTo(0, 0))
await pause(400)
await page.screenshot({ path: 'C:\\Users\\USER\\AppData\\Local\\Temp\\opencode\\create-post-toolbar.png' })
console.log('screenshot saved: create-post-toolbar.png')

console.log('\npage errors:', errors.length ? errors : 'none')
check('no page/console errors', errors.length === 0)
await context.close()
await browser.close()
console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
