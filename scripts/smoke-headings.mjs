// Smoke test: H1–H6 / Paragraph apply to the SELECTION only, not the whole line.
// Usage: node scripts/smoke-headings.mjs   (dev server must run on :5173)
import puppeteer from 'puppeteer-core'

const BASE = process.env.BASE_URL || 'http://localhost:5173'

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

async function freshEditor(tag) {
  // Isolated incognito-like context so each scenario starts logged-out.
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  page.on('console', (m) => m.type() === 'error' && errors.push(`[${tag}] ${m.text()}`))
  page.on('pageerror', (e) => errors.push(`[${tag}] ${e.message}`))
  await page.setViewport({ width: 1440, height: 1000 })
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await page.type('#email', 'admin@besttimelearn.com')
  await page.type('#password', 'Admin@12345')
  await page.click('button[type="submit"]')
  await pause(1500)
  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await page.waitForSelector('#body', { timeout: 10000 })
  await pause(600)
  return { page, context }
}

const editorHtml = (page) => page.evaluate(() => document.querySelector('#body')?.innerHTML)

const type = async (page, text) => {
  await page.click('#body')
  await pause(150)
  await page.type('#body', text)
  await pause(200)
}

const pressEnter = async (page) => {
  await page.keyboard.press('Enter')
  await pause(200)
}

const selectText = (page, needle, occurrence = 1) =>
  page.evaluate(
    (needle, occurrence) => {
      const root = document.querySelector('#body')
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      let node
      const hits = []
      while ((node = walker.nextNode())) {
        let idx = 0
        while ((idx = node.data.indexOf(needle, idx)) !== -1) {
          hits.push({ node, idx })
          idx += needle.length
        }
      }
      const hit = hits[occurrence - 1]
      if (!hit) return { ok: false, hits: hits.length }
      const range = document.createRange()
      range.setStart(hit.node, hit.idx)
      range.setEnd(hit.node, hit.idx + needle.length)
      const sel = window.getSelection()
      sel.removeAllRanges()
      sel.addRange(range)
      return { ok: true }
    },
    needle,
    occurrence,
  )

// Select from the Nth occurrence of `fromNeedle` to the end of the Mth occurrence of `toNeedle`.
const selectRange = (page, fromNeedle, toNeedle, fromOccurrence = 1, toOccurrence = 1) =>
  page.evaluate(
    (fromNeedle, toNeedle, fromOcc, toOcc) => {
      const root = document.querySelector('#body')
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      let node
      const hits = []
      let order = 0
      while ((node = walker.nextNode())) {
        order += 1
        for (const [needle, isEnd] of [
          [fromNeedle, false],
          [toNeedle, true],
        ]) {
          let idx = 0
          while ((idx = node.data.indexOf(needle, idx)) !== -1) {
            hits.push({ node, idx, len: needle.length, end: isEnd, order })
            idx += needle.length
          }
        }
      }
      const starts = hits.filter((h) => !h.end)
      const ends = hits.filter((h) => h.end)
      const start = starts[fromOcc - 1]
      const end = ends[toOcc - 1]
      if (!start || !end) return { ok: false }
      const range = document.createRange()
      range.setStart(start.node, start.idx)
      range.setEnd(end.node, end.idx + end.len)
      const sel = window.getSelection()
      sel.removeAllRanges()
      sel.addRange(range)
      return { ok: true }
    },
    fromNeedle,
    toNeedle,
    fromOccurrence,
    toOccurrence,
  )

const clickToolbar = (page, label) =>
  page.evaluate((label) => {
    const btn = document.querySelector(`button[aria-label="${label}"]`)
    if (!btn) return { found: false }
    const before = { rangeCount: window.getSelection()?.rangeCount, text: String(window.getSelection()) }
    btn.click()
    const after = { rangeCount: window.getSelection()?.rangeCount, text: String(window.getSelection()) }
    return { found: true, before, after }
  }, label)

/* ---------- Test 1 — partial words in one line become H1 only ---------- */
{
  const { page, context } = await freshEditor('smoke')
  await type(page, 'alpha beta gamma delta')
  const sel = await selectText(page, 'beta gamma')
  check('t1 selection set', sel.ok)
  await clickToolbar(page, 'H1')
  await pause(300)
  const html = await editorHtml(page)
  console.log('t1 html:', html)
  check('t1 only selected words inside h1', /<h1[^>]*>beta gamma<\/h1>/.test(html ?? ''), html)
  check('t1 surrounding words outside h1', !/<h1[^>]*>[^<]*alpha/.test(html ?? '') && !/delta[^<]*<\/h1>/.test(html ?? ''), html)
  await context.close()
}

/* ---------- Test 2 — whole line selection becomes H2 ---------- */
{
  const { page, context } = await freshEditor('smoke')
  await type(page, 'whole line here')
  const sel = await selectText(page, 'whole line here')
  check('t2 selection set', sel.ok)
  await clickToolbar(page, 'H2')
  await pause(300)
  const html = await editorHtml(page)
  console.log('t2 html:', html)
  check('t2 whole line is h2', /<h2[^>]*>whole line here<\/h2>/.test(html ?? ''), html)
  await context.close()
}

/* ---------- Test 3 — collapsed caret turns whole block into H3 ---------- */
{
  const { page, context } = await freshEditor('smoke')
  await type(page, 'single caret line')
  await page.evaluate(() => {
    const root = document.querySelector('#body')
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    const node = walker.nextNode()
    const range = document.createRange()
    range.setStart(node, node.data.length)
    range.collapse(true)
    const sel = window.getSelection()
    sel.removeAllRanges()
    sel.addRange(range)
  })
  await clickToolbar(page, 'H3')
  await pause(300)
  const html = await editorHtml(page)
  console.log('t3 html:', html)
  check('t3 caret blocks format as h3', /<h3[^>]*>single caret line<\/h3>/.test(html ?? ''), html)
  await context.close()
}

/* ---------- Test 4 — cross-block selection only converts selected parts ---------- */
{
  const { page, context } = await freshEditor('smoke')
  await type(page, 'first line before middle after')
  await pressEnter(page)
  await type(page, 'second line before middle after')
  const sel = await selectRange(page, 'middle', 'middle', 1, 2)
  check('t4 cross-block selection set', sel.ok)
  await clickToolbar(page, 'H2')
  await pause(300)
  const html = await editorHtml(page)
  console.log('t4 html:', html)
  // Selection: line1 'middle after' + line2 up to and incl. 'middle'.
  // Line1: 'first line before ' stays <p>; 'middle after' becomes h2.
  // Line2: 'second line before middle' becomes h2; ' after' stays normal.
  check('t4 line1 prefix stays p, selection is h2', /<p[^>]*>first line before <\/p><h2[^>]*>middle after<\/h2>/.test(html ?? ''), html)
  check('t4 line2 middle part is h2', /<h2[^>]*>second line before middle<\/h2>/.test(html ?? ''), html)
  check('t4 trailing part of line2 is not in h2', !/<h2[^>]*>second line before middle after<\/h2>/.test(html ?? '') && !/<h2[^>]*>\s*after/.test(html ?? ''), html)
  await context.close()
}

/* ---------- Test 5 — Paragraph button reverts a heading selection ---------- */
{
  const { page, context } = await freshEditor('smoke')
  await type(page, 'keep this normal')
  const sel1 = await selectText(page, 'keep this')
  check('t5 sel1', sel1.ok)
  await clickToolbar(page, 'H1')
  await pause(300)
  const sel2 = await selectText(page, 'keep this')
  check('t5 sel2', sel2.ok)
  await clickToolbar(page, 'Paragraph')
  await pause(300)
  const html = await editorHtml(page)
  console.log('t5 html:', html)
  check('t5 retagged to p (no h1)', !/<h1/.test(html ?? ''), html)
  await context.close()
}

console.log('\npage errors:', errors.length ? errors : 'none')
check('no page/console errors', errors.length === 0)
await browser.close()
console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
process.exit(failures === 0 ? 0 : 1)
