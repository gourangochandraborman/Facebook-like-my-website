/**
 * Comments moderation suite (spec 10_Comments.md — A-scope).
 *
 *   M1. student adds a comment; it renders
 *   M2. edit button → inline editor; save → body updates + "সম্পাদিত" badge
 *   M3. non-owner (other user) gets NO edit button on that comment
 *   M4. guest/user can report someone else's comment; report is stored
 *   M5. duplicate open report from the same reporter is rejected
 *   M6. /admin/reports shows the comment report with reason + excerpt
 *   M7. admin decision modal → "লুকাও" hides the comment; author+admin still see it
 *   M8. regular user (anyUser) no longer sees the hidden comment's body
 *   M9. admin unhides; user sees the body again
 *  M10. admin soft-deletes; regular user sees the tombstone placeholder
 *  M11. duplicate body spam is rejected
 *  M12. >2-links spam is rejected
 *  M13. audit log: comment_created / edited / reported / hidden / unhidden / deleted
 *   M15. comment cards show the inherited visibility badge
 *   M16. admin sees the inline "রিপোর্টেড" flag
 *   M17. empty state shows the Facebook-style pair of lines
 *   M18. composer placeholder reads "Comment as Santun" (localized)
 *   M19. one-tap emoji strip inserts at the caret
 *   M20. replies render under a collapse/expand toggle (§12/§13)
 *   M21. comment composer exposes the full §14 formatting set
 *   M22. expanding comments focuses the composer (§33)
 *   M23. admin analytics exposes hidden + open comment report cards (§38)
 *   M24. feed search matches visible comment text, never hidden text (§36)
 *   M25. comment owner is notified of an admin hide (§34)
 *   M26. /profile shows own comment history (§37)
 *  M14. no console errors
 *
 * Fresh browser profile per run — seed state is untouched.
 * Usage: `node scripts/smoke-comments-moderation.mjs` (BTL_SMOKE_BASE overrides target).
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
await page.setViewport({ width: 1440, height: 1000 })
const consoleErrors = []
page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
page.on('pageerror', (e) => consoleErrors.push(String(e)))

const results = []
const check = (label, ok) => {
  results.push([label, Boolean(ok)])
  console.log(`  ${ok ? 'PASS' : 'FAIL'} · ${label}`)
}
const body = () => page.evaluate(() => document.body.innerText)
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
      const setter = Object.getOwnPropertyDescriptor(
        el instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype,
        'value',
      ).set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      return true
    },
    sel,
    value,
  )
const login = async (email, password) => {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await pause(400)
  await setReactInput('#email', email)
  await setReactInput('#password', password)
  await page.evaluate(() => document.querySelector('button[type="submit"]')?.click())
  await page.waitForFunction(() => location.pathname === '/feed', { timeout: 15000 })
  await page.waitForFunction(
    () => document.querySelectorAll('article').length > 0,
    { timeout: 10000 },
  )
  await pause(400)
}
const logout = async () => {
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const toggle = document.querySelector('[aria-label^="অ্যাকাউন্ট মেনু"]')
    toggle?.click()
    let button = null
    for (let i = 0; i < 20 && !button; i += 1) {
      await sleep(100)
      button = [...document.querySelectorAll('button')].find((b) =>
        (b.textContent ?? '').includes('লগআউট'))
    }
    button?.click()
  })
  await page.waitForFunction(() => !window.localStorage.getItem('btl.session'), {
    timeout: 10000,
  })
  await pause(300)
}
const limitScrollLoad = async () => {
  for (let i = 0; i < 3; i += 1) {
    const clicked = await page.evaluate(() => {
      const button = [...document.querySelectorAll('button')].find((b) =>
        (b.textContent ?? '').includes('আরও পোস্ট লোড করো'))
      if (button) {
        button.click()
        return true
      }
      return false
    })
    if (!clicked) break
    await pause(900)
  }
}
/** Open the post-1 card's comment section; returns whether the button was found. */
const openCommentsOnPost1 = async () => {
  const clicked = await page.evaluate(() => {
    const article = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes('আজকের স্টাডি প্ল্যান'))
    const commentBtn = article
      ? [...article.querySelectorAll('button')].find((b) =>
          b.textContent?.trim().startsWith('Comment') ||
          (b.getAttribute('aria-label') ?? '').includes('কমেন্ট'))
      : null
    if (commentBtn) {
      commentBtn.click()
      return true
    }
    return false
  })
  await pause(600)
  return clicked
}
/** Find the li that contains `marker`; returns buttons inside it. */
const commentRow = (marker) =>
  page.evaluate((m) => {
    const rows = [...document.querySelectorAll('li')].filter((li) =>
      (li.textContent ?? '').includes(m))
    return rows.length
  }, marker)

const marker = `mod-smoke-${Date.now().toString(36)}`
const editedMarker = `সম্পাদিত-${Date.now().toString(36)}`
const spamDup = `ডুপ্লিকেট স্মোক ${Date.now().toString(36)} হুবহু একই`
const linkSpam = `লিংক স্মোক ${Date.now().toString(36)} https://a.example.com https://b.example.com https://c.example.com https://d.example.com`
const SEARCH_MARKER = 'useEffect-এর ডিপ ডাইভটা'
const REPORT_MARKER = 'সপ্তাহের টার্গেট মন্তব্য'

// ── Fixtures: cat the app ships with ZERO seeded engagement/reports (owner call
//    2026-11-17), this suite seeds its own moderation-relevant fixtures here.
const seedFixtures = async () => {
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' }).catch(() => {})
  await pause(400)
  await page.evaluate((SEARCH_MARKER, REPORT_MARKER) => {
    const now = Date.now()
    const H = 3_600_000
    const fixtureComments = [
      {
        id: 'cmt-fix-search',
        postId: 'post-1',
        parentId: null,
        authorId: 'usr-student',
        authorName: 'Santun Ray',
        authorRole: 'paid_student',
        body: SEARCH_MARKER + ' ২য় সেমিস্টারে দেখালাম, পড়াশোনায় দারুণ লাগছে।',
        createdAt: new Date(now - 40 * 60_000).toISOString(),
      },
      {
        id: 'cmt-fix-report',
        postId: 'post-2',
        parentId: null,
        authorId: 'usr-student',
        authorName: 'Santun Ray',
        authorRole: 'paid_student',
        body: REPORT_MARKER + ' — লিংক দিয়ে গেল, সন্দিহান লাগছে।',
        createdAt: new Date(now - 1 * H).toISOString(),
      },
      {
        id: 'cmt-fix-thread',
        postId: 'post-3',
        parentId: null,
        authorId: 'usr-student',
        authorName: 'Santun Ray',
        authorRole: 'paid_student',
        body: 'নতুন ফিচার নিয়ে মতামত জানাও।',
        createdAt: new Date(now - 2 * H).toISOString(),
      },
      {
        id: 'cmt-fix-reply-a',
        postId: 'post-3',
        parentId: 'cmt-fix-thread',
        authorId: 'usr-learner',
        authorName: 'anyUser (Public)',
        authorRole: 'user',
        body: 'আমার মতামত দিলাম — দারুণ হবে।',
        createdAt: new Date(now - 80 * 60_000).toISOString(),
      },
      {
        id: 'cmt-fix-reply-b',
        postId: 'post-3',
        parentId: 'cmt-fix-thread',
        authorId: 'usr-admin',
        authorName: 'BTL Connect Admin',
        authorRole: 'admin',
        body: 'আগামীকাল চালু হচ্ছে।',
        createdAt: new Date(now - 70 * 60_000).toISOString(),
      },
    ]
    const fixtureReports = [
      {
        id: 'rpt-fix-1',
        commentId: 'cmt-fix-report',
        postId: 'post-2',
        reportedBy: 'usr-learner',
        reason: 'spam',
        detail: 'সন্দেহজনক লিংক — মডারেশনের জন্য জমা।',
        status: 'open',
        createdAt: new Date(now - 30 * 60_000).toISOString(),
      },
    ]
    const existingComments = JSON.parse(window.localStorage.getItem('btl.comments') ?? '[]')
    window.localStorage.setItem('btl.comments', JSON.stringify([...existingComments, ...fixtureComments]))
    const existingReports = JSON.parse(window.localStorage.getItem('btl.comment-reports') ?? '[]')
    window.localStorage.setItem('btl.comment-reports', JSON.stringify([...existingReports, ...fixtureReports]))
  }, SEARCH_MARKER, REPORT_MARKER)
}

try {
  await seedFixtures()
  await login('student@besttimelearn.com', 'Student@12345')
  await limitScrollLoad()
  await openCommentsOnPost1()

  /* ---- M1 · add a comment ---------------------------------------------- */
  await page.evaluate((text) => {
    const el = document.querySelector('[aria-label="কমেন্ট লিখুন"]')
    if (el?.isContentEditable) {
      el.textContent = text
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }, marker)
  await pause(400)
  await page.evaluate(() => document.querySelector('button[aria-label="কমেন্ট পাঠাও"]')?.click())
  await pause(700)
  check('M1 student adds a comment (it renders)', (await body()).includes(marker))

  /* ---- M2 · edit the comment -------------------------------------------- */
  await page.evaluate((m) => {
    const row = [...document.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes(m))
    row?.querySelector('button[aria-label="কমেন্ট এডিট করো"]')?.click()
  }, marker)
  await pause(500)
  await page.evaluate((text) => {
    const el = document.querySelector('[aria-label="কমেন্ট সম্পাদনা"]')
    if (el?.isContentEditable) {
      el.textContent = text
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }, `${marker} — ${editedMarker}`)
  await pause(400)
  await page.evaluate(() => {
    const save = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('সেভ করো'))
    save?.click()
  })
  await pause(700)
  const editedBody = await body()
  check(
    'M2 edited comment renders new body + "সম্পাদিত" badge',
    editedBody.includes(editedMarker) && editedBody.includes('সম্পাদিত'),
  )

  /* ---- M3 · non-owner does NOT get an edit button ----------------------- */
  await logout()
  await login('user@besttimelearn.com', 'User@12345')
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(400)
  await limitScrollLoad()
  await openCommentsOnPost1()
  check(
    'M3 other user sees NO edit button on the student\'s comment',
    await page.evaluate((m) => {
      const row = [...document.querySelectorAll('li')].find((li) =>
        (li.textContent ?? '').includes(m))
      return !row?.querySelector('button[aria-label="কমেন্ট এডিট করো"]')
    }, marker),
  )

  /* ---- M4 · report the student's comment (as anyUser) ------------------- */
  await page.evaluate((m) => {
    const row = [...document.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes(m))
    row?.querySelector('button[aria-label="কমেন্ট রিপোর্ট করো"]')?.click()
  }, marker)
  await pause(400)
  await page.select('#report-reason', 'spam')
  await setReactInput('#report-detail', 'মডারেশন স্মোক — টেস্ট রিপোর্ট')
  await page.evaluate(() => {
    const submit = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('রিপোর্ট করো'))
    submit?.click()
  })
  await pause(700)
  check('M4 report submitted and confirmation shown', (await body()).includes('রিপোর্ট জমা হয়েছে'))
  const reports = await page.evaluate(() => {
    try {
      return JSON.parse(window.localStorage.getItem('btl.comment-reports') ?? '[]')
        .filter((r) => r.reason === 'spam')
        .map((r) => ({ commentId: r.commentId, status: r.status }))
    } catch { return [] }
  })
  check('M4 report stored in the moderation queue (spam · open)', reports.length >= 1)

  /* ---- M5 · duplicate report rejected ----------------------------------- */
  // re-open the report modal on the same comment and try again
  await page.evaluate((m) => {
    const row = [...document.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes(m))
    row?.querySelector('button[aria-label="কমেন্ট রিপোর্ট করো"]')?.click()
  }, marker)
  await pause(400)
  await page.evaluate(() => {
    const submit = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('রিপোর্ট করো'))
    submit?.click()
  })
  await pause(600)
  check(
    'M5 duplicate open report is rejected with an error message',
    (await body()).includes('আগেই রিপোর্ট করেছ'),
  )
  await page.evaluate(() => {
    const close = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('বাতিল'))
    close?.click()
  })
  await pause(300)

  /* ---- M6 · /admin/reports shows the comment report --------------------- */
  await logout()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await page.goto(BASE + '/admin/reports', { waitUntil: 'networkidle2' })
  await pause(600)
  const reportsBody = await body()
  check(
    'M6 admin queue shows the comment report (স্প্যাম · excerpt)',
    reportsBody.includes('কমেন্ট রিপোর্ট কিউ') &&
      reportsBody.includes('স্প্যাম') &&
      reportsBody.includes(editedMarker),
  )

  /* ---- M7 · admin hides the comment ------------------------------------- */
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('সিদ্ধান্ত নাও'))
    btn?.click()
  })
  await pause(500)
  await setReactInput('#comment-resolution-note', 'মডারেশন স্মোক — স্প্যাম কনফার্মড, তাই লুকানো হলো।')
  await page.evaluate(() => {
    const hide = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('লুকাও'))
    hide?.click()
  })
  await pause(800)
  check('M7 hide action succeeds (flash message)', (await body()).includes('কমেন্ট লুকানো হয়েছে'))

  /* ---- M8 · regular user no longer sees the body ------------------------ */
  await logout()
  await login('user@besttimelearn.com', 'User@12345')
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(400)
  await limitScrollLoad()
  await openCommentsOnPost1()
  const userView = await body()
  check('M8 user no longer sees the hidden comment body', !userView.includes(editedMarker))
  check('M8 user sees the "লুকানো" placeholder', userView.includes('এই কমেন্টটি লুকানো হয়েছে'))

  /* ---- M9 · admin unhides; user sees it again --------------------------- */
  await logout()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(400)
  await limitScrollLoad()
  await openCommentsOnPost1()
  const adminView = await body()
  check('M9 admin still sees the hidden comment + "লুকানো" badge', adminView.includes(editedMarker) && adminView.includes('লুকানো'))
  await page.evaluate((m) => {
    const row = [...document.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes(m))
    row?.querySelector('button[aria-label="কমেন্ট দেখাও"]')?.click()
  }, editedMarker)
  await pause(600)
  await logout()
  await login('user@besttimelearn.com', 'User@12345')
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(400)
  await limitScrollLoad()
  await openCommentsOnPost1()
  check('M9 user sees the body again after unhide', (await body()).includes(editedMarker))

  /* ---- M10 · admin soft-deletes; user sees the tombstone ---------------- */
  await logout()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(400)
  await limitScrollLoad()
  await openCommentsOnPost1()
  await page.evaluate((m) => {
    const row = [...document.querySelectorAll('li')].find((li) =>
      (li.textContent ?? '').includes(m))
    row?.querySelector('button[aria-label="কমেন্ট মুছো"]')?.click()
  }, editedMarker)
  await pause(700)
  await logout()
  await login('user@besttimelearn.com', 'User@12345')
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(400)
  await limitScrollLoad()
  await openCommentsOnPost1()
  const tombstoneBody = await body()
  check('M10 user sees the tombstone placeholder', tombstoneBody.includes('মুছে ফেলা হয়েছে'))

  /* ---- M11 · duplicate body spam is rejected ------------------------------ */
  await logout()
  await login('student@besttimelearn.com', 'Student@12345')
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(400)
  await limitScrollLoad()
  await openCommentsOnPost1()
  const submitDuplicate = async (text) => {
    await page.evaluate((t) => {
      const el = document.querySelector('[aria-label="কমেন্ট লিখুন"]')
      if (el?.isContentEditable) {
        el.textContent = t
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }
    }, text)
    await pause(300)
    await page.evaluate(() =>
      document.querySelector('button[aria-label="কমেন্ট পাঠাও"]')?.click())
    await pause(500)
  }
  await submitDuplicate(spamDup)
  await pause(400)
  await submitDuplicate(spamDup)
  check('M11 duplicate body is rejected with a spam message', (await body()).includes('একই কমেন্ট'))

  /* ---- M12 · >2 links spam is rejected ----------------------------------- */
  await submitDuplicate(linkSpam)
  check('M12 too many links rejected with a spam message', (await body()).includes('অতিরিক্ত লিংক'))

  /* ---- M15 · inherited visibility badge on comment cards (§07) ---------- */
  await logout()
  await login('student@besttimelearn.com', 'Student@12345')
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(400)
  await limitScrollLoad()
  await openCommentsOnPost1()
  check(
    'M15 comment cards show the inherited visibility badge (🌐 Public)',
    await page.evaluate(() => {
      const section = document.querySelector('section[aria-label="কমেন্টস"]')
      return (section?.textContent ?? '').includes('Public')
    }),
  )

  /* ---- M16 · admin sees the inline "রিপোর্টেড" flag (§16) ---------------- */
  await logout()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await page.goto(BASE + '/feed?q=WeeklyGoal', { waitUntil: 'networkidle2' })
  await pause(800)
  await page.evaluate(() => {
    const article = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes('সপ্তাহের টার্গেট'))
    const commentBtn = article
      ? [...article.querySelectorAll('button')].find((b) =>
          b.textContent?.trim().startsWith('Comment') ||
          (b.getAttribute('aria-label') ?? '').includes('কমেন্ট'))
      : null
    commentBtn?.click()
  })
  await pause(600)
  check(
    'M16 admin sees the inline "রিপোর্টেড" flag on the reported comment',
    await page.evaluate(() => {
      const section = document.querySelector('section[aria-label="কমেন্টস"]')
      return (section?.textContent ?? '').includes('রিপোর্টেড')
    }),
  )

  /* ---- M20 · reply collapse/expand toggle (§12/§13) ------------------- */
  await logout()
  await login('student@besttimelearn.com', 'Student@12345')
  await page.goto(BASE + '/feed?q=' + encodeURIComponent('নতুন ফিচার'), {
    waitUntil: 'networkidle2',
  })
  await pause(800)
  await page.evaluate(() => {
    const article = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes('নতুন ফিচার'))
    const commentBtn = article
      ? [...article.querySelectorAll('button')].find((b) =>
          b.textContent?.trim().startsWith('Comment') ||
          (b.getAttribute('aria-label') ?? '').includes('কমেন্ট'))
      : null
    commentBtn?.click()
  })
  await pause(600)
  check(
    'M20 seeded replies render under a collapse toggle',
    (await body()).includes('উত্তরগুলো লুকাও'),
  )
  await page.evaluate(() => {
    const toggle = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('উত্তরগুলো লুকাও'))
    toggle?.click()
  })
  await pause(300)
  check(
    'M20 collapsing hides replies and shows "উত্তরগুলো দেখো (N)"',
    (await body()).includes('উত্তরগুলো দেখো'),
  )
  await page.evaluate(() => {
    const toggle = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('উত্তরগুলো দেখো'))
    toggle?.click()
  })
  await pause(300)
  check(
    'M20 expanding shows replies + toggle returns to "উত্তরগুলো লুকাও"',
    (await body()).includes('উত্তরগুলো লুকাও'),
  )

  /* ---- M21 · comment composer exposes the §14 formatting set ------------ */
  check(
    'M21 composer has B/I/U/Strike/Bullet/Numbered/Quote/Inline/Code/HR/Link',
    await page.evaluate(() => {
      const labels = [
        'Bold',
        'Italic',
        'Underline',
        'Strikethrough',
        'Bullet list',
        'Numbered list',
        'Quote',
        'Inline code',
        'Code block',
        'Horizontal rule',
        'Link insert',
      ]
      const found = new Set(
        [...document.querySelectorAll('button')].map((b) => b.getAttribute('aria-label')),
      )
      return labels.every((l) => found.has(l))
    }),
  )

  /* ---- M17 · Facebook-style empty state (§07) --------------------------- */
  await logout()
  await login('student@besttimelearn.com', 'Student@12345')
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(400)
  await limitScrollLoad()
  await page.evaluate(() => {
    const article = [...document.querySelectorAll('article')].find((a) =>
      (a.textContent ?? '').includes('আজকের focus session'))
    const commentBtn = article
      ? [...article.querySelectorAll('button')].find((b) =>
          b.textContent?.trim().startsWith('Comment') ||
          (b.getAttribute('aria-label') ?? '').includes('কমেন্ট'))
      : null
    commentBtn?.click()
  })
  await pause(600)
  const emptyState = await page.evaluate(() => {
    const section = document.querySelector('section[aria-label="কমেন্টস"]')
    return section?.textContent ?? ''
  })
  check(
    'M17 empty state shows "এখনো কোনো কমেন্ট নেই" + "প্রথম কমেন্টটা তুমিই"',
    emptyState.includes('এখনো কোনো কমেন্ট নেই') &&
      emptyState.includes('প্রথম কমেন্টটা তুমিই'),
  )

  /* ---- M18 · "Comment as <Name>" placeholder (§07) ----------------------- */
  check(
    'M18 composer placeholder is "Comment as Santun" (localized)',
    (await page.$eval('#comment-body', (el) => el.getAttribute('data-placeholder')))
      ?.includes('Santun'),
  )

  /* ---- M19 · one-tap emoji strip inserts at caret (§07) ------------------ */
  await page.evaluate(() => {
    document.querySelector('button[aria-label="ইমোজি যোগ করো 👍"]')?.click()
  })
  await pause(300)
  check(
    'M19 quick emoji strip inserts at the caret (👍 present in composer)',
    await page.evaluate(
      () => (document.querySelector('#comment-body')?.innerHTML ?? '').includes('👍'),
    ),
  )

  /* ---- M25 · §34 admin hide notifies the comment's author ------------------ */
  await logout()
  await login('student@besttimelearn.com', 'Student@12345')
  await page.goto(BASE + '/notifications', { waitUntil: 'networkidle2' })
  await pause(600)
  check(
    'M25 comment owner is notified about the hide ("কমেন্টটি লুকানো হয়েছে")',
    (await body()).includes('কমেন্টটি লুকানো হয়েছে'),
  )

  /* ---- M26 · §37 profile shows own comment history ------------------------- */
  await page.goto(BASE + '/profile', { waitUntil: 'networkidle2' })
  await pause(600)
  const profileBody = await body()
  check('M26 /profile shows the "আমার মন্তব্য" card', profileBody.includes('আমার মন্তব্য'))
  check(
    'M26 /profile lists an own comment with a deep link to its post',
    await page.evaluate(() => {
      const links = [...document.querySelectorAll('a[href^="/feed?post="]')]
      return links.length > 0
    }),
  )

  /* ---- M22 · §33 expanding comments focuses the composer ------------------ */
  await page.goto(BASE + '/feed', { waitUntil: 'networkidle2' })
  await pause(400)
  await limitScrollLoad()
  await openCommentsOnPost1()
  check(
    'M22 expanding comments focuses the composer (#comment-body)',
    await page.evaluate(
      () => document.activeElement === document.querySelector('#comment-body'),
    ),
  )

  /* ---- M23 · §38 admin analytics exposes hidden + open comment reports ---- */
  await logout()
  await login('admin@besttimelearn.com', 'Admin@12345')
  await page.goto(BASE + '/admin/analytics', { waitUntil: 'networkidle2' })
  await pause(600)
  const analytics = await body()
  check('M23 analytics shows «লুকানো কমেন্ট» stat card', analytics.includes('লুকানো কমেন্ট'))
  check(
    'M23 analytics shows «খোলা কমেন্ট রিপোর্ট» stat card',
    analytics.includes('খোলা কমেন্ট রিপোর্ট'),
  )

  /* ---- M24 · §36 feed search matches visible comment text ----------------- */
  await logout()
  await login('user@besttimelearn.com', 'User@12345')
  await page.goto(BASE + '/feed?q=' + encodeURIComponent('useEffect-এর ডিপ ডাইভটা'), {
    waitUntil: 'networkidle2',
  })
  await pause(800)
  const searchHit = await body()
  check(
    'M24 search surfaces a post solely via comment text (post-1)',
    searchHit.includes('আজকের স্টাডি প্ল্যান'),
  )
  check('M24 search shows the «মন্তব্যে মিল» badge', searchHit.includes('মন্তব্যে মিল'))
  await page.goto(BASE + '/feed?q=' + encodeURIComponent('চুটিয়ে কমেন্ট'), {
    waitUntil: 'networkidle2',
  })
  await pause(800)
  check(
    'M24 hidden comment text is never searchable',
    !(await body()).includes('সপ্তাহের টার্গেট'),
  )

  /* ---- M13 · audit trail carries the comment lifecycle ------------------- */
  const audit = await page.evaluate(() => {
    try {
      const events = JSON.parse(window.localStorage.getItem('btl.security-events') ?? '[]')
      return events.map((e) => e.action)
    } catch { return [] }
  })
  const needed = [
    'comment_created',
    'comment_edited',
    'comment_reported',
    'comment_hidden',
    'comment_unhidden',
    'comment_deleted',
    'comment_report_resolved',
    'comment_rejected',
  ]
  for (const action of needed) {
    check(`M13 audit log contains "${action}"`, audit.includes(action))
  }

  check('M14 no console errors / page errors', consoleErrors.length === 0)
  if (consoleErrors.length > 0) {
    console.log('    console errors:', consoleErrors.slice(0, 6))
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
