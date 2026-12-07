/*
 * §17 addendum — Video posting smoke suite (v3: two modes, no 3rd-party embeds).
 * Upload path (computer file) + Link path (direct media URL), each gated by
 * its own ON/OFF switch; roles shared. No YouTube/Facebook dependency anywhere.
 */
import puppeteer from 'puppeteer-core'
import fs from 'fs'

const BASE = process.env.BTL_SMOKE_BASE ?? 'http://localhost:5173'
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const TINY_URL = BASE + '/test-assets/tiny.webm'
const TMP_WEBM = (process.env.TEMP ?? '/tmp') + '\\btl-smoke-video-v3.webm'
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const results = []
const check = (name, ok) => {
  results.push([name, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${name}`)
}

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(String(e)))
await page.setViewport({ width: 1440, height: 950 })

const login = async (email, password) => {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await page.evaluate(() => window.localStorage.removeItem('btl.session'))
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(200)
  await page.type('#email', email)
  await page.type('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname !== '/login', { timeout: 15000, polling: 250 })
}
const logout = () => page.evaluate(() => window.localStorage.removeItem('btl.session'))
const setPolicy = (upload, link, user, paid, embed = false) =>
  page.evaluate(([u, l, r, p, e]) => {
    window.localStorage.setItem('btl.video-policy', JSON.stringify({
      modes: { upload: { enabled: u }, link: { enabled: l }, platformEmbed: { enabled: e } },
      roles: { admin: true, paid_student: p, user: r },
    }))
  }, [upload, link, user, paid, embed])

// Sanity: test asset is served
const assetOk = await page.goto(BASE + '/test-assets/tiny.webm', { waitUntil: 'domcontentloaded' }).then((r) => r?.status() === 200)
check('test asset /test-assets/tiny.webm is served', assetOk)

// ── 1) Default admin-only policy: regular user at /create sees the locked box
await login('user@besttimelearn.com', 'User@12345')
await setPolicy(true, true, false, false)
await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
await pause(700)
const lockedText = await page.evaluate(() => document.body.innerText)
check('regular user locked by default policy', lockedText.includes('পারমিশন নেই'))
await logout()

// ── 2) Admin inline bar: two independent switches + role chips; grant user role here
await login('admin@besttimelearn.com', 'Admin@12345')
await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
await pause(700)
const adminText = await page.evaluate(() => document.body.innerText)
check('admin sees inline "Admin — ভিডিও নিয়ন্ত্রণ" bar', adminText.includes('ভিডিও নিয়ন্ত্রণ'))
check('admin sees TWO on/off switches (upload + link)', (adminText.match(/ভিডিও চালু|চালু\/বন্ধ|কম্পিউটার আপলোড|লিংক যোগ/g) ?? []).length >= 2)
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('User: Blocked'))
  btn?.click()
})
await pause(300)
check('inline grant persisted (User Allowed)', await page.evaluate(() => {
  try { return JSON.parse(window.localStorage.getItem('btl.video-policy') ?? '{}')?.roles?.user === true } catch { return false }
}))

// ── 3) User composer: two tabs visible
await logout()
await login('user@besttimelearn.com', 'User@12345')
await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
await pause(700)
const composerText = await page.evaluate(() => document.body.innerText)
check('user composer shows upload + link tabs', composerText.includes('কম্পিউটার থেকে আপলোড') && composerText.includes('লিংক যোগ'))

// ── 4) Upload flow — tiny webm via MediaRecorder + file input
const webmBase64 = await page.evaluate(async () => {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 180
  const ctx = canvas.getContext('2d')
  const stream = canvas.captureStream(15)
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' })
  const chunks = []
  recorder.ondataavailable = (e) => chunks.push(e.data)
  return await new Promise((resolve, reject) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' })
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result).split(',')[1])
      reader.onerror = reject
      reader.readAsDataURL(blob)
    }
    recorder.start()
    const interval = window.setInterval(() => {
      ctx.fillStyle = '#131122'
      ctx.fillRect(0, 0, 320, 180)
      ctx.fillStyle = '#8b5cf6'
      ctx.beginPath(); ctx.arc(160, 90, 45, 0, Math.PI * 2); ctx.fill()
    }, 100)
    window.setTimeout(() => { window.clearInterval(interval); recorder.stop() }, 1100)
  })
})
fs.writeFileSync(TMP_WEBM, Buffer.from(webmBase64, 'base64'))
const uploadInput = await page.$('input[type="file"][accept*="video"]')
await uploadInput.uploadFile(TMP_WEBM)
await pause(2500)
const attachedUpload = await page.evaluate(() => document.body.innerText)
check('uploaded video attaches', attachedUpload.includes('ভিডিও সংযুক্ত'))
await page.evaluate(() => {
  const proto = window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  const title = document.querySelector('#title')
  setter.call(title, 'SMOKE: v3 upload round-trip')
  title.dispatchEvent(new Event('input', { bubbles: true }))
})
await page.evaluate(() => {
  const editable = document.querySelector('[contenteditable="true"]')
  if (editable) { editable.focus(); document.execCommand('insertText', false, 'v3 upload video suite body — enough') }
})
await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
await pause(1500)
check('upload post publishes', await page.evaluate(() => location.pathname === '/feed'))
const uploadRow = await page.evaluate(() => {
  const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
  const p = posts.find((post) => (post.title ?? '').includes('SMOKE: v3 upload'))
  return p ? { kind: p.video?.kind, provider: p.video?.provider, size: p.video?.url?.length ?? 0 } : null
})
check('stored post has uploaded video', Boolean(uploadRow && uploadRow.kind === 'upload'))

// ── 5) Link flow — paste direct media URL from "any website" (the dev server here)
await logout()
await login('user@besttimelearn.com', 'User@12345')
await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
await pause(600)
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent?.includes('লিংক যোগ'))
  tab?.click()
})
await pause(500)
await page.evaluate((TINY_URL) => {
  const input = document.querySelector('input[aria-label="ভিডিও লিংক"]')
  const proto = window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  setter.call(input, TINY_URL)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}, TINY_URL)
await page.evaluate(() => {
  [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('প্রিভিউ'))?.click()
})
await pause(600)
const attachedLink = await page.evaluate(() => document.body.innerText)
check('direct .webm link attaches', attachedLink.includes('ভিডিও সংযুক্ত'))
const linkProvider = await page.evaluate(() => document.body.innerText.includes('Direct link') || document.body.innerText.includes('Direct video'))
check('link provider labeled "Direct"', linkProvider)

// Remove the attached video so the link input reappears
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('সরান'))
  btn?.click()
})
await pause(300)

// ── 6) YouTube page link is rejected with a clear message (no platform support)
await page.evaluate(() => {
  const input = document.querySelector('input[aria-label="ভিডিও লিংক"]')
  const proto = window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  setter.call(input, 'https://www.youtube.com/watch?v=aqz-KE-bpKQ')
  input.dispatchEvent(new Event('input', { bubbles: true }))
})
await page.evaluate(() => {
  [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('প্রিভিউ'))?.click()
})
await pause(500)
const rejected = await page.evaluate(() => document.body.innerText)
check('youtube watch URL rejected while platform embed is OFF', rejected.includes('এমবেড বন্ধ') || rejected.includes('platform') || rejected.includes('থার্ড-পার্টি'))

// re-attach the good link and publish
await page.evaluate((TINY_URL) => {
  const input = document.querySelector('input[aria-label="ভিডিও লিংক"]')
  const proto = window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  setter.call(input, TINY_URL)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}, TINY_URL)
await page.evaluate(() => {
  [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('প্রিভিউ'))?.click()
})
await pause(500)
await page.evaluate(() => {
  const proto = window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  const title = document.querySelector('#title')
  setter.call(title, 'SMOKE: v3 direct link round-trip')
  title.dispatchEvent(new Event('input', { bubbles: true }))
})
await page.evaluate(() => {
  const editable = document.querySelector('[contenteditable="true"]')
  if (editable) { editable.focus(); document.execCommand('insertText', false, 'v3 direct link video suite body — enough') }
})
await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
await pause(1500)
check('link post publishes', await page.evaluate(() => location.pathname === '/feed'))
const linkRow = await page.evaluate(() => {
  const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
  const p = posts.find((post) => (post.title ?? '').includes('SMOKE: v3 direct'))
  return p ? { kind: p.video?.kind, provider: p.video?.provider, url: p.video?.url ?? '' } : null
})
check('stored post has direct link video (own player path)', Boolean(linkRow && linkRow.kind === 'link' && linkRow.provider === 'direct' && linkRow.url.includes('test-assets/tiny.webm')))

// ── 6c) Lesson tools live on the lesson page — navigate there
const directPostId = await page.evaluate(() => {
  const posts = JSON.parse(window.localStorage.getItem('btl.posts') ?? '[]')
  return posts.find((post) => (post.title ?? '').includes('SMOKE: v3 direct'))?.id ?? null
})
await page.goto(BASE + '/lesson/' + directPostId, { waitUntil: 'networkidle2' })
await pause(900)
const tabsState = await page.evaluate(() => {
  const labels = ['Notes', 'My Notes', 'Bookmarks', 'Copyright Warning', 'Resources', 'AI Assistant', 'Quiz', 'Discussion']
  const text = document.body.innerText.toUpperCase()
  const found = labels.filter((label) => text.includes(label.toUpperCase()))
  return { found, count: found.length }
})
check('video lesson panel renders all 8 tabs', tabsState.count === 8)
// AI Assistant — summarize chip
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent?.includes('AI Assistant'))
  tab?.click()
})
await pause(400)
await page.evaluate(() => {
  const chip = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Summarize'))
  chip?.click()
})
await pause(400)
const summaryText = await page.evaluate(() => document.body.innerText)
check('AI assistant produces extractive summary with source stats', summaryText.includes('উৎস') || summaryText.includes('sentence') || summaryText.includes('sentences'))
// My Notes — add a note and see it listed
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent?.includes('My Notes'))
  tab?.click()
})
await pause(300)
await page.evaluate(() => {
  const ta = document.querySelector('textarea[placeholder="আপনার নোট…"]')
  if (!ta) return
  const proto = window.HTMLTextAreaElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  setter.call(ta, 'SMOKE: video lesson notes work')
  ta.dispatchEvent(new Event('input', { bubbles: true }))
})
await pause(200)
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'নোট যোগ করুন')
  btn?.click()
})
await pause(300)
const myNotesText = await page.evaluate(() => document.body.innerText)
check('my note saved and listed', myNotesText.includes('SMOKE: video lesson notes work'))
// Bookmarks — add a bookmark
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent?.includes('Bookmarks'))
  tab?.click()
})
await pause(300)
await page.evaluate(() => {
  const input = document.querySelector('input[aria-label="টাইমকোড"]')
  if (!input) return
  const proto = window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  setter.call(input, '1:05:26')
  input.dispatchEvent(new Event('input', { bubbles: true }))
})
await pause(150)
await page.evaluate(() => {
  const note = document.querySelector('input[placeholder="বুকমার্ক নোট…"]')
  if (!note) return
  const proto = window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  setter.call(note, 'SMOKE: bookmark point')
  note.dispatchEvent(new Event('input', { bubbles: true }))
})
await pause(150)
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'বুকমার্ক যোগ করুন')
  btn?.click()
})
await pause(300)
const bookmarksText = await page.evaluate(() => document.body.innerText)
check('bookmark saved and listed', bookmarksText.includes('SMOKE: bookmark point') || bookmarksText.includes('1:05:26'))
// Quiz tab renders
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent?.trim() === 'Quiz')
  tab?.click()
})
await pause(300)
const quizText = await page.evaluate(() => document.body.innerText)
check('quiz renders quick self-check', quizText.includes('Quick self-check') || quizText.includes('self-check'))
// Discussion tab mounts the comment composer
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent?.includes('Discussion'))
  tab?.click()
})
await pause(700)
const discussionText = await page.evaluate(() => document.body.innerText)
check('discussion mounts comment section', discussionText.includes('কমেন্ট') || discussionText.includes('comment'))

// ── 7) Feed renders <video> in BTL's own player for both posts
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(900)
const feedStats = await page.evaluate(() => {
  const videos = [...document.querySelectorAll('video')]
  const titles = document.body.innerText
  return { count: videos.length, hasUpload: titles.includes('SMOKE: v3 upload'), hasLink: titles.includes('SMOKE: v3 direct') }
})
check('feed renders standard poster cards (no lesson tools in feed)', feedStats.count === 0)
check('video poster card visible in feed', feedStats.hasUpload && feedStats.hasLink)
// DOM probe: lesson panel must NOT be in the feed
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(800)
const panelProbe = await page.evaluate(() => document.body.innerText.includes('LESSON TOOLS'))
check('feed does NOT contain the lesson tools panel', panelProbe === false)
check('both smoke posts render in feed', feedStats.hasUpload && feedStats.hasLink)

// ── 6b) Platform embed opt-in: admin enables inline, YouTube link now attaches + theater plays
await logout()
await login('admin@besttimelearn.com', 'Admin@12345')
await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
await pause(700)
await page.evaluate(() => {
  const sw = document.querySelector('[role="switch"][aria-label="YT/FB embed"]')
  sw?.click()
})
await pause(300)
check('inline YT/FB embed switch flips policy ON', await page.evaluate(() => {
  try { return JSON.parse(window.localStorage.getItem('btl.video-policy') ?? '{}')?.modes?.platformEmbed?.enabled === true } catch { return false }
}))
await page.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent?.includes('লিংক যোগ'))
  tab?.click()
})
await pause(400)
await page.evaluate(() => {
  const input = document.querySelector('input[aria-label="ভিডিও লিংক"]')
  const proto = window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  setter.call(input, 'https://www.youtube.com/watch?v=aqz-KE-bpKQ')
  input.dispatchEvent(new Event('input', { bubbles: true }))
})
await page.evaluate(() => {
  [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('প্রিভিউ'))?.click()
})
await pause(6000)
const platformAttached = await page.evaluate(() => document.body.innerText)
check('youtube link attaches when embed is ON (screenshot preview)', platformAttached.includes('ভিডিও সংযুক্ত'))
await page.evaluate(() => {
  const proto = window.HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value').set
  const title = document.querySelector('#title')
  setter.call(title, 'SMOKE: v4 platform embed round-trip')
  title.dispatchEvent(new Event('input', { bubbles: true }))
})
await page.evaluate(() => {
  const editable = document.querySelector('[contenteditable="true"]')
  if (editable) { editable.focus(); document.execCommand('insertText', false, 'platform embed video suite body — enough') }
})
await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
await pause(1500)
check('platform-embed post publishes', await page.evaluate(() => location.pathname === '/feed'))
await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
await pause(900)
await page.evaluate(() => {
  const el = [...document.querySelectorAll('*')].find((n) => n.textContent.includes('SMOKE: v4 platform embed'))
  el?.scrollIntoView({ block: 'center' })
})
await pause(300)
await page.evaluate(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? '').includes('লেশন পেজ খুলুন'))
  if (btn) btn.click()
})
await pause(1200)
check('facade routes into the lesson page', await page.evaluate(() => location.pathname.startsWith('/lesson/')))
// click the in-lesson play button (aria-label = video title)
await page.evaluate(() => {
  const playBtn = document.querySelector('.relative.aspect-video button') ?? [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? '').includes('Big Buck Bunny'))
  playBtn?.click()
})
await pause(800)
const embedState = await page.evaluate(() => {
  const iframe = document.querySelector('iframe')
  return { hasIframe: Boolean(iframe), src: iframe?.getAttribute('src') ?? '' }
})
check('lesson page plays official YouTube embed frame (no tab hop)', embedState.hasIframe && embedState.src.includes('youtube-nocookie'))

// turn YT/FB embed back OFF (default), keep the suite self-contained
await logout()
await login('admin@besttimelearn.com', 'Admin@12345')
await setPolicy(true, true, false, false, false)
await logout()

// ── 8) Admin toggle: turn OFF link mode globally, user composer sees it disabled
await logout()
await login('admin@besttimelearn.com', 'Admin@12345')
await setPolicy(true, false, true, false)
await logout()
await login('user@besttimelearn.com', 'User@12345')
await page.goto(BASE + '/create', { waitUntil: 'networkidle2' })
await pause(700)
const linkTabState = await page.evaluate(() => {
  const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent?.includes('লিংক যোগ'))
  return tab ? { disabled: tab.disabled, aria: tab.getAttribute('aria-disabled') } : null
})
check('link tab disabled when admin turns link mode off', Boolean(linkTabState && linkTabState.disabled))

// ── 9) Restore defaults
await setPolicy(true, true, false, false)

const failed = results.filter(([, ok]) => !ok)
console.log(`\n${results.length - failed.length}/${results.length} checks passed`)
if (errors.length) console.log('console errors:', errors.slice(0, 4))
await browser.close()
process.exit(failed.length ? 1 : 0)
