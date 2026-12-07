import puppeteer from 'puppeteer-core'
const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless: true, args: ['--no-sandbox'],
})
const page = await browser.newPage()
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
// one login at desktop size; viewport resize per case (no re-login, no reseed)
await page.setViewport({ width: 1440, height: 900 })
await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
await pause(400)
const setReactInput = (sel, value) => page.evaluate((s, v) => {
  const el = document.querySelector(s)
  const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  setter.call(el, v)
  el.dispatchEvent(new Event('input', { bubbles: true }))
  return true
}, sel, value)
await setReactInput('#email', 'student@besttimelearn.com')
await setReactInput('#password', 'Student@12345')
await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
console.log('login ok')

const viewports = [
  { name: 'Mobile', width: 390, height: 844, expect: { sidebar: false, aside: false, bottomNav: true, hamburger: true, topbarSearch: false, mobileSearch: true } },
  { name: 'Tablet md', width: 768, height: 1024, expect: { sidebar: false, aside: false, bottomNav: true, hamburger: true, topbarSearch: true, mobileSearch: false } },
  { name: 'Laptop lg', width: 1024, height: 768, expect: { sidebar: true, aside: false, bottomNav: false, hamburger: false, topbarSearch: true, mobileSearch: false } },
  { name: 'Desktop xl', width: 1600, height: 900, expect: { sidebar: true, aside: true, bottomNav: false, hamburger: false, topbarSearch: true, mobileSearch: false } },
]

let allOk = true
for (const vp of viewports) {
  await page.setViewport({ width: vp.width, height: vp.height })
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(1100) // wait past skeleton
  const measured = await page.evaluate(() => {
    const visible = (el) => {
      if (!el) return false
      let current = el
      while (current && current !== document.body) {
        const style = window.getComputedStyle(current)
        if (style.display === 'none' || style.visibility === 'hidden') return false
        current = current.parentElement
      }
      return true
    }
    const sidebar = document.querySelector('aside[aria-label="প্রধান নেভিগেশন"]')
    const aside = document.querySelector('aside[aria-label="সাইডবার"]')
    const bottomNav = document.querySelector('nav[aria-label="মোবাইল নিচের নেভিগেশন"]')
    const hamburger = document.querySelector('button[aria-label="মেনু খুলুন"]')
    // The app mounts exactly ONE search UI at a time (exclusive mount,
    // matchMedia-gated) — so measure the two wrappers by test id rather than
    // assuming two DOM forms coexist.
    const desktopSearch = document.querySelector('[data-testid="search-form-desktop"]')
    const mobileSearch = document.querySelector('[data-testid="search-form-mobile"]')
    return {
      sidebar: visible(sidebar),
      aside: visible(aside),
      bottomNav: visible(bottomNav),
      hamburger: visible(hamburger),
      topbarSearch: visible(desktopSearch),
      mobileSearch: visible(mobileSearch),
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      articleWidth: document.querySelector('article')?.getBoundingClientRect().width ?? 0,
    }
  })

  const e = vp.expect
  const check = (name, actual, expected) => {
    const ok = actual === expected
    console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${name}: ${actual} (expected ${expected})`)
    return ok
  }
  console.log(`\n=== ${vp.name} (${vp.width}x${vp.height}) ===`)
  let ok = true
  ok &= check('sidebar visible', measured.sidebar, e.sidebar)
  ok &= check('right aside visible', measured.aside, e.aside)
  ok &= check('bottom nav visible', measured.bottomNav, e.bottomNav)
  ok &= check('hamburger visible', measured.hamburger, e.hamburger)
  ok &= check('topbar search visible', measured.topbarSearch, e.topbarSearch)
  ok &= check('mobile search row visible', measured.mobileSearch, e.mobileSearch)
  console.log(`  ${!measured.overflow ? 'PASS' : 'FAIL'} · no horizontal overflow`)
  console.log(`  card width: ${Math.round(measured.articleWidth)}px (spec ≤ ~900px)`)
  console.log(`  => ${ok && !measured.overflow ? 'ALL PASS' : 'FAILURES'}`)
  allOk = allOk && ok && !measured.overflow
}
await browser.close()
console.log(allOk ? '\nRESPONSIVE SUITE: ALL PASS' : '\nRESPONSIVE SUITE: FAILURES')
process.exit(allOk ? 0 : 1)
