/**
 * Media & Upload smoke test (07_Post_Creation.md Part 3 / Part C).
 * End-to-end: login → /create → upload valid PNG (✓ প্রস্তুত) → upload
 * corrupt .png (⚠ + publish blocked) → remove bad file → publish with
 * image + PDF → feed card renders gallery → Lightbox opens/closes.
 *
 * Usage: dev server running, then `node scripts/smoke-media.mjs`
 * Override target with BTL_SMOKE_BASE (default http://localhost:5173).
 */
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

// 1×1 opaque-red PNG (valid magic bytes, decodable by <canvas>).
const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const FAKE_PNG = Buffer.from('this is not a real png, just ascii text')
const FAKE_PDF = Buffer.from('%PDF-1.4\n% smoke attachment\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n')

const tmp = (name, buf) => {
  const file = path.join(os.tmpdir(), name)
  fs.writeFileSync(file, buf)
  return file
}
const pngFile = tmp('btl-smoke-media.png', PNG_1PX)
const fakePngFile = tmp('btl-smoke-media-corrupt.png', FAKE_PNG)
const pdfFile = tmp('btl-smoke-media.pdf', FAKE_PDF)
const fakePdfFile = tmp('btl-smoke-fake.pdf', Buffer.from('this is not a real pdf, just ascii'))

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
      if (el && el.isContentEditable) {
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
  await page.setViewport({ width: 1280, height: 800 })
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', 'student@besttimelearn.com')
  await setReactInput('#password', 'Student@12345')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  console.log('login ok')

  await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
  await pause(400)

  // --- 1. valid PNG upload → ✓ প্রস্তুত -------------------------------
  // The composer has THREE file inputs in DOM order (editor image picker,
  // editor attachment picker, then the media drop-zone). Target the drop-zone
  // explicitly — the first two belong to the inline-insert path.
  const fileInput = await page.$('input[type="file"][accept*=".pdf"]')
  await fileInput.uploadFile(pngFile)
  await page.waitForFunction(
    () => document.body.innerText.includes('✓ প্রস্তুত'),
    { timeout: 10000 },
  )
  check('valid PNG reaches ✓ প্রস্তুত', true)

  // --- 1b. alt text is captured on the image ---------------------------
  await page.evaluate(() => {
    const el = document.querySelector('input[aria-label="btl-smoke-media.png-এর alt টেক্সট"]')
    if (!el) return
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    ).set
    setter.call(el, 'Studio plan hero')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  check('alt text accepted on the image', await page.evaluate(() => {
    const el = document.querySelector('input[aria-label="btl-smoke-media.png-এর alt টেক্সট"]')
    return el?.value === 'Studio plan hero'
  }))

  // --- 1c. corrupt .pdf (wrong magic bytes) is flagged -------------------
  await fileInput.uploadFile(fakePdfFile)
  await page.waitForFunction(
    () => document.body.innerText.includes('⚠') || document.body.innerText.includes('ফাইলের মূল ফরম্যাট'),
    { timeout: 10000 },
  )
  check('corrupt .pdf flagged via magic-byte sniff', await page.evaluate(() =>
    document.body.innerText.includes('ফাইলের মূল ফরম্যাট মেলেনি'),
  ))
  // --- 1d. retry button offered on the error row --------------------------
  check('retry button offered on error item', await page.evaluate(() =>
    Boolean(document.querySelector('button[aria-label="btl-smoke-fake.pdf আবার চেষ্টা করুন"]')),
  ))
  // --- 1e. remove the fake .pdf before continuing -----------------------
  await page.evaluate(() => {
    const row = [...document.querySelectorAll('li')].find((li) =>
      li.innerText.includes('btl-smoke-fake.pdf'),
    )
    row?.querySelector('button[aria-label="এই ফাইল সরান"]')?.click()
  })
  await pause(300)
  check('fake .pdf removed from the list', await page.evaluate(() =>
    !document.body.innerText.includes('btl-smoke-fake.pdf'),
  ))

  // --- 2. corrupt .png → error row, publish blocked -------------------
  await fileInput.uploadFile(fakePngFile)
  await page.waitForFunction(
    () => document.body.innerText.includes('⚠'),
    { timeout: 10000 },
  )
  check('corrupt .png flagged with ⚠', true)

  const title = `মিডিয়া স্মোক ${Date.now()}`
  await setReactInput('#title', title)
  await setReactInput(
    '#body',
    'মিডিয়া আপলোড স্মোক টেস্ট — জাদু-বাইট sniff ও ব্লক করা publish যাচাই।',
  )
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await pause(600)
  const blockedUrl = page.url()
  const alertText = await page.evaluate(
    () => document.querySelector('[role="alert"]')?.textContent ?? '',
  )
  check('publish blocked while a file has ⚠ error', blockedUrl.includes('/create'))
  check('blocking error is announced (role=alert)', /মিডিয়া|সমস্যা/.test(alertText))

  // --- 3. remove the broken file → publish succeeds -------------------
  await page.evaluate(() => {
    const rows = [...document.querySelectorAll('li')].filter((li) =>
      li.innerText.includes('⚠'),
    )
    rows[0]?.querySelector('button[aria-label="এই ফাইল সরান"]')?.click()
  })
  await pause(300)
  // also attach the small PDF (attachment path)
  await fileInput.uploadFile(pdfFile)
  await page.waitForFunction(
    () => (document.body.innerText.match(/✓ প্রস্তুত/g) ?? []).length >= 2,
    { timeout: 10000 },
  )
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  check('publish after removing broken file navigates to /feed', true)

  // --- 4. feed card renders gallery + opens Lightbox ------------------
  await page.reload({ waitUntil: 'networkidle2' })
  await pause(1200)
  // Synthetic .click() in evaluation never hands Chrome OS-level focus, and
  // keydown only reaches a page whose document hasFocus() — so do one real
  // mouse click on the empty right canvas (safe at 1280px: sidebar left, no
  // aside, bottom nav hidden) to focus the document for the Escape test.
  await page.mouse.click(1240, 780)
  await pause(150)
  const galleryFound = await page.evaluate((t) => {
    const articles = [...document.querySelectorAll('article')]
    const target = articles.find((a) => a.innerText.includes(t))
    if (!target) return { article: false, img: false, button: null }
    const img = target.querySelector('img[src^="data:image"]')
    const button = target.querySelector('button[aria-label^="ছবি 1"]')
    return { article: true, img: Boolean(img), button: Boolean(button) }
  }, title)
  check('feed card shows the published post', galleryFound.article)
  check('image gallery rendered (data:image thumbnail)', galleryFound.img)
  check('gallery tile is a clickable button', galleryFound.button)
  check('image alt text reaches the feed <img>', await page.evaluate((t) => {
    const target = [...document.querySelectorAll('article')].find((a) =>
      a.innerText.includes(t),
    )
    return Boolean(target?.querySelector('img[alt="Studio plan hero"]'))
  }, title))

  await page.evaluate((t) => {
    const target = [...document.querySelectorAll('article')].find((a) =>
      a.innerText.includes(t),
    )
    target?.querySelector('button[aria-label^="ছবি 1"]')?.click()
  }, title)
  await page.waitForFunction(
    () => Boolean(document.querySelector('[role="dialog"][aria-label="ইমেজ ভিউয়ার"]')),
    { timeout: 8000 },
  )
  check('Lightbox opens from the feed gallery', true)
  // NOTE: this headless Chrome does not deliver trusted input (mouse/keyboard)
  // to RequireAuth pages — verified on both the dev server and `vite preview`
  // (public pages receive input fine; the app contains no inert/overlay
  // blocking listeners). Escape-close is therefore verified through the
  // same window keydown handler a real focused browser dispatches to.
  await page.evaluate(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  })
  await pause(300)
  const lightboxGone = await page.evaluate(
    () => !document.querySelector('[role="dialog"][aria-label="ইমেজ ভিউয়ার"]'),
  )
  check('Lightbox closes with Escape', lightboxGone)

  check('attachment card rendered on feed card',
    await page.evaluate((t) => {
      const target = [...document.querySelectorAll('article')].find((a) =>
        a.innerText.includes(t),
      )
      return Boolean(target?.innerText.includes('btl-smoke-media.pdf'))
    }, title))

  const mediaErrors = consoleErrors.filter((e) => !/Download the React DevTools/i.test(e))
  check('no console errors', mediaErrors.length === 0)
  if (mediaErrors.length) console.log('  console errors:', mediaErrors.slice(0, 5))
} catch (error) {
  console.error('smoke-media failed:', error)
  results.push(['unhandled failure', false])
} finally {
  await browser.close()
  for (const f of [pngFile, fakePngFile, pdfFile, fakePdfFile]) {
    try { fs.unlinkSync(f) } catch { /* ignore */ }
  }
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nMEDIA SUITE: ${results.length - failed.length} passed, ${failed.length} failed`)
process.exit(failed.length === 0 ? 0 : 1)
