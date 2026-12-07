// Smoke test: Part 6 - Finalization — §41 Accessibility of the reaction system.
//   §41 reaction button exposes role/aria-pressed/aria-haspopup/aria-expanded/aria-label
//   §41 add / remove / change announced via a polite aria-live region
//   §41 keyboard-only flow: ContextMenu key opens the picker · ←/→ (and Home/End) navigate
//       Enter picks · Escape closes and returns focus to the button
//   §41 zero console errors
//
// Usage: dev server on :5173, then `node scripts/smoke-part6.mjs`
// Override target with BTL_SMOKE_BASE (default http://localhost:5173).
// Snapshots btl.posts and restores it in `finally`.
import puppeteer from 'puppeteer-core'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const TARGET_POST_ID = 'post-1'
const TARGET_TITLE = 'আজকের স্টাডি প্ল্যান'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
const consoleErrors = []
page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
page.on('pageerror', (e) => consoleErrors.push(String(e)))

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

const gotoFeed = async () => {
  await page.goto(BASE + '/feed?q=' + encodeURIComponent(TARGET_TITLE), {
    waitUntil: 'networkidle2',
  })
  await page.waitForSelector('[data-testid="reaction-button"]', {
    timeout: 15000,
    polling: 250,
  })
  await pause(400)
}
const reactionButtonState = () =>
  page.evaluate((title) => {
    const card = Array.from(document.querySelectorAll('article')).find((a) =>
      a.textContent?.includes(title),
    )
    const btn = card?.querySelector('[data-testid="reaction-button"]')
    if (!btn) return null
    return {
      pressed: btn.getAttribute('aria-pressed'),
      hasPopup: btn.getAttribute('aria-haspopup'),
      expanded: btn.getAttribute('aria-expanded'),
      label: btn.getAttribute('aria-label') ?? '',
    }
  }, TARGET_TITLE)
const liveRegionText = () =>
  page.evaluate(() => {
    const el = document.querySelector('[data-testid="reaction-live-region"]')
    return el?.textContent?.trim() ?? null
  })
const activeReaction = () =>
  page.evaluate(() => document.activeElement?.getAttribute('data-reaction') ?? null)

let snapshot = null
try {
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' }).catch(() => {})
  snapshot = await page.evaluate(() => ({
    posts: window.localStorage.getItem('btl.posts'),
    reactions: window.localStorage.getItem('btl.reactions'),
    commentReactions: window.localStorage.getItem('btl.comment-reactions'),
    views: window.localStorage.getItem('btl.post-views'),
    notifications: window.localStorage.getItem('btl.notifications'),
    events: window.localStorage.getItem('btl.security-events'),
  }))
} catch (error) {
  console.error('snapshot failed:', error)
  await browser.close()
  process.exit(1)
}

try {
  // ══ Deterministic reset of post-1 (mirrors smoke-reactions) ═════════════
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', 'user@besttimelearn.com')
  await setReactInput('#password', 'User@12345')
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', {
    timeout: 15000,
    polling: 250,
  })
  const reset = await page.evaluate((id) => {
    const CANONICAL = [
      ['like', 7], ['love', 2], ['haha', 1], ['wow', 1], ['sad', 1],
    ]
    const ACTORS = [
      ['usr-student', 'Santun Ray', 'paid_student'],
      ['usr-admin', 'BTL Connect Admin', 'admin'],
    ]
    const rows = JSON.parse(localStorage.getItem('btl.reactions') ?? '[]')
    const others = rows.filter((row) => row.postId !== id)
    let n = 0
    const seed = []
    for (const [kind, count] of CANONICAL) {
      for (let j = 0; j < count; j += 1) {
        const [actorId, userName, userRole] = ACTORS[n % ACTORS.length]
        seed.push({
          id: `rx-seed-${id}-${kind}-${j}`,
          postId: id,
          userId: actorId,
          userName,
          userRole,
          kind,
          createdAt: new Date(Date.now() - (n + 3) * 3_600_000).toISOString(),
        })
        n += 1
      }
    }
    localStorage.setItem('btl.reactions', JSON.stringify([...others, ...seed]))
    const posts = JSON.parse(localStorage.getItem('btl.posts') ?? '[]')
    const post = posts.find((p) => p.id === id)
    if (post) {
      post.myReaction = null
      post.likedByMe = false
    }
    localStorage.setItem('btl.posts', JSON.stringify(posts))
    return true
  }, TARGET_POST_ID)
  console.log('RESET STATE:', reset ? 'PASS' : 'FAIL')

  await gotoFeed()

  // ══ §41 button semantics ═══════════════════════════════════════════════
  console.log('== §41 button semantics ==')
  const initial = await reactionButtonState()
  check('§41 reaction-button exposes testid + aria-pressed=false initially', initial?.pressed === 'false')
  check('§41 aria-haspopup="dialog"', initial?.hasPopup === 'dialog')
  check('§41 aria-label announces action (লাইক দিন)', initial?.label === 'লাইক দিন')
  check('§41 live region exists and starts empty', (await liveRegionText()) === '')

  // ══ §41 keyboard-only add → announcement ═══════════════════════════════
  console.log('== §41 keyboard add/remove + live region announcements ==')
  await page.evaluate((title) => {
    const card = [...document.querySelectorAll('article')].find((a) =>
      a.textContent?.includes(title),
    )
    card?.querySelector('[data-testid="reaction-button"]')?.focus()
  }, TARGET_TITLE)
  await page.keyboard.press('Enter')
  await pause(800)
  const afterAdd = await reactionButtonState()
  check('§41 Enter adds Like (aria-pressed=true)', afterAdd?.pressed === 'true')
  check(
    '§41 live region announces add (লাইক রিঅ্যাকশন করা হয়েছে)',
    (await liveRegionText())?.includes('লাইক রিঅ্যাকশন করা হয়েছে'),
  )

  await page.keyboard.press('Enter')
  await pause(800)
  const afterRemove = await reactionButtonState()
  check('§41 Enter again removes (aria-pressed=false)', afterRemove?.pressed === 'false')
  check(
    '§41 live region announces removal (রিঅ্যাকশন সরানো হয়েছে)',
    (await liveRegionText())?.includes('রিঅ্যাকশন সরানো হয়েছে'),
  )

  // ══ §41 keyboard picker flow: open → navigate → pick → focus return ════
  console.log('== §41 keyboard picker flow ==')
  await page.keyboard.press('ContextMenu')
  await pause(400)
  const pickerOpen = await page.evaluate(() =>
    Boolean(document.querySelector('[role="radiogroup"][aria-label]')),
  )
  check('§41 ContextMenu key opens the picker (radiogroup)', pickerOpen)
  check(
    '§41 picker autofocuses the Like radio when opened by keyboard',
    (await activeReaction()) === 'like',
  )
  await page.keyboard.press('ArrowRight')
  check('§41 ArrowRight moves to the next radio (love)', (await activeReaction()) === 'love')
  await page.keyboard.press('End')
  check('§41 End jumps to the last radio (angry)', (await activeReaction()) === 'angry')
  await page.keyboard.press('Home')
  check('§41 Home jumps to the first radio (like)', (await activeReaction()) === 'like')
  await page.keyboard.press('ArrowRight') // love
  await page.keyboard.press('Enter') // pick love
  await pause(800)
  const afterPickFlow = await reactionButtonState()
  check(
    '§41 Enter on a focused radio adds that reaction (aria-pressed=true, label=ভালোবাসা)',
    afterPickFlow?.pressed === 'true' && afterPickFlow?.label.includes('ভালোবাসা'),
  )
  check(
    '§41 live region announces the add (ভালোবাসা রিঅ্যাকশন করা হয়েছে)',
    (await liveRegionText())?.includes('ভালোবাসা রিঅ্যাকশন করা হয়েছে'),
  )

  await page.keyboard.press('ContextMenu')
  await pause(400)
  await page.keyboard.press('Escape')
  await pause(300)
  const pickerClosed = await page.evaluate(() =>
    !document.querySelector('[role="radiogroup"]'),
  )
  check('§41 Escape closes the picker', pickerClosed)
  const focusBack = await page.evaluate(
    () =>
      document.activeElement?.getAttribute('data-testid') === 'reaction-button',
  )
  check('§41 focus returns to the reaction button after Escape', focusBack)

  check('no console errors across the whole pass', consoleErrors.length === 0)
  if (consoleErrors.length) console.log('console errors:', consoleErrors)
} catch (error) {
  console.error('FATAL:', error)
  check('fatal error (see log)', false)
} finally {
  try {
    const restored = await page.evaluate((snap) => {
      if (snap.posts !== null) window.localStorage.setItem('btl.posts', snap.posts)
      if (snap.reactions !== null) window.localStorage.setItem('btl.reactions', snap.reactions)
      if (snap.commentReactions !== null) window.localStorage.setItem('btl.comment-reactions', snap.commentReactions)
      if (snap.views !== null) window.localStorage.setItem('btl.post-views', snap.views)
      if (snap.notifications !== null) window.localStorage.setItem('btl.notifications', snap.notifications)
      if (snap.events !== null) window.localStorage.setItem('btl.security-events', snap.events)
      return window.localStorage.getItem('btl.posts') === snap.posts
    }, snapshot)
    console.log(restored ? 'demo seed restored ✔' : 'WARNING: demo seed restore mismatch')
  } catch (error) {
    console.error('WARNING: failed to restore demo seed:', error)
  }
  await browser.close()
}

const failed = results.filter(([, ok]) => !ok)
console.log(`\nPart 6 smoke: ${results.length - failed.length}/${results.length} PASS`)
if (failed.length) {
  console.log('failed:', failed.map(([name]) => name).join(' | '))
  process.exitCode = 1
}
