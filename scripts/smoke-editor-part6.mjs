/**
 * Rich Text Editor smoke test — Part 6 (Integration, Performance & Future AI).
 *
 *   §60  database boundary — demo store sanitizes comment writes; render path safe
 *   §61  composer integration — editor fires onSubmitShortcut/exports (covered in part5)
 *   §62  Comments integration — lightweight editor (trimmed toolbar), one-level
 *        replies, admin reply seed, rich rendering through SafeHtml
 *   §63  CMS integration — announcements flow through the same rich composer (documented)
 *   §64  Notification integration — §64 "Reply Added" fires for parent comment author
 *   §65  performance — (build-time code splitting: index 729 kB → 304 kB, verified at build)
 *
 * Usage: dev server running, then `node scripts/smoke-editor-part6.mjs`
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

try {
  await page.setViewport({ width: 1440, height: 900 })

  /* login */
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', 'student@besttimelearn.com')
  await setReactInput('#password', 'Student@12345')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })

  /* wait for the feed list to actually paint, then expand the post-3 thread */
  await page.waitForFunction(() => document.querySelectorAll('article').length > 0, { timeout: 10000 })
  await pause(600)
  const expand = async () =>
    page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
      if (document.querySelector('section[aria-label="কমেন্টস"]')) {
        return { cardFound: true, sectionFound: true }
      }
      const cards = [...document.querySelectorAll('article')]
      const card = cards.find((a) => (a.textContent ?? '').includes('নতুন ফিচার')) ?? null
      if (!card) return { cardFound: false, sectionFound: false }
      const btn = [...card.querySelectorAll('button')].find((b) =>
        (b.textContent ?? '').trim().startsWith('Comment'))
      btn?.click()
      await sleep(500)
      return { cardFound: true, sectionFound: Boolean(document.querySelector('section[aria-label="কমেন্টস"]')) }
    })

  const expandInfo = await expand()
  check('§62 comment thread mounts on post-3 (seed thread location)',
    expandInfo.cardFound && expandInfo.sectionFound)

  const seededReplyVisible = await page.evaluate(() => {
    const section = document.querySelector('section[aria-label="কমেন্টস"]')
    const text = section?.textContent ?? ''
    return {
      hasQuestion: text.includes('কবে থেকে চালু হবে'),
      hasAdminReply: text.includes('নোটিফিকেশনে আপডেট পেয়ে যাবে'),
    }
  })
  check('§62 seeded one-level reply thread renders (question + admin reply)',
    seededReplyVisible.hasQuestion && seededReplyVisible.hasAdminReply)

  /* §62 — lightweight comment editor toolbar is trimmed */
  const toolLabels = await page.evaluate(() => {
    const section = document.querySelector('section[aria-label="কমেন্টস"]')
    const editor = section?.querySelector('[aria-label="কমেন্ট লিখুন"]')?.closest('div')?.parentElement
    const toolbar = editor?.querySelector('[role="toolbar"]')
    return [...(toolbar?.querySelectorAll('button') ?? [])].map((b) => b.getAttribute('aria-label') ?? '')
  })
  const allowedCore = ['Undo', 'Redo', 'Bold', 'Italic', 'Underline', 'Link insert', 'ইমোজি পিকার খুলুন']
  const forbidden = ['Bullet list', 'Numbered list', 'Quote', 'Code block', 'Text color: Blue', 'H1', 'পেস্ট মোড']
  check('§62 lightweight toolbar keeps only Undo/Redo/Bold/Italic/Underline/Link/Emoji',
    toolLabels.length >= 6 &&
    allowedCore.every((t) => toolLabels.includes(t)) &&
    forbidden.every((t) => !toolLabels.includes(t)))

  /* §62 — rich comment round-trip: Bold via toolbar → submit → SafeHtml render */
  const richResult = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const section = document.querySelector('section[aria-label="কমেন্টস"]')
    const editor = section?.querySelector('[aria-label="কমেন্ট লিখুন"]')
    if (!editor) return { ok: false }
    editor.innerHTML = ''
    editor.focus()
    document.execCommand('insertText', false, 'part6 rich round trip check')
    // select all text inside the editor, then click Bold
    const range = document.createRange()
    range.selectNodeContents(editor)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    editor.dispatchEvent(new Event('input', { bubbles: true }))
    const toolbar = editor.closest('div.relative')?.querySelector('[role="toolbar"]')
    const bold = [...(toolbar?.querySelectorAll('button') ?? [])].find((b) => b.getAttribute('aria-label') === 'Bold')
    bold?.click()
    await sleep(120)
    return { ok: true, html: editor.innerHTML }
  })
  check('§62 composer bold round-trip produces markup', richResult.ok && /<b>|<strong>|font-weight/i.test(richResult.html ?? ''))
  await pause(150)

  // submit
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) =>
      b.getAttribute('aria-label') === 'কমেন্ট পাঠাও')
    button?.click()
  })
  await pause(400)
  const richRendered = await page.evaluate(() => {
    const section = document.querySelector('section[aria-label="কমেন্টস"]')
    const html = section?.innerHTML ?? ''
    return /<(b|strong)[^>]*>[^<]*part6 rich/i.test(html) ||
      (/font-weight:\s*bold/i.test(html) && /part6 rich/i.test(html))
  })
  check('§62 submitted comment renders as bold rich HTML (SafeHtml)', richRendered)

  /* §64 — reply to a top-level comment triggers "Reply Added" notification */
  const replyFlow = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const section = document.querySelector('section[aria-label="কমেন্টস"]')
    if (!section) return { ok: false }
    // open the inline reply editor on the first top-level comment authored by someone
    // else (self-replies intentionally fire no notification — see demo-store addComment)
    const replyButton = [...section.querySelectorAll('button')].find((b) => {
      if (!(b.textContent ?? '').includes('উত্তর দাও')) return false
      const row = b.closest('li')
      return row && (row.textContent ?? '').includes('anyUser')
    })
    replyButton?.click()
    await sleep(300)
    const replyEditor = section.querySelector('[aria-label="উত্তর লিখুন"]')
    if (!replyEditor) return { ok: false, reason: 'reply editor missing' }
    replyEditor.textContent = 'part6 reply smoke'
    replyEditor.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(150) // let React flush the onChange → button enablement
    const send = [...section.querySelectorAll('button')].find((b) =>
      b.getAttribute('aria-label') === 'উত্তর পাঠাও')
    send?.click()
    await sleep(400)
    const stored = JSON.parse(window.localStorage.getItem('btl.notifications') ?? '[]')
    const fired = stored.some((n) => (n.title ?? '').includes('উত্তর'))
    return { ok: true, fired, replyVisible: (section.textContent ?? '').includes('part6 reply smoke') }
  })
  check('§62 inline reply submits and renders nested', replyFlow.ok && replyFlow.replyVisible)
  check('§64 "Reply Added" notification fires for the parent comment author', replyFlow.ok && replyFlow.fired)

  /* §62 — XSS: hostile comment body is neutralized on write + render */
  const xssResult = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const marker = `xss-comment-${Date.now().toString(36)}`
    const section = document.querySelector('section[aria-label="কমেন্টস"]')
    const editor = section?.querySelector('[aria-label="কমেন্ট লিখুন"]')
    if (!editor) return { ok: false }
    editor.innerHTML =
      '<script>window.__xss = 1</scr' + 'ipt><p onclick="window.__xss = 2">' + marker + '</p>'
    editor.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(150) // let React flush the onChange → button enablement
    const send = [...document.querySelectorAll('button')].find((b) =>
      b.getAttribute('aria-label') === 'কমেন্ট পাঠাও')
    send?.click()
    await sleep(400)
    const section2 = document.querySelector('section[aria-label="কমেন্টস"]')
    const html = section2?.innerHTML ?? ''
    return {
      ok: true,
      markerKept: html.includes(marker),
      noScript: !html.toLowerCase().includes('window.__xss') && !html.toLowerCase().includes('<script'),
      noOnclick: !html.includes('onclick'),
    }
  })
  check('§62 hostile comment neutralized (script/onclick stripped; text kept)',
    xssResult.ok && xssResult.markerKept && xssResult.noScript && xssResult.noOnclick)

  /* §62/§53 — over-limit comment flips aria-invalid and blocks submit */
  const overResult = await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const section = document.querySelector('section[aria-label="কমেন্টস"]')
    const editor = section?.querySelector('[aria-label="কমেন্ট লিখুন"]')
    if (!editor) return { ok: false }
    editor.textContent = 'x'.repeat(5100)
    editor.dispatchEvent(new Event('input', { bubbles: true }))
    await sleep(150)
    const send = [...document.querySelectorAll('button')].find((b) =>
      b.getAttribute('aria-label') === 'কমেন্ট পাঠাও')
    return {
      ok: true,
      ariaInvalid: editor.getAttribute('aria-invalid') === 'true',
      submitDisabled: Boolean(send?.disabled),
    }
  })
  check('§62 over-limit comment sets aria-invalid + disables submit',
    overResult.ok && overResult.ariaInvalid && overResult.submitDisabled)
  await page.evaluate(() => {
    const editor = document.querySelector('[aria-label="কমেন্ট লিখুন"]')
    if (editor) {
      editor.textContent = ''
      editor.dispatchEvent(new Event('input', { bubbles: true }))
    }
  })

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
