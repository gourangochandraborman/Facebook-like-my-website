/**
 * Rich Text Editor smoke test — Part 5 (User Experience).
 *
 *   §46  keyboard shortcuts (Ctrl/Cmd+B/I/U · Shift+S · Shift+7/8 · Alt+1–3 ·
 *        Shift+C · `/` · Ctrl/Cmd+K · Ctrl/Cmd+Enter → publish · Esc)
 *        + `aria-keyshortcuts` on toolbar controls
 *   §47  context menu (right-click, keyboard navigation, items work)
 *   §48  floating toolbar on selection (auto-position, fade, hide on collapse)
 *   §50  placeholder — data-empty driven (hide on typing)
 *   §53  character counter + "বাকি" remaining
 *   §54  word/paragraph counters
 *   §56  aria-invalid on over-limit
 *
 * Usage: dev server running, then `node scripts/smoke-editor-part5.mjs`
 * Override target with BTL_SMOKE_BASE (default http://localhost:5173).
 */
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
const consoleErrors = []
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text())
})
page.on('pageerror', (err) => consoleErrors.push(String(err)))

const results = []
const check = (name, ok) => {
  results.push([name, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${name}`)
}
const setReactInput = (sel, value) =>
  page.evaluate(
    (s, v) => {
      const el = document.querySelector(s)
      if (!el) return false
      if (el.isContentEditable) {
        el.textContent = v
        el.dispatchEvent(new Event('input', { bubbles: true }))
        return true
      }
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    sel,
    value,
  )
// Focus the editor, select all its text, dispatch a keydown combo.
const editorKey = (key, opts = {}) =>
  page.evaluate(
    (k, o) => {
      const el = document.querySelector('#body')
      if (!el) return false
      el.focus()
      const range = document.createRange()
      range.selectNodeContents(el)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: k,
          code: o.code ?? (k.length === 1 ? `Digit${k}` : k),
          ctrlKey: o.ctrlKey ?? true,
          shiftKey: o.shiftKey ?? false,
          altKey: o.altKey ?? false,
          metaKey: o.metaKey ?? false,
          bubbles: true,
          cancelable: true,
        }),
      )
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    key,
    opts,
  )
const bodyHtml = () => page.evaluate(() => document.querySelector('#body')?.innerHTML ?? '')
const resetBody = (html) =>
  page.evaluate((h) => {
    const el = document.querySelector('#body')
    el.innerHTML = h
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, html)

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', 'student@besttimelearn.com')
  await setReactInput('#password', 'Student@12345')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })

  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await pause(500)

  /* §50 — fresh editor: data-empty=true (placeholder visible, auto-hides) */
  check('§50 empty editor sets data-empty="true"', await page.evaluate(() => {
    const el = document.querySelector('#body')
    return el?.getAttribute('data-empty') === 'true' && el?.getAttribute('data-placeholder')?.trim().length > 0
  }))

  /* §56 — aria-keyshortcuts on toolbar buttons */
  check('§56 toolbar exposes aria-keyshortcuts (B/I/U/etc.)', await page.evaluate(() => {
    const toolbar = document.querySelector('[role="toolbar"]')
    const labeled = [...(toolbar?.querySelectorAll('button[aria-keyshortcuts]') ?? [])]
    const values = labeled.map((b) => b.getAttribute('aria-keyshortcuts'))
    return values.includes('Control+B') && values.includes('Control+I') && values.includes('Control+U') && values.includes('Control+Shift+8')
  }))

  /* seed two paragraphs of plain text */
  await resetBody(
    '<p>প্রথম লাইন প্রথম প্যারাগ্রাফে লেখা আছে যাতে নির্বাচন করা যায় এবং কমান্ডগুলো প্রয়োগ করা যায়।</p>' +
    '<p>দ্বিতীয় প্যারাগ্রাফ এখানে — দ্বিতীয় লাইন যাচাইয়ের জন্য রাখা হলো।</p>',
  )
  await pause(150)
  check('§50 typing flips data-empty to "false"', await page.evaluate(() =>
    document.querySelector('#body')?.getAttribute('data-empty') === 'false'))

  /* §54 — paragraph counter */
  check('§54 paragraph counter shows ≥ 2 প্যারাগ্রাফ', await page.evaluate(() =>
    /[2-9]\d* প্যারাগ্রাফ/.test(document.body.innerText)))

  /* §53 — character counter shows "বাকি" remaining */
  check('§53 remaining-characters figure shows', await page.evaluate(() =>
    /বাকি \d+/.test(document.body.innerText)))

  /* §46 — Ctrl+B bolds the selection */
  await editorKey('b')
  await pause(150)
  check('§46 Ctrl+B applies bold', await page.evaluate(() => {
    const html = (document.querySelector('#body')?.innerHTML ?? '').toLowerCase()
    return html.includes('<b>') || html.includes('<strong>') || html.includes('font-weight')
  }))

  /* §46 — Ctrl+Shift+8 wraps the selection in a bullet list */
  await editorKey('8', { code: 'Digit8', shiftKey: true })
  await pause(150)
  check('§46 Ctrl+Shift+8 applies bullet list', (await bodyHtml()).includes('<ul>'))

  /* §46 — Ctrl+Alt+2 formats as H2 */
  await resetBody('<p>headingify this content for heading check</p>')
  await editorKey('2', { code: 'Digit2', altKey: true })
  await pause(150)
  check('§46 Ctrl+Alt+2 applies H2', (await bodyHtml()).toLowerCase().includes('<h2>'))

  /* §46 — Ctrl+Shift+C inserts a code block */
  await resetBody('<p>blockify for code block check here</p>')
  await editorKey('c', { shiftKey: true })
  await pause(150)
  check('§46 Ctrl+Shift+C applies code block', (await bodyHtml()).toLowerCase().includes('<pre>'))

  /* §46 — Ctrl+/ wraps the selection in inline code */
  await resetBody('<p>inline code sample text here</p>')
  await editorKey('/')
  await pause(150)
  check('§46 Ctrl+/ applies inline code', (await bodyHtml()).toLowerCase().includes('<code>'))

  /* §46 — Ctrl+Shift+S applies strikethrough */
  await resetBody('<p>strikethrough me please</p>')
  await editorKey('s', { shiftKey: true })
  await pause(150)
  check('§46 Ctrl+Shift+S applies strikethrough', await page.evaluate(() => {
    const html = (document.querySelector('#body')?.innerHTML ?? '').toLowerCase()
    return html.includes('<s>') || html.includes('<strike>') || html.includes('<del>') || html.includes('line-through')
  }))

  /* §46 — Ctrl+K opens the link popover; Esc closes it */
  await editorKey('k')
  await pause(150)
  const linkOpened = await page.evaluate(() =>
    Boolean(document.querySelector('[role="dialog"][aria-label="লিংক এডিট"]')))
  check('§46 Ctrl+K opens the link popover', linkOpened)
  await page.evaluate(() => {
    const el = document.querySelector('#body')
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  })
  await pause(150)
  check('§46 Esc closes the link popover', await page.evaluate(() =>
    !document.querySelector('[role="dialog"][aria-label="লিংক এডিট"]')))

  /* §47 — right-click opens the context menu; Escape closes it */
  const menuOpened = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const el = document.querySelector('#body')
    const rect = el.getBoundingClientRect()
    el.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true, cancelable: true, clientX: rect.left + 40, clientY: rect.top + 24, button: 2,
    }))
    await sleep(150)
    return Boolean(document.querySelector('[role="menu"]'))
  })
  check('§47 right-click opens the context menu', menuOpened)
  const menuItems = await page.evaluate(() =>
    [...document.querySelectorAll('[role="menuitem"]')].map((b) => (b.textContent ?? '').trim()))
  check('§47 menu carries Undo/Copy/Paste/Select All/Bold/Link items',
    ['আনডু', 'কপি', 'পেস্ট', 'সব সিলেক্ট', 'বোল্ড', 'লিংক', 'ইমেজ'].every((t) =>
      menuItems.some((item) => item.includes(t))))
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })))
  await pause(120)
  check('§47 Escape closes the context menu', await page.evaluate(() => !document.querySelector('[role="menu"]')))

  /* §47 — context menu "সব সিলেক্ট" selects the whole body */
  await page.evaluate(() => {
    const el = document.querySelector('#body')
    const rect = el.getBoundingClientRect()
    el.dispatchEvent(new MouseEvent('contextmenu', {
      bubbles: true, cancelable: true, clientX: rect.left + 40, clientY: rect.top + 24, button: 2,
    }))
  })
  await pause(150)
  const selected = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const item = [...document.querySelectorAll('[role="menuitem"]')].find((b) =>
      (b.textContent ?? '').includes('সব সিলেক্ট'))
    item?.click()
    await sleep(80)
    return (window.getSelection()?.toString() ?? '').length
  })
  check('§47 menu item "Select All" selects the body text', selected > 0)

  /* §48 — selecting text reveals the floating toolbar; Italic applies */
  const floatVisible = await page.evaluate(() => {
    const el = document.querySelector('#body')
    const range = document.createRange()
    range.selectNodeContents(el)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    return new Promise((resolve) => {
      window.setTimeout(() => {
        const bar = document.querySelector('[data-floating-toolbar]')
        const box = bar?.getBoundingClientRect()
        resolve(Boolean(bar) && Boolean(box) && box.height > 0 && (box?.width ?? 0) > 0)
      }, 250)
    })
  })
  check('§48 floating toolbar appears above the selection', floatVisible)
  const italicApplied = await page.evaluate(() => {
    const button = [...document.querySelectorAll('[data-floating-toolbar] button')].find(
      (b) => (b.getAttribute('aria-label') ?? '') === 'Italic')
    button?.click()
    return new Promise((resolve) => window.setTimeout(() => {
      const html = (document.querySelector('#body')?.innerHTML ?? '').toLowerCase()
      resolve(html.includes('<i>') || html.includes('<em>') || /font-style:\s*italic/.test(html))
    }, 120))
  })
  check('§48 floating toolbar Italic applies emphasis', italicApplied)
  await page.evaluate(() => {
    // collapse the selection → floating toolbar must disappear
    const el = document.querySelector('#body')
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(true)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  })
  await pause(300)
  check('§48 collapsing the selection hides the floating toolbar', await page.evaluate(() =>
    !document.querySelector('[data-floating-toolbar]')))

  /* §53/§56 — maxLength 10000 in the composer: over-limit flips aria-invalid */
  await page.evaluate(() => {
    const el = document.querySelector('#body')
    el.textContent = 'x'.repeat(10050)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await pause(150)
  check('§56 over-limit body sets aria-invalid="true"', await page.evaluate(() =>
    document.querySelector('#body')?.getAttribute('aria-invalid') === 'true'))
  await resetBody('<p>স্যানিটাইজড পুনরায় যাচাইয়ের জন্য একটি ছোট বাক্য।</p>')

  /* §46 — Ctrl+Enter triggers the consumer publish pipeline (title required) */
  await page.evaluate(() => {
    const time = Date.now().toString(36)
    const set = (sel, v) => {
      const el = document.querySelector(sel)
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
    set('#title', `Part5 smoke publish ${time}`)
  })
  await resetBody('<p>অংশ পাঁচের স্মোক পরীক্ষার জন্য যথেষ্ট দীর্ঘ একটি পোস্ট বাক্য যা ভ্যালিডেশন পেরোবে।</p>')
  await page.evaluate(() => {
    const el = document.querySelector('#body')
    el.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter', code: 'Enter', ctrlKey: true, bubbles: true, cancelable: true,
    }))
  })
  await pause(1200)
  check('§46 Ctrl+Enter publishes (navigates to /feed)', await page.evaluate(() =>
    location.pathname === '/feed'))

  check('no console errors / page errors', consoleErrors.length === 0)
  if (consoleErrors.length > 0) {
    console.log('    console errors:', consoleErrors.slice(0, 5))
  }
} catch (error) {
  console.error('SMOKE ERROR:', error)
  results.push(['suite completed without throwing', false])
} finally {
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
process.exit(failed.length === 0 ? 0 : 1)
