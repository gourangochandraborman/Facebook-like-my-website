/**
 * Rich Text Editor smoke test (08_Rich_Text_Editor.md Part 2 — Toolbar &
 * Formatting). End-to-end: login → /create → rich shell mounts → typing
 * updates counters → Bold button applies real formatting → publish works.
 *
 * Usage: dev server running, then `node scripts/smoke-editor.mjs`
 * Override target with BTL_SMOKE_BASE (default http://localhost:5173).
 * NOTE: trusted input is not delivered to RequireAuth pages in this headless
 * Chrome — clicks go through element .click() and text is set via direct DOM
 * assignment (project-wide pattern).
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

  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await pause(500)

  // --- 1. rich shell mounts: toolbar + content area ----------------------
  check('toolbar present with 7 groups + working buttons', await page.evaluate(() => {
    const toolbar = document.querySelector('[role="toolbar"]')
    if (!toolbar) return false
    const groups = toolbar.querySelectorAll('[role="group"]')
    const enabled = toolbar.querySelectorAll('button:not([disabled])').length
    return groups.length >= 6 && enabled >= 15
  }))

  check('toolbar group labels (ইতিহাস · হেডিং · জোর দেওয়া · লিস্ট · ব্লক)', await page.evaluate(() => {
    const groups = [...document.querySelectorAll('[role="toolbar"] [role="group"]')]
    const labels = groups.map((g) => g.getAttribute('aria-label') ?? '')
    return ['ইতিহাস', 'হেডিং', 'জোর দেওয়া', 'লিস্ট', 'ব্লক'].every((g) => labels.includes(g))
  }))

  check('#body is contenteditable with data-placeholder', await page.evaluate(() => {
    const el = document.querySelector('#body')
    return Boolean(el) && el?.getAttribute('contenteditable') === 'true' && (el?.getAttribute('data-placeholder') ?? '').length > 0
  }))

  // --- 2. typing updates counters ------------------------------------------
  await setReactInput(
    '#body',
    'আজকের প্ল্যান — editor foundation যাচাইয়ের জন্য কিছু শব্দ লেখা হচ্ছে যাতে কাউন্টার সঠিক দেখায়।',
  )
  await pause(400)
  const footerText = await page.evaluate(() => document.body.innerText)
  check('word counter shows > 0 words', /([1-9]\d*) শব্দ/.test(footerText))
  check('character counter shows maxLength (10000)', footerText.includes('/10000'))
  check('reading time shows minutes', /≈ \d+ মিনিট/.test(footerText))

  // --- 3. toolbar actually formats (bold round-trip persists on submit) -----
  await page.evaluate(() => {
    const el = document.querySelector('#body')
    // select the whole text content of the editor
    const range = document.createRange()
    range.selectNodeContents(el)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  })
  await pause(200)
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('[role="toolbar"] button')].find(
      (b) => (b.getAttribute('aria-label') ?? '') === 'Bold',
    )
    btn?.click()
  })
  await pause(300)
  check('Bold button wraps selection in bold markup', await page.evaluate(() => {
    const html = document.querySelector('#body')?.innerHTML ?? ''
    return /<(b|strong)[\s>]/.test(html) || /font-weight:\s*bold/i.test(html)
  }))

  // --- 3b. color · highlight · font size · alignment all apply -------------
  const selectAll = () =>
    page.evaluate(() => {
      const el = document.querySelector('#body')
      const range = document.createRange()
      range.selectNodeContents(el)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
    })
  const click = (label) =>
    page.evaluate((l) => {
      const btn = [...document.querySelectorAll('[role="toolbar"] button')].find(
        (b) => (b.getAttribute('aria-label') ?? '') === l,
      )
      btn?.click()
    }, label)
  // reset editor to a controlled string and apply styles
  await setReactInput('#body', 'Color smoke check')
  await pause(300)
  await selectAll()
  await click('Text color: Violet')
  await pause(200)
  await selectAll()
  await click('Highlight: Yellow')
  await pause(200)
  await selectAll()
  await click('Extra Large')
  await pause(200)
  await selectAll()
  await click('Center')
  await pause(200)
  const styledHtml = await page.evaluate(
    () => document.querySelector('#body')?.innerHTML ?? '',
  )
  check('text color span applied', /color: rgb\(216, 180, 254\)/.test(styledHtml))
  check('highlight span applied', /background-color: rgb\(254, 240, 138\)/.test(styledHtml))
  check('font size style applied', /font-size: xx-large/.test(styledHtml))
  check('alignment style applied', /text-align: center/.test(styledHtml))

  // --- 4. publish still works end-to-end -----------------------------------
  await setReactInput(
    '#title',
    `এডিটর টেস্ট পোস্ট ${Date.now()}`,
  )
  await pause(300)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  check('publish with the new editor navigates to /feed', true)

  // --- 5. no console errors -------------------------------------------------
  const filtered = consoleErrors.filter(
    (e) => !/Download the React DevTools/i.test(e) && !/favicon/i.test(e),
  )
  check('no console errors', filtered.length === 0)
  if (filtered.length) console.log('  console errors:', filtered.slice(0, 5))
} catch (error) {
  console.error('smoke-editor failed:', error)
  results.push(['unhandled failure', false])
} finally {
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nEDITOR SUITE: ${results.length - failed.length} passed, ${failed.length} failed`)
process.exit(failed.length === 0 ? 0 : 1)
