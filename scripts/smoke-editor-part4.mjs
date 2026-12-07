/**
 * Rich Text Editor smoke test — Part 4 (HTML Output & Security).
 *
 *   §37/§38/§39  sanitizer: active content · comments · empties · globals ·
 *                tracking pixels · structure gate
 *   §40          paste modes (Keep / Remove Formatting / Plain Text) ·
 *                Ctrl+Shift+V plain paste
 *   §41          sanitized rich/plain copy flavors
 *   §43          SafeHtml choke point (PostCard renders through it)
 *   §44          HTML export (fragment / standalone document / printable)
 *
 * Usage: dev server running, then `node scripts/smoke-editor-part4.mjs`
 * Override target with BTL_SMOKE_BASE (default http://localhost:5173).
 *
 * Module-level checks import the Vite dev modules straight from the page
 * context (`/src/...` URLs) — they exercise the REAL sanitizer/exporter,
 * not a copy. The suite therefore requires the Vite dev server.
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
      const proto =
        el.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    sel,
    value,
  )

try {
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', 'student@besttimelearn.com')
  await setReactInput('#password', 'Student@12345')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })

  /* ---------------- module-level checks (real sanitizer/exporter) ----- */
  const mod = await page.evaluate(async () => {
    const sanitize = await import('/src/lib/sanitize.ts')
    const exporter = await import('/src/lib/html-export.ts')
    const s = sanitize.sanitizeRichHtml
    return {
      scriptDropped: !s('<script>alert(1)</scr' + 'ipt><p>ok</p>').toLowerCase().includes('<script') && s('<script>x</scr' + 'ipt><p>ok</p>').includes('ok'),
      onclickStripped: !s('<p onclick="alert(1)">ok</p>').includes('onclick') && s('<p onclick="alert(1)">ok</p>').includes('ok'),
      jsHrefDropped: !s('<a href="javascript:alert(1)">x</a>').includes('javascript:'),
      commentsGone: !s('<p>a<!-- hidden-secret -->b</p>').includes('hidden-secret'),
      emptyTagsPruned: s('<div><span></span><p></p><p>keep</p></div>').replace(/\s/g, '') === '<div><p>keep</p></div>',
      nestedEmptiesCollapse: s('<div><div><span>   </span></div></div>') === '',
      globalAttrs: (() => {
        const out = s('<p class="note btl-card" lang="bn" dir="RTL" title="a & b" id="ok-1">x</p>')
        return out.includes('class="btl-card"') && !out.includes('note') &&
          out.includes('lang="bn"') && out.includes('dir="rtl"') &&
          out.includes('title="a &amp; b"') && out.includes('id="ok-1"')
      })(),
      badIdStripped: !s('<p id="not ok id!">x</p>').includes('id='),
      trackingPixelDropped: !s('<p>a</p><img src="https://x.example/t.gif" width="1" height="1">').includes('<img'),
      safeImgKept: (() => {
        const out = s('<img src="https://x.example/a.png" alt="alt text" width="300" height="200">')
        return out.includes('src="https://x.example/a.png"') && out.includes('alt="alt text"') &&
          out.includes('width="300"') && out.includes('height="200"') && out.includes('loading="lazy"')
      })(),
      oversizedDimsDropped: !s('<img src="https://x.example/a.png" width="9999">').includes('9999'),
      stripFormatting: (() => {
        const out = sanitize.stripFormattingHtml('<p style="color:red"><strong>bold</strong> <code>c</code> <em>e</em></p>')
        return !out.includes('<strong') && !out.includes('<code') && !out.includes('style=') && out.includes('bold') && out.includes('<p>')
      })(),
      exportDoc: (() => {
        const out = exporter.exportHtmlDocument({ title: '<img src=x onerror=alert(1)>', lang: 'bn', html: '<p onclick="x()">body-content</p><script>bad()</scr' + 'ipt>' })
        return out.startsWith('<!doctype html>') &&
          out.includes('<meta charset="utf-8"') &&
          out.includes('&lt;img src=x onerror=alert(1)&gt;') &&
          !out.includes('<img src=x onerror') &&
          !out.includes('<script>bad()</scr' + 'ipt>') &&
          !out.includes('onclick') &&
          out.includes('body-content')
      })(),
      exportFragment: !exporter.exportHtmlFragment('<script>bad()</scr' + 'ipt><p>frag</p>').includes('<script') && exporter.exportHtmlFragment('<p>frag</p>').includes('frag'),
      printable: exporter.exportPrintableHtml({ title: 't', html: '<p>print-me</p>' }).includes('@page'),
    }
  })
  check('§39 sanitizer drops <script> with content', mod.scriptDropped)
  check('§38/39 inline event attribute stripped (onclick)', mod.onclickStripped)
  check('§38 javascript: href dropped', mod.jsHrefDropped)
  check('§39 HTML comments removed', mod.commentsGone)
  check('§39 empty tags pruned', mod.emptyTagsPruned)
  check('§39 nested empties collapse to nothing', mod.nestedEmptiesCollapse)
  check('§38 safe class(btl-*)/lang/dir/title/id kept', mod.globalAttrs)
  check('§38 unsafe id stripped', mod.badIdStripped)
  check('§40 cleanup drops 1×1 tracking pixels', mod.trackingPixelDropped)
  check('§38 safe <img> src/alt/width/height/loading preserved', mod.safeImgKept)
  check('§38 oversized width rejected', mod.oversizedDimsDropped)
  check('§40 "Remove Formatting" keeps blocks, strips inline markup', mod.stripFormatting)
  check('§44 exportHtmlDocument escapes title · sanitizes body · UTF-8 · no scripts', mod.exportDoc)
  check('§44 exportHtmlFragment sanitizes', mod.exportFragment)
  check('§44 exportPrintableHtml carries @page rules', mod.printable)

  /* ---------------- composer end-to-end -------------------------------- */
  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await pause(500)

  await page.evaluate(() => {
    const el = document.querySelector('#body')
    el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true })) // warm-up no-op
  })

  // §40 — Keep Formatting (default): hostile clipboard HTML is sanitized on paste
  const pasteKeep = async () =>
    page.evaluate(() => {
      const el = document.querySelector('#body')
      if (!el) return { ok: false }
      el.innerHTML = ''
      const dt = new DataTransfer()
      dt.setData('text/html', '<script>alert(1)</scr' + 'ipt><p onclick="evil()">keep-hello</p><span></span>')
      dt.setData('text/plain', 'keep-hello')
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return { html: el.innerHTML }
    })
  await pasteKeep()
  await pause(200)
  const keepResult = await page.evaluate(() => document.querySelector('#body')?.innerHTML ?? '')
  check('§40 Keep Formatting: hostile HTML sanitized at paste time',
    !keepResult.toLowerCase().includes('<script') && !keepResult.includes('onclick') && keepResult.includes('keep-hello') && !keepResult.includes('<span></span>'))

  // §41 — rich copy puts a sanitized text/html flavor on the clipboard
  const copied = await page.evaluate(() => {
    const el = document.querySelector('#body')
    const range = document.createRange()
    range.selectNodeContents(el)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    const dt = new DataTransfer()
    el.dispatchEvent(new ClipboardEvent('copy', { clipboardData: dt, bubbles: true, cancelable: true }))
    return { html: dt.getData('text/html'), text: dt.getData('text/plain') }
  })
  check('§41 copy yields sanitized text/html + plain text',
    !copied.html.toLowerCase().includes('<script') && !copied.html.includes('onclick') &&
    copied.html.includes('keep-hello') && copied.text.includes('keep-hello'))

  // §40 — paste-mode button cycles keep → strip → plain → keep
  const modeCycle = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const button = [...document.querySelectorAll('[role="toolbar"] button')].find(
      (b) => (b.getAttribute('aria-label') ?? '').startsWith('পেস্ট মোড'),
    )
    if (!button) return { found: false }
    const labels = []
    for (let i = 0; i < 4; i += 1) {
      labels.push(button.getAttribute('aria-label') ?? '')
      button.click()
      await sleep(80)
    }
    return { found: true, labels }
  })
  check('§40 paste-mode button found & cycles keep → strip → plain → keep',
    modeCycle.found &&
    modeCycle.labels[0].includes('ফরম্যাটিং সহ') &&
    modeCycle.labels[1].includes('ফরম্যাটিং ছাড়া') &&
    modeCycle.labels[2].includes('প্লেইন টেক্সট') &&
    modeCycle.labels[3].includes('ফরম্যাটিং সহ'))

  // §40 — Ctrl+Shift+V forces plain-text paste regardless of mode
  const plainResult = await page.evaluate(() => {
    const el = document.querySelector('#body')
    el.innerHTML = ''
    el.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'V', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true,
    }))
    const dt = new DataTransfer()
    dt.setData('text/html', '<b>rich-bold</b>')
    dt.setData('text/plain', 'plain-only-text')
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
    el.dispatchEvent(new Event('input', { bubbles: true }))
    return el.innerHTML
  })
  check('§40 Ctrl+Shift+V inserts plain text (no markup)',
    !plainResult.toLowerCase().includes('<b>') && plainResult.includes('plain-only-text'))

  // §40 — "Remove Formatting" mode: blocks kept, inline markup gone
  const stripResult = await page.evaluate(() => {
    const button = [...document.querySelectorAll('[role="toolbar"] button')].find(
      (b) => (b.getAttribute('aria-label') ?? '').startsWith('পেস্ট মোড'),
    )
    button?.click() // keep → strip (we ended at keep after the cycle)
    const el = document.querySelector('#body')
    el.innerHTML = ''
    const dt = new DataTransfer()
    dt.setData('text/html', '<p style="color:red"><strong>strip-bold</strong></p>')
    dt.setData('text/plain', 'strip-bold')
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
    el.dispatchEvent(new Event('input', { bubbles: true }))
    const html = el.innerHTML
    button?.click() // strip → plain (restore a tidy state)
    button?.click() // plain → keep (default)
    return html
  })
  check('§40 Remove Formatting: block kept, inline formatting stripped',
    !stripResult.toLowerCase().includes('<strong') && !stripResult.includes('style=') && stripResult.includes('strip-bold'))

  // §44 — footer export popover: opens, three export types, closes on action
  const exportFlow = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const footerButton = [...document.querySelectorAll('button')].find(
      (b) => b.getAttribute('aria-label') === 'HTML এক্সপোর্ট',
    )
    if (!footerButton) return { found: false }
    footerButton.click()
    await sleep(150)
    const dialog = document.querySelector('[role="dialog"][aria-label="HTML এক্সপোর্ট"]')
    const items = dialog ? [...dialog.querySelectorAll('button')].map((b) => (b.textContent ?? '').trim()) : []
    // Click the fragment export (no print/download side effects asserted here)
    const fragment = dialog ? [...dialog.querySelectorAll('button')].find((b) => (b.textContent ?? '').includes('ফ্র্যাগমেন্ট')) : null
    fragment?.click()
    await sleep(150)
    const dialogAfter = Boolean(document.querySelector('[role="dialog"][aria-label="HTML এক্সপোর্ট"]'))
    return { found: true, items, dialogAfter }
  })
  check('§44 footer export popover opens with 3 export types',
    exportFlow.found && exportFlow.items.length === 3 &&
    exportFlow.items.some((t) => t.includes('ডকুমেন্ট')) &&
    exportFlow.items.some((t) => t.includes('ফ্র্যাগমেন্ট')) &&
    exportFlow.items.some((t) => t.includes('প্রিন্ট')))
  check('§44 fragment export closes the popover', exportFlow.found && exportFlow.dialogAfter === false)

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
