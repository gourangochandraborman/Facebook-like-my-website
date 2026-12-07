import type {
  Comment,
  CommentReactionRecord,
  CommentReport,
  CommentStatus,
  DeletionRequest,
  Notification,
  PlatformSettings,
  Post,
  PostReport,
  PostViewRecord,
  ReactionKind,
  ReactionRecord,
  RegistrationRequest,
  SecurityEvent,
  User,
} from '@/types'
import { readStorage, writeStorage } from '@/lib/storage'
import { createSalt, hashPassword } from '@/lib/hash'
import { SPEC_CATEGORIES } from '@/lib/taxonomy'
import { sanitizeRichHtml, htmlToPlainText } from '@/lib/sanitize'
import { canSeePost, type VisibilityContext } from '@/lib/visibility'
import { canPostInCategory } from '@/lib/category-access'
import { canModerateReactions, canReactWithRole } from '@/lib/reaction-permissions'
import { rateLimitStatus, recordRateLimit } from '@/lib/rate-limit'
import { REACTION_KINDS } from '@/types'
import { SECURITY_EVENTS_CHANGED_EVENT } from '@/lib/activity-defs'

export interface DemoAccount extends User {
  passwordHash: string
  passwordSalt: string
}

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()
const minutesAgo = (m: number) =>
  new Date(Date.now() - m * 60_000).toISOString()
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString()

/** Public demo credentials (also shown on the login screen). */
export const DEMO_CREDENTIALS = [
  {
    label: 'Admin',
    name: 'BTL Connect Admin',
    email: 'admin@besttimelearn.com',
    password: 'Admin@12345',
    role: 'admin' as const,
    phone: '+8801700000000',
  },
  {
    label: 'Paid Student',
    name: 'Santun Ray',
    email: 'student@besttimelearn.com',
    password: 'Student@12345',
    role: 'paid_student' as const,
    phone: '+8801711111111',
    nidNumber: '1990123456789',
    applicantKind: 'btldit_student' as const,
    batchName: 'Batch 1',
  },
  {
    label: 'User',
    name: 'anyUser (Public)',
    email: 'user@besttimelearn.com',
    password: 'User@12345',
    role: 'user' as const,
    phone: '+8801722222222',
    applicantKind: 'external' as const,
  },
]

const SEED_REQUESTS: RegistrationRequest[] = [
  {
    id: 'req-1001',
    name: 'Tanvir Hasan',
    email: 'tanvir.hasan@example.com',
    phone: '+8801733333333',
    nidNumber: '1998123456789',
    passportFileName: 'tanvir-passport.jpg',
    videoFileName: 'tanvir-intro-30s.mp4',
    message: 'আমি ফুল-স্ট্যাক ডেভেলপমেন্ট শিখতে চাই।',
    status: 'pending',
    createdAt: minutesAgo(95),
    docType: 'nid',
    nidFrontFileName: 'tanvir-nid-front.jpg',
    nidBackFileName: 'tanvir-nid-back.jpg',
    videoDurationSeconds: 27,
    consentAt: minutesAgo(96),
    reviewState: 'pending',
    applicantKind: 'btldit_student',
    batchName: 'Batch 1',
  },
  {
    id: 'req-1002',
    name: 'Sadia Islam',
    email: 'sadia.islam@example.com',
    phone: '+8801744444444',
    nidNumber: '2001123456780',
    passportFileName: 'sadia-passport.png',
    videoFileName: 'sadia-verification.mp4',
    message: 'ডেইলি স্টাডি প্ল্যান শেয়ার করতে চাই।',
    status: 'pending',
    createdAt: minutesAgo(320),
    docType: 'passport',
    videoDurationSeconds: 24,
    consentAt: minutesAgo(321),
    reviewState: 'pending',
    applicantKind: 'btldit_student',
    batchName: 'Batch 2',
  },
  {
    id: 'req-1003',
    name: 'Mehedi Hasan',
    email: 'mehedi.hasan@example.com',
    phone: '+8801755555555',
    nidNumber: '1996123456781',
    passportFileName: 'mehedi-nid.jpg',
    videoFileName: 'mehedi-intro.mp4',
    message: 'কমিউনিটিতে নিজের প্রোগ্রেস শেয়ার করতে চাই।',
    status: 'approved',
    createdAt: daysAgo(4),
    docType: 'nid',
    nidFrontFileName: 'mehedi-nid-front.jpg',
    nidBackFileName: 'mehedi-nid-back.jpg',
    videoDurationSeconds: 29,
    consentAt: daysAgo(4),
    reviewState: 'approved',
    reviewedBy: 'BTL Connect Admin',
    reviewedAt: daysAgo(3),
    reviewNote: 'ছবি, NID নম্বর ও ভিডিওর মুখ মিলে গেছে।',
    applicantKind: 'btldit_team',
    teamRole: 'mentor',
  },
  {
    id: 'req-1004',
    name: 'Farhana Akter',
    email: 'farhana.akter@example.com',
    phone: '+8801766666666',
    nidNumber: '1999123456782',
    passportFileName: 'farhana-passport.jpg',
    videoFileName: 'farhana-video.mp4',
    message: 'ডিজাইন শিখতে চাই।',
    status: 'rejected',
    createdAt: daysAgo(6),
    docType: 'passport',
    videoDurationSeconds: 31,
    consentAt: daysAgo(6),
    reviewState: 'rejected',
    reviewedBy: 'BTL Connect Admin',
    reviewedAt: daysAgo(5),
    reviewNote: 'পাসপোর্টের ছবি ঝাপসা এবং ভিডিও ৩০ সেকেন্ডের বেশি ছিল।',
  },
  {
    id: 'req-1005',
    name: 'Jahid Hossain',
    email: 'jahid.hossain@example.com',
    phone: '+8801777777777',
    nidNumber: '1997123456783',
    passportFileName: 'jahid-nid.jpg',
    videoFileName: 'jahid-video.mp4',
    message: 'প্রতিদিনের স্টাডি প্ল্যান ট্র্যাক করতে চাই।',
    status: 'pending',
    createdAt: daysAgo(2),
    docType: 'nid',
    nidFrontFileName: 'jahid-nid-front.jpg',
    nidBackFileName: 'jahid-nid-back.jpg',
    videoDurationSeconds: 18,
    consentAt: daysAgo(2),
    reviewState: 'resubmission',
    reviewedBy: 'BTL Connect Admin',
    reviewedAt: daysAgo(1),
    reviewNote: 'ভিডিওতে মুখ স্পষ্ট নয় — অনুগ্রহ করে ভালো আলোতে আবার ভিডিও দিন।',
    applicantKind: 'external',
  },
  {
    id: 'req-1006',
    name: 'Sumaiya Chowdhury',
    email: 'sumaiya.chowdhury@example.com',
    phone: '+8801788888888',
    nidNumber: '2002123456784',
    passportFileName: 'sumaiya-nid.jpg',
    videoFileName: 'sumaiya-intro.mp4',
    message: 'কোর্সের স্টাডি নোট শেয়ার করতে চাই।',
    status: 'pending',
    createdAt: minutesAgo(1400),
    docType: 'nid',
    nidFrontFileName: 'sumaiya-nid-front.jpg',
    nidBackFileName: 'sumaiya-nid-back.jpg',
    videoDurationSeconds: 30,
    consentAt: minutesAgo(1401),
    reviewState: 'pending',
    applicantKind: 'btldit_student',
    batchName: 'Batch 1',
  },
]

const SEED_SECURITY_EVENTS: SecurityEvent[] = [
  {
    id: 'evt-1001',
    action: 'set_registration_open',
    detail: 'Registration gate opened for public applications.',
    actorName: 'BTL Connect Admin',
    tone: 'success',
    createdAt: daysAgo(7),
  },
  {
    id: 'evt-1002',
    action: 'approve_registration',
    detail: 'Identity documents and 30-second video verified.',
    actorName: 'BTL Connect Admin',
    targetId: 'req-1003',
    targetName: 'Mehedi Hasan',
    tone: 'success',
    createdAt: daysAgo(3),
  },
  {
    id: 'evt-1003',
    action: 'reject_registration',
    detail: 'Passport image unreadable; video exceeded 30 seconds.',
    actorName: 'BTL Connect Admin',
    targetId: 'req-1004',
    targetName: 'Farhana Akter',
    tone: 'danger',
    createdAt: daysAgo(5),
  },
  {
    id: 'evt-1004',
    action: 'request_resubmission',
    detail: 'Requested a clearer identity video in better lighting.',
    actorName: 'BTL Connect Admin',
    targetId: 'req-1005',
    targetName: 'Jahid Hossain',
    tone: 'warning',
    createdAt: daysAgo(1),
  },
  {
    id: 'evt-1005',
    action: 'registration_submitted',
    detail: 'New application received and queued for manual review.',
    actorName: 'System',
    targetId: 'req-1006',
    targetName: 'Sumaiya Chowdhury',
    tone: 'info',
    createdAt: minutesAgo(1400),
  },
  {
    id: 'evt-1006',
    action: 'deletion_requested',
    detail: 'Account deletion requested and queued for Trust-Draft review.',
    actorName: 'anyUser (Public)',
    targetId: 'usr-learner',
    targetName: 'anyUser (Public)',
    tone: 'warning',
    createdAt: daysAgo(1),
  },
  {
    id: 'evt-1007',
    action: 'deletion_rejected',
    detail:
      'Deletion rejected; member was asked to confirm account ownership first.',
    actorName: 'BTL Connect Admin',
    targetId: 'usr-student',
    targetName: 'Santun Ray',
    tone: 'info',
    createdAt: daysAgo(8),
  },
]

/** Encoded inline SVG demo images (real render path — PostCard gallery + lightbox). */
const demoSvg = (viewBox: string, body: string): string =>
  'data:image/svg+xml;utf8,' +
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${viewBox}'>${body}</svg>`
    .replace(/%/g, '%25')
    .replace(/#/g, '%23')
    .replace(/</g, '%3C')
    .replace(/>/g, '%3E')
    .replace(/\s+/g, '%20')

const IMG_REACT_ATOM = demoSvg(
  '0 0 640 400',
  `<rect width='100%' height='100%' fill='#0e2f3d'/><g stroke='#67e8f9' stroke-width='6' fill='none'><ellipse cx='320' cy='180' rx='78' ry='28'/><ellipse cx='320' cy='180' rx='78' ry='28' transform='rotate(60 320 180)'/><ellipse cx='320' cy='180' rx='78' ry='28' transform='rotate(120 320 180)'/></g><circle cx='320' cy='180' r='17' fill='#67e8f9'/><text x='320' y='336' fill='white' font-family='sans-serif' font-size='30' text-anchor='middle'>React — Reconciliation</text>`,
)
const IMG_KANBAN = demoSvg(
  '0 0 640 400',
  `<rect width='100%' height='100%' fill='#18171a'/><text x='320' y='34' fill='white' font-family='sans-serif' font-size='22' text-anchor='middle'>Kanban — Day 42</text><g fill='#242526'><rect x='20' y='54' width='192' height='330' rx='10'/><rect x='224' y='54' width='192' height='330' rx='10'/><rect x='428' y='54' width='192' height='330' rx='10'/></g><text x='36' y='78' fill='#b0b3b8' font-family='sans-serif' font-size='16'>To Do</text><text x='240' y='78' fill='#b0b3b8' font-family='sans-serif' font-size='16'>Doing</text><text x='444' y='78' fill='#b0b3b8' font-family='sans-serif' font-size='16'>Done</text><g fill='#263951'><rect x='32' y='94' width='168' height='46' rx='6'/><rect x='32' y='150' width='168' height='46' rx='6'/></g><rect x='236' y='94' width='168' height='46' rx='6' fill='#3a3b3c'/><g fill='#1f3b26'><rect x='440' y='94' width='168' height='46' rx='6'/><rect x='440' y='150' width='168' height='46' rx='6'/></g>`,
)
const IMG_PBKDF = demoSvg(
  '0 0 640 360',
  `<rect width='100%' height='100%' fill='#1c1c1e' rx='14'/><rect width='100%' height='40' fill='#2c2c2e' rx='14'/><circle cx='24' cy='20' r='8' fill='#ff5f57'/><circle cx='48' cy='20' r='8' fill='#febc2e'/><circle cx='72' cy='20' r='8' fill='#28c840'/><text x='26' y='80' fill='#8be9fd' font-family='monospace' font-size='18'>$ npm run test:schema</text><text x='26' y='112' fill='#e4e6eb' font-family='monospace' font-size='17'>✓ 16/16 PASS — posts, RLS, triggers</text><text x='26' y='146' fill='#8be9fd' font-family='monospace' font-size='18'>$ npm run verify:sql</text><text x='26' y='180' fill='#00ff88' font-family='monospace' font-size='17'>✓ migration OK — 11 tables, 34 policies</text>`,
)

const SEED_POSTS: Post[] = [
  {
    id: 'post-1',
    authorId: 'usr-student',
    authorName: 'Santun Ray',
    authorRole: 'paid_student',
    title: 'আজকের স্টাডি প্ল্যান — Day 42',
    body: 'React-এর reconciliation নিয়ে ২ ঘণ্টা পড়লাম, তারপর ছোট একটা kanban board বানালাম। আগামীকাল useEffect-এর dependency array নিয়ে ডিপ ডাইভ দেবো।',
    visibility: 'public',
    createdAt: minutesAgo(48),
    likeCount: 0,
    commentCount: 0,
    tags: ['React', 'DailyPlan'],
    category: 'React',
    isFeatured: true,
    imageUrls: [IMG_REACT_ATOM, IMG_KANBAN],
  },
  {
    id: 'post-2',
    authorId: 'usr-learner',
    authorName: 'anyUser (Public)',
    authorRole: 'user',
    title: 'সপ্তাহের টার্গেট',
    body: 'এই সপ্তাহে ৩টা প্রজেক্ট রিভিউ শেষ করবো এবং ৫টা প্র্যাকটিস প্রবলেম সলভ করবো। নিজের জন্য ছোট ছোট রিওয়ার্ডও ঠিক করেছি।',
    visibility: 'private',
    createdAt: minutesAgo(180),
    likeCount: 0,
    commentCount: 0,
    tags: ['WeeklyGoal'],
    category: 'Planning',
  },
  {
    id: 'post-3',
    authorId: 'usr-admin',
    authorName: 'BTL Connect Admin',
    authorRole: 'admin',
    title: 'নতুন ফিচার: Rich Text Editor',
    body: 'আগামী সপ্তাহে Feed-এ Blog-style editor চালু হচ্ছে। Heading, list, quote, code block — সব সাপোর্ট করবে। ফিডব্যাক জানাতে ভুলো না।',
    visibility: 'public',
    createdAt: daysAgo(1),
    likeCount: 0,
    commentCount: 0,
    tags: ['Announcement'],
    category: 'Announcements',
    isPinned: true,
    attachments: [
      { name: 'editor-release-notes.pdf', size: 248_000, mimeType: 'application/pdf' },
    ],
  },
  {
    id: 'post-4',
    authorId: 'usr-student',
    authorName: 'Santun Ray',
    authorRole: 'paid_student',
    title: 'PBKDF2 সল্ট বাগ — আজকের ডিবাগ রিপোর্ট',
    body: 'প্রতিটা ইউজারের আলাদা র‍্যান্ডম সল্ট রাখলে ব্রুট-ফোর্স অনেক কঠিন হয়। আজ টেস্টে দুইটা আইডেন্টিটি ডক দিয়ে যাচাই করলাম — টেস্ট পাস।',
    visibility: 'public',
    createdAt: minutesAgo(90),
    likeCount: 0,
    commentCount: 0,
    tags: ['Security', 'PBKDF2'],
    category: 'Security',
    imageUrls: [IMG_PBKDF],
  },
  {
    id: 'post-5',
    authorId: 'usr-learner',
    authorName: 'anyUser (Public)',
    authorRole: 'user',
    title: '৫৬ প্র্যাকটিস প্রবলেম — আজকের রিডিং সেশন',
    body: 'ডায়নামিক প্রোগ্রামিং নিয়ে ২ ঘণ্টা পড়লাম। Knapsack সমস্যাটা শেষ পর্যন্ত বুঝতে পারলাম। কনফেটিস জেতা নেই, কিন্তু বুঝছি মনে হইলো।',
    visibility: 'public',
    createdAt: hoursAgo(5),
    likeCount: 0,
    commentCount: 0,
    tags: ['Study', 'DP'],
    category: 'Dynamic Programming',
    isArchived: true,
  },
  {
    id: 'post-6',
    authorId: 'usr-admin',
    authorName: 'BTL Connect Admin',
    authorRole: 'admin',
    title: 'কমিউনিটি গাইডলাইন — নতুন আপডেট',
    body: 'সবাই গঠনমূলক কমেন্ট করবে। অন্যের প্রগ্রেস নিয়ে টিট করার সময় না দিয়ে সাহায্য করার দিকে মন দাও। কোনো সমস্যা হলে রিপোর্ট করো।',
    visibility: 'public',
    createdAt: hoursAgo(26),
    likeCount: 0,
    commentCount: 0,
    tags: ['Community'],
    category: 'Community',
    isPinned: true,
  },
  {
    id: 'post-7',
    authorId: 'usr-student',
    authorName: 'Santun Ray',
    authorRole: 'paid_student',
    title: 'ব্যক্তিগত টার্গেট ২০২৬ — প্রজেক্ট ট্র্যাকার',
    body: 'এই বছর ৩টা কেস স্টাডি + ১টা ওপেন-সোর্স কন্ট্রিবিউশন — শুধু আমার জন্য, কিন্তু কমিট করলাম। মনের ভেতর রাখলে পারব না।',
    visibility: 'private',
    createdAt: daysAgo(1),
    likeCount: 0,
    commentCount: 0,
    tags: ['PersonalGoal'],
  },
  {
    id: 'post-8',
    authorId: 'usr-learner',
    authorName: 'anyUser (Public)',
    authorRole: 'user',
    title: 'আজকের রিডিং টেবিল — ট্র্যাকিং শুরু',
    body: 'প্রতিদিন ২৫ মিনিট পড়ার ট্র্যাকার শুরু করলাম। এই সপ্তাহের রিপো: ৫/৭ দিন ধরা গেছে।',
    visibility: 'public',
    createdAt: hoursAgo(9),
    likeCount: 0,
    commentCount: 0,
    tags: ['Habit'],
  },
  {
    id: 'post-9',
    authorId: 'usr-admin',
    authorName: 'BTL Connect Admin',
    authorRole: 'admin',
    title: 'অ্যাডমিন নোটিশ: মাসিক রিপোর্ট ক্লিনআপ',
    body: 'মাত্র রিভিউতে সময় বসানো রিপোর্টগুলো ট্রিয়েজ করা হবে। ব্যবহারকারীর রিপোর্ট ছাড়া কোনো অ্যাডমিন-শুধু পোস্ট বাইরে যাবে না — এটা শুধু অ্যাডমিনদের জন্য।',
    visibility: 'admin_only',
    createdAt: hoursAgo(30),
    likeCount: 0,
    commentCount: 0,
    tags: ['AdminOnly'],
    category: 'Announcements',
  },
  {
    id: 'post-10',
    authorId: 'usr-admin',
    authorName: 'BTL Connect Admin',
    authorRole: 'admin',
    title: 'পেইড স্টুডেন্টদের জন্য: React সিরিজ ওয়ার্কশপ',
    body: 'আগামী শনিবার রাত ১০টায় লাইভ সেশন — পেইড স্টুডেন্টদের জন্য। হুক, RSC এবং hydration-এর খুঁটিনাটি নিয়ে কাজ করবো হাতে-কলমে।',
    visibility: 'paid_students',
    createdAt: hoursAgo(28),
    likeCount: 0,
    commentCount: 0,
    tags: ['Workshop'],
    category: 'React',
  },
  {
    id: 'post-11',
    authorId: 'usr-admin',
    authorName: 'BTL Connect Admin',
    authorRole: 'admin',
    title: 'আর অফিসিয়াল না — শুধু লিংক থাকলে দেখানো হবে',
    body: 'এটি একটি Unlisted পোস্ট। লিংক ছাড়া ফিডে বা সার্চে দেখা যাবে না। লিংকের মাধ্যমে শেয়ার করলে যে কেউ (user) দেখতে পারবে — যেমন এই পোস্টের কার্ডের ⋯ মেনু থেকে “লিংক কপি”।',
    visibility: 'unlisted',
    createdAt: hoursAgo(3),
    likeCount: 0,
    commentCount: 0,
    tags: ['Announcement'],
    category: 'Announcements',
  },
  {
    id: 'post-12',
    authorId: 'usr-admin',
    authorName: 'BTL Connect Admin',
    authorRole: 'admin',
    title: 'আগামী শুক্রবার: React hydration বোঝা কাঠমুক্তার মতো সহজ হবে',
    body: 'এটি একটি Scheduled পোস্ট — নির্ধারিত সময়ের আগে শুধু author ও admin দেখতে পাবে। নির্ধারিত সময় আসার পর স্বয়ংক্রিয়ভাবে ফিডে দেখা যাবে।',
    visibility: 'public',
    createdAt: hoursAgo(1),
    likeCount: 0,
    commentCount: 0,
    tags: ['Workshop'],
    category: 'React',
    scheduledAt: new Date(Date.now() + 6 * 3_600_000).toISOString(),
  },
  {
    id: 'post-13',
    authorId: 'usr-student',
    authorName: 'Santun Ray',
    authorRole: 'paid_student',
    title: 'আজকের focus session — শুধু আজকে লাইভে থাকবে',
    body: 'এটি একটি Temporary পোস্ট — মেয়াদ শেষের পরে ফিডে থাকবে না (author ও admin ব্যতীত)। আজকের ২ ঘণ্টা deep work-এর জন্য নিজের জন্য রেখেছি।',
    visibility: 'public',
    createdAt: minutesAgo(20),
    likeCount: 0,
    commentCount: 0,
    tags: ['Focus'],
    category: 'Daily Plan',
    expiresAt: new Date(Date.now() + 2 * 3_600_000).toISOString(),
  },
  {
    id: 'post-14',
    authorId: 'usr-admin',
    authorName: 'BTL Connect Admin',
    authorRole: 'admin',
    title: 'Nusrat-এর জন্য নির্দিষ্ট: Welcome Office Hours',
    body: 'এটি একটি Selected Users অডিয়েন্স — নির্দিষ্ট কয়েকজন ইউজারই কেবল দেখতে পারবে। (শিক্ষার্থী ও জেনারেল ইউজার — যাদের সিলেক্ট করা হয়েছে, শুধু তারা।)',
    visibility: 'selected_users',
    createdAt: minutesAgo(45),
    likeCount: 0,
    commentCount: 0,
    tags: ['Welcome'],
    category: 'Announcements',
    audienceUserIds: ['usr-learner'],
  },
]

const SEED_NOTIFICATIONS: Notification[] = [
  {
    id: 'ntf-1',
    title: 'রেজিস্ট্রেশন রিকোয়েস্ট',
    body: 'Tanvir Hasan অ্যাকাউন্ট খোলার জন্য আবেদন করেছে।',
    createdAt: minutesAgo(95),
    read: false,
    tone: 'warning',
    userId: 'usr-admin',
    type: 'system',
    priority: 'high',
  },
  {
    id: 'ntf-2',
    title: 'নতুন রিঅ্যাকশন',
    body: 'Santun Ray তোমার "সপ্তাহের টার্গেট" পোস্টে রিঅ্যাকশন দিয়েছে।',
    createdAt: minutesAgo(140),
    read: false,
    tone: 'info',
    userId: 'usr-learner',
    actorId: 'usr-student',
    targetId: 'post-2',
    type: 'reaction',
    priority: 'low',
  },
  {
    id: 'ntf-3',
    title: 'অ্যাকাউন্ট অ্যাপ্রুভড',
    body: 'আপনার পরিচয় যাচাই সম্পন্ন হয়েছে। এখন সব ফিচার ব্যবহার করতে পারবেন।',
    createdAt: daysAgo(2),
    read: true,
    tone: 'success',
    userId: 'usr-student',
    type: 'system',
    priority: 'critical',
  },
  {
    id: 'ntf-4',
    title: 'তোমার কমেন্টের উত্তর এসেছে',
    body: 'BTL Connect Admin তোমার কমেন্টের উত্তর দিয়েছে।',
    createdAt: minutesAgo(220),
    read: false,
    tone: 'info',
    userId: 'usr-student',
    actorId: 'usr-admin',
    targetId: 'post-1',
    type: 'reply',
    priority: 'normal',
  },
  {
    id: 'ntf-5',
    title: 'নতুন ঘোষণা',
    body: 'BTL Connect Admin: আগামী সপ্তাহে Feed-এ Blog-style editor চালু হচ্ছে।',
    createdAt: daysAgo(1),
    read: false,
    tone: 'info',
    userId: 'usr-learner',
    targetId: 'post-3',
    type: 'announcement',
    priority: 'normal',
  },
]

const SEED_REPORTS: PostReport[] = [
  {
    id: 'rpt-1001',
    postId: 'post-2',
    reportedBy: 'usr-student',
    reason: 'spam',
    detail: 'এই পোস্টে সন্দেহজনক লিংক আছে মনে হচ্ছে।',
    createdAt: hoursAgo(2),
  },
]

/** Generated SVG profile pictures — every account needs one; none is a stock photo of a real person. */
const AVATAR_COLORS: Record<string, string> = {
  admin: '#3b5998',
  paid_student: '#2f6f4f',
  user: '#7a3f8f',
}

function buildAvatarDataUrl(name: string, color: string): string {
  const initials =
    name
      .replace(/\(.*?\)/g, '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join('')
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 96'>` +
        `<rect width='96' height='96' fill='${color}'/>` +
        `<text x='48' y='61' font-family='system-ui, sans-serif' font-size='36' font-weight='700' fill='#ffffff' text-anchor='middle'>${initials}</text>` +
        `</svg>`,
    )
  )
}

async function buildSeedAccounts(): Promise<DemoAccount[]> {
  const ids: Record<string, string> = {
    admin: 'usr-admin',
    paid_student: 'usr-student',
    user: 'usr-learner',
  }

  return Promise.all(
    DEMO_CREDENTIALS.map(async (demo, index) => {
      const passwordSalt = createSalt()
      const passwordHash = await hashPassword(demo.password, passwordSalt)
      const isAdmin = demo.role === 'admin'
      return {
        id: ids[demo.role],
        name: demo.name,
        email: demo.email,
        phone: demo.phone,
        role: demo.role,
        status: 'approved' as const,
        nidNumber: demo.nidNumber,
        applicantKind: demo.applicantKind,
        batchName: demo.batchName,
        avatarUrl: buildAvatarDataUrl(demo.name, AVATAR_COLORS[demo.role] ?? '#3b5998'),
        passwordHash,
        passwordSalt,
        createdAt: daysAgo(isAdmin ? 120 : 40 - index * 10),
        approvedAt: daysAgo(isAdmin ? 120 : 39 - index * 10),
      }
    }),
  )
}

const SEED_KEY = 'seeded.v13'

function publicSnapshot(account: DemoAccount): User {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    phone: account.phone,
    role: account.role,
    status: account.status,
    avatarUrl: account.avatarUrl,
    nidNumber: account.nidNumber,
    passportFileName: account.passportFileName,
    videoFileName: account.videoFileName,
    createdAt: account.createdAt,
    approvedAt: account.approvedAt,
    reviewNote: account.reviewNote,
    applicantKind: account.applicantKind,
    batchName: account.batchName,
    teamRole: account.teamRole,
  }
}

function buildSeedDeletions(accounts: DemoAccount[]): DeletionRequest[] {
  const learner = accounts.find((account) => account.id === 'usr-learner')
  const student = accounts.find((account) => account.id === 'usr-student')
  const deletions: DeletionRequest[] = []

  if (learner) {
    deletions.push({
      id: 'del-1001',
      userId: learner.id,
      reason:
        'ব্যক্তিগত সময়ের অভাবে আর নিয়মিত ফিড ব্যবহার করতে পারছি না। নিজের অ্যাকাউন্ট ও পুরোনো পোস্ট মুছে ফেলতে চাই।',
      createdAt: daysAgo(1),
      status: 'pending',
      snapshot: publicSnapshot(learner),
    })
  }

  if (student) {
    deletions.push({
      id: 'del-1002',
      userId: student.id,
      reason: 'নতুন অ্যাকাউন্টে চলে যাচ্ছি, পুরোনো অ্যাকাউন্টটি বন্ধ করতে চাই।',
      createdAt: daysAgo(9),
      decidedAt: daysAgo(8),
      status: 'rejected',
      snapshot: publicSnapshot(student),
    })
  }

  return deletions
}

export async function seedStore(): Promise<void> {
  // One-time migration for browsers seeded before engagement-honesty: drop
  // every fabricated engagement row (v11/v12 seeds + any test leftovers).
  // No user-created data exists yet, so wiping engagement is safe and is the
  // ONLY way to get rid of phantom reactions on stale dev-server profiles.
  if (!readStorage<boolean>('engagement-clean.v1', false)) {
    writeStorage('reactions', [])
    writeStorage('comment-reactions', [])
    writeStorage('post-views', [])
    writeStorage('saved-comment-ids', [])
    // Persist hydration so caches reflect the wipe immediately.
    const posts = (readStorage<Post[]>('posts', []) ?? []).map((post) => ({
      ...post,
      reactionCounts: {},
      likeCount: 0,
      likedByMe: false,
      myReaction: null,
      commentCount: 0,
      viewCount: 0,
    }))
    writeStorage('posts', posts)
    const comments = (readStorage<Comment[]>('comments', []) ?? []).map((comment) => ({
      ...comment,
      reactionCounts: {},
      myReaction: null,
    }))
    writeStorage('comments', comments)
    writeStorage('engagement-clean.v1', true)
  }

  if (readStorage<boolean>(SEED_KEY, false)) return

  const accounts = await buildSeedAccounts()
  writeStorage('accounts', accounts)
  writeStorage('requests', SEED_REQUESTS)
  writeStorage('posts', SEED_POSTS)
  writeStorage('notifications', SEED_NOTIFICATIONS)
  writeStorage('deletions', buildSeedDeletions(accounts))
  writeStorage('security-events', SEED_SECURITY_EVENTS)
  writeStorage('reports', SEED_REPORTS)
  // Engagement starts at zero. Rows are written only by real user actions
  // (recordPostViews / setReaction / setCommentReaction) — nothing is
  // materialized or fabricated at boot.
  writeStorage(SEED_KEY, true)
}

export const accountStore = {
  list: () => readStorage<DemoAccount[]>('accounts', []),
  save: (accounts: DemoAccount[]) => writeStorage('accounts', accounts),
}

export const requestStore = {
  list: () => readStorage<RegistrationRequest[]>('requests', []),
  save: (requests: RegistrationRequest[]) => writeStorage('requests', requests),
}

/**
 * Attributed engagement stores — the ONLY source of truth for engagement.
 * Aggregates the UI shows (`Post.likeCount`, `reactionCounts`, `commentCount`,
 * `viewCount`, `Comment.reactionCounts`/`myReaction`) are derived from these
 * rows on read. All stores start EMPTY (`seeded.v13`, 2026-11-17); rows are
 * written only by real user actions — nothing fabricated exists in the demo.
 */
export const reactionStore = {
  list: () => readStorage<ReactionRecord[]>('reactions', []),
  save: (items: ReactionRecord[]) => writeStorage('reactions', items),
}

export const commentReactionStore = {
  list: () => readStorage<CommentReactionRecord[]>('comment-reactions', []),
  save: (items: CommentReactionRecord[]) => writeStorage('comment-reactions', items),
}

export const postViewStore = {
  list: () => readStorage<PostViewRecord[]>('post-views', []),
  save: (items: PostViewRecord[]) => writeStorage('post-views', items),
}

function aggregatePost(
  post: Post,
  reactionRows: ReactionRecord[],
  viewRows: PostViewRecord[],
  commentRows: Comment[],
): Post {
  // Mirror of the legacy `myReaction ← likedByMe` hydration (a like is a like).
  const myReaction =
    post.myReaction !== undefined
      ? post.myReaction
      : post.likedByMe
        ? 'like'
        : null
  const counts: Partial<Record<ReactionKind, number>> = {}
  let likeCount = 0
  for (const row of reactionRows) {
    if (row.postId !== post.id) continue
    counts[row.kind] = (counts[row.kind] ?? 0) + 1
    likeCount += 1
  }
  let viewCount = 0
  for (const row of viewRows) {
    if (row.postId === post.id) viewCount += 1
  }
  let commentCount = 0
  for (const comment of commentRows) {
    if (comment.postId === post.id) commentCount += 1
  }
  return {
    ...post,
    myReaction,
    likedByMe: myReaction !== null,
    reactionCounts: counts,
    likeCount,
    commentCount,
    viewCount,
  }
}

export const postStore = {
  list: () => {
    const reactionRows = reactionStore.list()
    const viewRows = postViewStore.list()
    const commentRows = commentStore.list().filter((comment) => !comment.deletedAt)
    return readStorage<Post[]>('posts', []).map((post) =>
      aggregatePost(post, reactionRows, viewRows, commentRows),
    )
  },
  save: (posts: Post[]) => writeStorage('posts', posts),
}

/**
 * Create a post and, when an admin publishes, broadcast an "Announcement"
 * notification to every other approved account (demo behaviour of spec §46 —
 * admin posts are treated as announcements).
 */
export function addPost(
  author: Pick<User, 'id' | 'name' | 'role'>,
  draft: Pick<
    Post,
    | 'title'
    | 'body'
    | 'visibility'
    | 'tags'
    | 'category'
    | 'imageUrls'
    | 'imageAlts'
    | 'attachments'
    | 'audienceUserIds'
    | 'scheduledAt'
    | 'expiresAt'
    | 'video'
  >,
): Post {
  // Category posting gate — 'Announcements' is admin-only (platform rule).
  if (!canPostInCategory(author.role, draft.category)) {
    throw new Error(
      'এই ক্যাটাগরিতে পোস্ট করার অনুমতি নেই। "Announcements" শুধু অ্যাডমিন পোস্ট করতে পারেন।',
    )
  }
  const pendingReview =
    getPlatformSettings().requirePostApproval && author.role !== 'admin'
  const post: Post = {
    id: `post-${crypto.randomUUID()}`,
    authorId: author.id,
    authorName: author.name,
    authorRole: author.role,
    title: draft.title.trim(),
    body: draft.body.trim(),
    visibility: draft.visibility,
    createdAt: new Date().toISOString(),
    likeCount: 0,
    commentCount: 0,
    tags: draft.tags,
    category: draft.category,
    imageUrls: draft.imageUrls,
    imageAlts: draft.imageAlts,
    attachments: draft.attachments,
    audienceUserIds: draft.audienceUserIds,
    scheduledAt: draft.scheduledAt,
    expiresAt: draft.expiresAt,
    ...(draft.video ? { video: draft.video } : {}),
    /** Pre-publication gate — sits in the review queue until an admin approves. */
    status: pendingReview ? 'pending' : undefined,
  }
  postStore.save([post, ...postStore.list()])

  // Activity log (07 Part 6 / spec §40, §43) — every publish, any role.
  const imageCount = post.imageUrls?.length ?? 0
  const attachmentCount = post.attachments?.length ?? 0
  const mediaNote =
    imageCount > 0 || attachmentCount > 0
      ? ` · ${[
          imageCount > 0 ? `${imageCount}টি ছবি` : null,
          attachmentCount > 0 ? `${attachmentCount}টি ফাইল` : null,
        ]
          .filter(Boolean)
          .join(' · ')}`
      : ''
  logSecurityEvent({
    action: 'post_created',
    detail: `post ${post.id}${mediaNote} · visibility: ${post.visibility}`,
    actorId: author.id,
    actorName: author.name,
    tone: 'info',
    targetId: post.id,
    targetName: post.title,
  })
  if (author.role === 'admin' && getPlatformSettings().announcementBroadcast) {
    const audience = accountStore
      .list()
      .filter(
        (account) =>
          account.status === 'approved' &&
          account.id !== author.id &&
          notificationPreferencesStore.list(account.id).announcement,
      )
    const createdAt = new Date().toISOString()
    const announcements: Notification[] = audience.map((account) => ({
      id: `ntf-${crypto.randomUUID()}`,
      title: 'নতুন ঘোষণা',
      body: `${author.name}: ${post.title}`,
      createdAt,
      read: false,
      tone: 'info' as const,
      userId: account.id,
      targetId: post.id,
      type: 'announcement' as const,
      priority: 'normal' as const,
    }))
    if (announcements.length > 0) {
      notificationStore.save([...announcements, ...notificationStore.list()])
    }
  }

  return post
}

export const commentStore = {
  list: (): Comment[] => {
    // Derive reaction caches from the attributed rows — nothing fabricated.
    const rows = commentReactionStore.list()
    const countsByComment = new Map<string, Partial<Record<ReactionKind, number>>>()
    for (const row of rows) {
      const counts = countsByComment.get(row.commentId) ?? {}
      counts[row.kind] = (counts[row.kind] ?? 0) + 1
      countsByComment.set(row.commentId, counts)
    }
    return readStorage<Comment[]>('comments', []).map((comment) => ({
      ...comment,
      reactionCounts: countsByComment.get(comment.id) ?? {},
      // `myReaction` lives on the comment for the CURRENT user (set by
      // `setCommentReaction`); seeds don't set it.
      myReaction: comment.myReaction ?? null,
    }))
  },
  save: (items: Comment[]) => writeStorage('comments', items),
}

export const savedCommentStore = {
  list: () => readStorage<string[]>('saved-comment-ids', []),
  save: (ids: string[]) => writeStorage('saved-comment-ids', ids),
}

export const savedPostStore = {
  list: () => readStorage<string[]>('saved-post-ids', []),
  save: (ids: string[]) => writeStorage('saved-post-ids', ids),
}

export const reportStore = {
  list: () => readStorage<PostReport[]>('reports', []),
  save: (items: PostReport[]) => writeStorage('reports', items),
}

export const hiddenPostStore = {
  list: () => readStorage<string[]>('hidden-post-ids', []),
  save: (ids: string[]) => writeStorage('hidden-post-ids', ids),
}

export function toggleHiddenPost(postId: string): boolean {
  const ids = hiddenPostStore.list()
  const next = ids.includes(postId)
    ? ids.filter((id) => id !== postId)
    : [postId, ...ids]
  hiddenPostStore.save(next)
  return next.includes(postId)
}

export function addReport(
  postId: string,
  reportedBy: string,
  reason: PostReport['reason'],
  detail?: string,
): PostReport {
  const report: PostReport = {
    id: `rpt-${crypto.randomUUID()}`,
    postId,
    reportedBy,
    reason,
    detail: detail?.trim() || undefined,
    createdAt: new Date().toISOString(),
  }
  reportStore.save([report, ...reportStore.list()])
  return report
}

/** Legacy reports (seed / pre-v1.7.0) carry no status — treat as open. */
export function isReportOpen(report: PostReport): boolean {
  return (report.status ?? 'open') === 'open'
}

export function openReportCount(): number {
  return reportStore.list().filter(isReportOpen).length
}

export function assignReport(
  reportId: string,
  reportKind: 'post' | 'comment',
  assigneeUserId: string,
  assigneeName: string,
  actor: Pick<User, 'id' | 'name' | 'role'>,
): void {
  if (actor.role !== 'admin') return
  const now = new Date().toISOString()
  if (reportKind === 'post') {
    reportStore.save(
      reportStore.list().map((report) =>
        report.id === reportId ? { ...report, assignedTo: assigneeUserId, assignedAt: now } : report,
      ),
    )
  } else {
    commentReportStore.save(
      commentReportStore.list().map((report) =>
        report.id === reportId ? { ...report, assignedTo: assigneeUserId, assignedAt: now } : report,
      ),
    )
  }
  notificationStore.save([
    {
      id: `ntf-${crypto.randomUUID()}`,
      title: 'রিপোর্ট অ্যাসাইন করা হয়েছে',
      body: `${actor.name} আপনাকে একটি রিপোর্ট (${reportKind}) অ্যাসাইন করেছেন। রিপোর্ট কিউ দেখুন।`,
      createdAt: now,
      read: false,
      tone: 'warning',
      userId: assigneeUserId,
      targetId: reportId,
      type: 'moderation',
      priority: 'high',
      actorId: actor.id,
    },
    ...notificationStore.list(),
  ])
  logSecurityEvent({
    action: 'report_assigned',
    detail: `${reportKind} report ${reportId} assigned to ${assigneeName}`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'info',
    targetId: reportId,
  })
}

export function resolveReport(
  reportId: string,
  decision: 'resolved' | 'dismissed',
  actor: Pick<User, 'id' | 'name'>,
  note: string,
): PostReport | null {
  const items = reportStore.list()
  const target = items.find((report) => report.id === reportId)
  if (!target) return null
  const updated: PostReport = {
    ...target,
    status: decision,
    resolvedAt: new Date().toISOString(),
    resolvedBy: actor.name,
    resolutionNote: note.trim() || undefined,
  }
  reportStore.save(items.map((report) => (report.id === reportId ? updated : report)))
  logSecurityEvent({
    action: decision === 'resolved' ? 'report_resolved' : 'report_dismissed',
    detail: `${target.postId} · ${target.reason}${
      updated.resolutionNote ? ` — ${updated.resolutionNote.slice(0, 140)}` : ''
    }`,
    actorId: actor.id,
    actorName: actor.name,
    tone: decision === 'resolved' ? 'warning' : 'info',
    targetId: target.postId,
  })
  return updated
}

function bumpCommentCount(postId: string, delta: number): void {
  const next = postStore.list().map((post) =>
    post.id === postId
      ? { ...post, commentCount: Math.max(0, post.commentCount + delta) }
      : post,
  )
  postStore.save(next)
}

export type SetReactionOutcome = 'added' | 'changed' | 'removed' | 'unchanged'

export type SetReactionResult =
  | { ok: true; post: Post; outcome: SetReactionOutcome }
  | { ok: false; error: string }

/**
 * Part 2 (spec §10–12, §16, §28–31) — single entry point for the whole
 * Reaction lifecycle: Add / Change / Remove (toggling the same kind off).
 * Enforced at the store boundary, never the UI:
 *  - visibility gate (`canSeePost`) — same rule as comments
 *  - §29 rate limit — 30 reaction changes / minute / user
 *  - counter integrity — only this function may move `likeCount`/counts
 *  - audit — `reaction_added` / `reaction_changed` / `reaction_removed`
 *  - §34 notification — post author on a fresh reaction (never self),
 *    respecting the `reactionNotifications` platform toggle
 */
export function setReaction(
  postId: string,
  kind: ReactionKind | null,
  author: Pick<User, 'id' | 'name' | 'role'>,
): SetReactionResult {
  const posts = postStore.list()
  const target = posts.find((post) => post.id === postId)
  if (!target) return { ok: false, error: 'পোস্টটি পাওয়া যায়নি।' }
  if (target.deletedAt) {
    return { ok: false, error: 'এই পোস্টে রিঅ্যাকশন করা যাবে না।' }
  }

  // §18/§24 — role matrix gate: spec order is Authentication → Role → Visibility.
  // Fail closed; a blocked attempt is auditable.
  if (!canReactWithRole(author.role)) {
    logSecurityEvent({
      action: 'reaction_blocked',
      detail: `role ${String(author.role)} tried to react on post ${postId}`,
      actorId: author.id,
      actorName: author.name,
      tone: 'danger',
      targetId: postId,
    })
    return { ok: false, error: 'এই কাজে তোমার অনুমতি নেই।' }
  }

  const ctx: VisibilityContext = {
    user: { id: author.id, role: author.role } as User,
    isAdmin: author.role === 'admin',
  }
  if (!canSeePost(target, ctx)) {
    return { ok: false, error: 'এই পোস্টটি তোমার জন্য দৃশ্যমান নয়।' }
  }

  const limit = rateLimitStatus('reactionSet', author.id)
  if (!limit.allowed) {
    logSecurityEvent({
      action: 'reaction_blocked',
      detail: `rate-limited reacting to post ${postId}`,
      actorId: author.id,
      actorName: author.name,
      tone: 'warning',
      targetId: postId,
    })
    return {
      ok: false,
      error: `একটু থেমো — এক মিনিটে অনেক রিঅ্যাকশন দিচ্ছো। ${limit.retryAfterSeconds} সেকেন্ড পরে আবার চেষ্টা করো।`,
    }
  }

  const current = target.myReaction ?? null
  // Picking the currently-active reaction toggles it off (Like-button parity).
  const next = kind === current ? null : kind
  const outcome: SetReactionOutcome =
    next === null ? (current === null ? 'unchanged' : 'removed') : current === null ? 'added' : 'changed'
  if (outcome === 'unchanged') return { ok: true, post: target, outcome }

  // Attributed rows are the single source of truth. One active row per
  // (post, caller) is a HARD invariant, enforced here rather than trusted:
  // ADD/CHANGE drops EVERY row the caller has on this post, then inserts the
  // new one. REMOVE drops ALL of the caller's rows — never leaving a
  // "fan" of stale rows behind, no matter what the stored state looked like.
  let rows = reactionStore.list()
  rows = rows.filter(
    (row) => !(row.postId === postId && row.userId === author.id),
  )
  if (next !== null) {
    rows.push({
      id: `rx-${crypto.randomUUID()}`,
      postId,
      userId: author.id,
      userName: author.name,
      userRole: author.role,
      kind: next,
      createdAt: new Date().toISOString(),
    })
  }
  reactionStore.save(rows)
  const postRows = rows.filter((row) => row.postId === postId)
  const counts: Partial<Record<ReactionKind, number>> = {}
  for (const row of postRows) counts[row.kind] = (counts[row.kind] ?? 0) + 1
  const likeCount = postRows.length

  const updated: Post = {
    ...target,
    myReaction: next,
    likedByMe: next !== null,
    reactionCounts: counts,
    likeCount,
  }
  postStore.save(posts.map((post) => (post.id === postId ? updated : post)))
  recordRateLimit('reactionSet', author.id)

  logSecurityEvent({
    action:
      outcome === 'added'
        ? 'reaction_added'
        : outcome === 'changed'
          ? 'reaction_changed'
          : 'reaction_removed',
    detail: `${current ?? 'none'} → ${next ?? 'none'} on post ${postId}`,
    actorId: author.id,
    actorName: author.name,
    tone: 'info',
    targetId: postId,
    targetName: target.title,
  })

  if (
    outcome === 'added' &&
    target.authorId !== author.id &&
    getPlatformSettings().reactionNotifications
  ) {
    // §34 — "same actor, same post, same type" stays silent even if the
    // reaction was removed and re-added (idempotent, no duplicates).
    const duplicate = notificationStore.list().some(
      (item) =>
        item.userId === target.authorId &&
        item.targetId === postId &&
        item.actorId === author.id &&
        item.type === 'reaction',
    )
    if (!duplicate && notificationPreferencesStore.list(target.authorId).reaction) {
      notificationStore.save([
        {
          id: `ntf-${crypto.randomUUID()}`,
          title: 'নতুন রিঅ্যাকশন',
          body: `${author.name} তোমার "${target.title}" পোস্টে রিঅ্যাকশন দিয়েছে।`,
          createdAt: new Date().toISOString(),
          read: false,
          tone: 'info',
          userId: target.authorId,
          targetId: postId,
          actorId: author.id,
          type: 'reaction',
          priority: 'low',
        },
        ...notificationStore.list(),
      ])
    }
  }

  return { ok: true, post: updated, outcome }
}

// ── Part 3 — Permissions & Visibility (spec §17–24) ─────────────────────────

export interface ReactionStats {
  /** Non-deleted posts carrying at least one reaction. */
  postsWithReactions: number
  /** Sum of every reaction kind across all non-deleted posts. */
  totalReactions: number
  /** Per-kind totals across the platform, most-used first. */
  distribution: Array<{ kind: ReactionKind; count: number }>
  /** Up to 10 most-reacted non-deleted posts, descending. */
  topPosts: Array<{
    id: string
    title: string
    authorName: string
    authorId: string
    visibility: Post['visibility']
    likeCount: number
    reactionCounts: Partial<Record<ReactionKind, number>>
  }>
}

/**
 * Part 3 (spec §18/§20 — View Reaction Statistics) — aggregate, privacy-safe
 * statistics. §23: counts only — WHO reacted is never returned (the demo
 * does not store per-user reaction rows at all, so there is nothing to
 * leak). Deleted posts are excluded from every number. Callers may pass a
 * snapshot of posts (keeps React memo-deps honest); defaults to a fresh read.
 */
export function getReactionStats(posts: Post[] = postStore.list()): ReactionStats {
  const visible = posts.filter((post) => !post.deletedAt)
  const totals = new Map<ReactionKind, number>()
  let totalReactions = 0
  let postsWithReactions = 0
  for (const post of visible) {
    const counts = post.reactionCounts ?? {}
    let sum = 0
    for (const kind of REACTION_KINDS) {
      const count = counts[kind] ?? 0
      if (count > 0) {
        totals.set(kind, (totals.get(kind) ?? 0) + count)
        sum += count
      }
    }
    if (sum > 0) {
      postsWithReactions += 1
      totalReactions += sum
    }
  }
  const distribution = [...totals.entries()]
    .map(([kind, count]) => ({ kind, count }))
    .sort((a, b) => b.count - a.count)
  const topPosts = [...visible]
    .filter((post) => (post.likeCount ?? 0) > 0)
    .sort((a, b) => b.likeCount - a.likeCount)
    .slice(0, 10)
    .map((post) => ({
      id: post.id,
      title: post.title,
      authorName: post.authorName,
      authorId: post.authorId,
      visibility: post.visibility,
      likeCount: post.likeCount,
      reactionCounts: post.reactionCounts ?? {},
    }))
  return { postsWithReactions, totalReactions, distribution, topPosts }
}

export type ModerateReactionsResult = { ok: true } | { ok: false; error: string }

/**
 * Part 3 (spec §19/§20 — Remove Invalid Reactions) — Admin-only. Wipes every
 * reaction on the post (per-kind counts + legacy `likeCount` + cached
 * `myReaction`) after a mandatory written reason. Admins cannot impersonate
 * anyone (§19): reaction records are deleted, never reassigned. The audit
 * entry (`reaction_moderated`, tone warning) carries a before-snapshot of
 * the aggregate distribution so the action is reviewable — aggregate
 * numbers only, no user identities (§23).
 */
export function moderateRemoveReactions(
  postId: string,
  actor: Pick<User, 'id' | 'name' | 'role'>,
  reason: string,
): ModerateReactionsResult {
  // §18 — moderation is Admin-only; fail closed (and auditable) otherwise.
  if (!canModerateReactions(actor.role)) {
    logSecurityEvent({
      action: 'reaction_blocked',
      detail: `non-admin moderation attempt on post ${postId}`,
      actorId: actor.id,
      actorName: actor.name,
      tone: 'danger',
      targetId: postId,
    })
    return { ok: false, error: 'শুধু অ্যাডমিন রিঅ্যাকশন মডারেট করতে পারবেন।' }
  }
  const trimmed = reason.trim()
  if (trimmed.length < 10) {
    return { ok: false, error: 'অন্তত ১০ অক্ষরের কারণ লিখুন।' }
  }
  const posts = postStore.list()
  const target = posts.find((post) => post.id === postId)
  if (!target) return { ok: false, error: 'পোস্টটি পাওয়া যায়নি।' }
  const before = target.reactionCounts ?? {}
  const beforeTotal = Object.values(before).reduce((sum, n) => sum + (n ?? 0), 0)
  if (beforeTotal === 0) {
    return { ok: false, error: 'এই পোস্টে কোনো রিঅ্যাকশন নেই।' }
  }
  // Attributed rows are deleted — never reassigned (§19), caches re-derived.
  reactionStore.save(reactionStore.list().filter((row) => row.postId !== postId))
  postStore.save(
    posts.map((post) =>
      post.id === postId
        ? {
            ...post,
            reactionCounts: {},
            likeCount: 0,
            myReaction: null,
            likedByMe: false,
          }
        : post,
    ),
  )
  logSecurityEvent({
    action: 'reaction_moderated',
    detail: `removed ${beforeTotal} reactions from post ${postId} (before: ${JSON.stringify(before)}) — reason: ${trimmed}`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'warning',
    targetId: postId,
    targetName: target.title,
  })
  return { ok: true }
}

// ── Comment reactions (previously spec-Future) + view counter ───────────────

export type SetCommentReactionOutcome = 'added' | 'changed' | 'removed' | 'unchanged'

export type SetCommentReactionResult =
  | { ok: true; comment: Comment; outcome: SetCommentReactionOutcome }
  | { ok: false; error: string }

/**
 * Comment reactions — mirror of `setReaction` for comments. Attributed rows in
 * `btl.comment-reactions` are the truth; comment caches are re-derived and
 * persisted on the comment row. Same gates: role matrix → visibility of the
 * parent post → rate limit. No notifications for comment reactions (noise).
 */
export function setCommentReaction(
  commentId: string,
  kind: ReactionKind | null,
  author: Pick<User, 'id' | 'name' | 'role'>,
): SetCommentReactionResult {
  const comments = commentStore.list()
  const target = comments.find((comment) => comment.id === commentId)
  if (!target || target.deletedAt) {
    return { ok: false, error: 'কমেন্টটি পাওয়া যায়নি।' }
  }

  if (!canReactWithRole(author.role)) {
    logSecurityEvent({
      action: 'reaction_blocked',
      detail: `role ${String(author.role)} tried to react on comment ${commentId}`,
      actorId: author.id,
      actorName: author.name,
      tone: 'danger',
      targetId: commentId,
    })
    return { ok: false, error: 'এই কাজে তোমার অনুমতি নেই।' }
  }

  const post = postStore.list().find((item) => item.id === target.postId)
  if (!post) return { ok: false, error: 'পোস্টটি পাওয়া যায়নি।' }
  const ctx: VisibilityContext = {
    user: { id: author.id, role: author.role } as User,
    isAdmin: author.role === 'admin',
  }
  if (post.deletedAt || !canSeePost(post, ctx)) {
    return { ok: false, error: 'এই পোস্টটি তোমার জন্য দৃশ্যমান নয়।' }
  }

  const limit = rateLimitStatus('reactionSet', author.id)
  if (!limit.allowed) {
    logSecurityEvent({
      action: 'reaction_blocked',
      detail: `rate-limited reacting to comment ${commentId}`,
      actorId: author.id,
      actorName: author.name,
      tone: 'warning',
      targetId: commentId,
    })
    return {
      ok: false,
      error: `একটু থেমো — এক মিনিটে অনেক রিঅ্যাকশন দিচ্ছো। ${limit.retryAfterSeconds} সেকেন্ড পরে আবার চেষ্টা করো।`,
    }
  }

  const current = target.myReaction ?? null
  const next = kind === current ? null : kind
  const outcome: SetCommentReactionOutcome =
    next === null
      ? current === null
        ? 'unchanged'
        : 'removed'
      : current === null
        ? 'added'
        : 'changed'
  if (outcome === 'unchanged') return { ok: true, comment: target, outcome }

  // One active row per (comment, caller) — hard invariant, enforced here
  // rather than trusted: drop EVERY caller row for this comment, then insert
  // the new one if `next` is set.
  let rows = commentReactionStore.list()
  rows = rows.filter(
    (row) => !(row.commentId === commentId && row.userId === author.id),
  )
  if (next !== null) {
    rows.push({
      id: `crx-${crypto.randomUUID()}`,
      commentId,
      postId: target.postId,
      userId: author.id,
      userName: author.name,
      userRole: author.role,
      kind: next,
      createdAt: new Date().toISOString(),
    })
  }
  commentReactionStore.save(rows)
  const commentRows = rows.filter((row) => row.commentId === commentId)
  const counts: Partial<Record<ReactionKind, number>> = {}
  for (const row of commentRows) counts[row.kind] = (counts[row.kind] ?? 0) + 1
  const updated: Comment = { ...target, myReaction: next, reactionCounts: counts }
  commentStore.save(
    comments.map((comment) => (comment.id === commentId ? updated : comment)),
  )
  recordRateLimit('reactionSet', author.id)

  logSecurityEvent({
    action:
      outcome === 'added'
        ? 'reaction_added'
        : outcome === 'changed'
          ? 'reaction_changed'
          : 'reaction_removed',
    detail: `${current ?? 'none'} → ${next ?? 'none'} on comment ${commentId}`,
    actorId: author.id,
    actorName: author.name,
    tone: 'info',
    targetId: commentId,
    targetName: htmlToPlainText(target.body).trim().slice(0, 80),
  })

  return { ok: true, comment: updated, outcome }
}

/**
 * Unique-view semantics: one row per (post, viewer), written the first time
 * the viewer renders the post. Returns true when rows were added (caller may
 * re-read to pick up the fresh cached `viewCount`).
 */
export function recordPostViews(postIds: string[], userId: string): boolean {
  const rows = postViewStore.list()
  const seen = new Set(rows.map((row) => `${row.postId}:${row.userId}`))
  let changed = false
  const now = new Date().toISOString()
  for (const postId of new Set(postIds)) {
    const key = `${postId}:${userId}`
    if (seen.has(key)) continue
    seen.add(key)
    rows.push({ id: `vw-${crypto.randomUUID()}`, postId, userId, createdAt: now })
    changed = true
  }
  if (changed) postViewStore.save(rows)
  return changed
}

/**
 * §64/§17 — every comment belongs to a visible post; the store enforces it at
 * the boundary (never trust the UI alone). Throws on authoring into an
 * invisible/removed post. The role-only `User` shape is enough for the
 * visibility matrix (it reads `id`/`role`/`isAdmin` only).
 */
export function assertCanComment(
  postId: string,
  author: Pick<User, 'id' | 'role'>,
): void {
  const target = postStore.list().find((p) => p.id === postId)
  if (!target) throw new Error('পোস্টটি পাওয়া যায়নি।')
  const ctx: VisibilityContext = {
    user: { id: author.id, role: author.role } as User,
    isAdmin: author.role === 'admin',
  }
  if (target.deletedAt || !canSeePost(target, ctx)) {
    throw new Error('এই পোস্টে কমেন্ট করতে পারবে না।')
  }
}

export function addComment(
  postId: string,
  author: Pick<User, 'id' | 'name' | 'role'>,
  body: string,
  /** §62 — set to the parent top-level comment id to post a reply. */
  parentId?: string | null,
): Comment {
  assertCanComment(postId, author)
  const comment: Comment = {
    id: `cmt-${crypto.randomUUID()}`,
    postId,
    parentId: parentId ?? null,
    authorId: author.id,
    authorName: author.name,
    authorRole: author.role,
    // Sanitize at the store boundary too (render-time also sanitizes — defense in depth).
    body: sanitizeRichHtml(body.trim()),
    createdAt: new Date().toISOString(),
  }
  commentStore.save([...commentStore.list(), comment])
  bumpCommentCount(postId, 1)
  logSecurityEvent({
    action: 'comment_created',
    detail: `comment ${comment.id} on post ${postId}${parentId ? ` (reply to ${parentId})` : ''}`,
    actorId: author.id,
    actorName: author.name,
    tone: 'info',
    targetId: postId,
  })

  const post = postStore.list().find((p) => p.id === postId)
  const notificationsEnabled = getPlatformSettings().commentNotifications

  // §64 "Reply Added" — notify the parent comment author.
  if (notificationsEnabled && parentId) {
    const parent = commentStore.list().find((c) => c.id === parentId)
    if (
      parent &&
      parent.authorId !== author.id &&
      notificationPreferencesStore.list(parent.authorId).reply
    ) {
      notificationStore.save([
        {
          id: `ntf-${crypto.randomUUID()}`,
          title: 'তোমার কমেন্টের উত্তর এসেছে',
          body: `${author.name} তোমার কমেন্টের উত্তর দিয়েছে।`,
          createdAt: new Date().toISOString(),
          read: false,
          tone: 'info',
          userId: parent.authorId,
          targetId: postId,
          type: 'reply',
          priority: 'normal',
          actorId: author.id,
        },
        ...notificationStore.list(),
      ])
    }
    return comment
  }

  // §64 "Comment Added" — notify the post owner (top-level comments only).
  if (
    notificationsEnabled &&
    post &&
    post.authorId !== author.id &&
    notificationPreferencesStore.list(post.authorId).comment
  ) {
    notificationStore.save([
      {
        id: `ntf-${crypto.randomUUID()}`,
        title: 'নতুন কমেন্ট',
        body: `${author.name} তোমার "${post.title}" পোস্টে কমেন্ট করেছে।`,
        createdAt: new Date().toISOString(),
        read: false,
        tone: 'info',
        userId: post.authorId,
        targetId: postId,
        actorId: author.id,
        type: 'comment',
        priority: 'normal',
      },
      ...notificationStore.list(),
    ])
  }
  return comment
}

export const commentReportStore = {
  list: () => readStorage<CommentReport[]>('comment-reports', []),
  save: (items: CommentReport[]) => writeStorage('comment-reports', items),
}

export function commentStatusOf(comment: Comment): CommentStatus {
  return comment.status ?? 'visible'
}

/** Approve or reject a post sitting in the pre-publication review queue. */
export function setPostReviewStatus(
  postId: string,
  status: 'approved' | 'rejected',
  actor: Pick<User, 'id' | 'role' | 'name'>,
): { ok: boolean; error?: string } {
  if (actor.role !== 'admin')
    return { ok: false, error: 'শুধু অ্যাডমিন রিভিউ করতে পারবেন।' }
  const items = postStore.list()
  const target = items.find((post) => post.id === postId)
  if (!target) return { ok: false, error: 'পোস্টটি পাওয়া যায়নি।' }
  if (target.status !== 'pending')
    return { ok: false, error: 'এই পোস্ট রিভিউ-কিউতে নেই।' }
  postStore.save(
    items.map((post) => (post.id === postId ? { ...post, status } : post)),
  )
  logSecurityEvent({
    action: status === 'approved' ? 'post_approved' : 'post_rejected',
    detail: `${target.title} - review ${status}`,
    actorId: actor.id,
    actorName: actor.name,
    tone: status === 'approved' ? 'success' : 'warning',
    targetId: postId,
    targetName: target.title,
  })
  // Publication activity belongs to the post's author, not the reviewing admin.
  if (status === 'approved') {
    logSecurityEvent({
      action: 'post_published',
      detail: `post ${postId} approved for publication`,
      actorId: target.authorId,
      actorName: target.authorName,
      tone: 'success',
      targetId: postId,
      targetName: target.title,
    })
  }
  notificationStore.save([
    {
      id: `ntf-${crypto.randomUUID()}`,
      title: status === 'approved' ? 'আপনার পোস্ট অনুমোদিত হয়েছে ✅' : 'আপনার পোস্ট প্রত্যাখ্যাত হয়েছে',
      body: status === 'approved'
        ? `"${target.title}" এখন সবাই দেখতে পারবে।`
        : `"${target.title}" — অনুমোদিত হয়নি। বিস্তারিতের জন্য অ্যাডমিনের সাথে যোগাযোগ করুন।`,
      createdAt: new Date().toISOString(),
      read: false,
      tone: status === 'approved' ? 'success' : 'warning',
      userId: target.authorId,
      targetId: postId,
      type: 'moderation',
      priority: 'high',
      actorId: actor.id,
    },
    ...notificationStore.list(),
  ])
  return { ok: true }
}

export function isCommentDeleted(comment: Comment): boolean {
  return commentStatusOf(comment) === 'removed' || Boolean(comment.deletedAt)
}

export function isCommentHidden(comment: Comment): boolean {
  return commentStatusOf(comment) === 'hidden'
}

export function editComment(
  id: string,
  user: Pick<User, 'id' | 'role' | 'name'>,
  body: string,
): { ok: boolean; error?: string } {
  const items = commentStore.list()
  const target = items.find((comment) => comment.id === id)
  if (!target) return { ok: false, error: 'কমেন্টটি পাওয়া যায়নি।' }
  if (isCommentDeleted(target))
    return { ok: false, error: 'মুছে ফেলা কমেন্ট এডিট করা যাবে না।' }
  if (target.authorId !== user.id && user.role !== 'admin')
    return { ok: false, error: 'নিজের কমেন্ট অথবা অ্যাডমিন হিসেবে এডিট করা যাবে।' }
  const trimmed = body.trim()
  const plain = htmlToPlainText(trimmed).trim()
  if (!plain) return { ok: false, error: 'কমেন্ট খালি রাখা যাবে না।' }
  if (plain.length > 5000)
    return { ok: false, error: 'কমেন্ট ৫০০০ অক্ষরের বেশি হওয়া যাবে না।' }
  commentStore.save(
    items.map((comment) =>
      comment.id === id
        ? {
            ...comment,
            body: sanitizeRichHtml(trimmed),
            editedAt: new Date().toISOString(),
          }
        : comment,
    ),
  )
  logSecurityEvent({
    action: 'comment_edited',
    detail: `comment ${id} on post ${target.postId}`,
    actorId: user.id,
    actorName: user.name,
    tone: 'info',
    targetId: target.postId,
  })
  return { ok: true }
}

export function hideComment(
  id: string,
  actor: Pick<User, 'id' | 'role' | 'name'>,
  reason: string,
): { ok: boolean; error?: string } {
  if (actor.role !== 'admin')
    return { ok: false, error: 'শুধু অ্যাডমিন কমেন্ট লুকাতে পারবেন।' }
  const items = commentStore.list()
  const target = items.find((comment) => comment.id === id)
  if (!target) return { ok: false, error: 'কমেন্টটি পাওয়া যায়নি।' }
  if (isCommentDeleted(target))
    return { ok: false, error: 'মুছে ফেলা কমেন্ট লুকানো যাবে না।' }
  const cleanReason = reason.trim().slice(0, 140) || 'Manual Moderation'
  commentStore.save(
    items.map((comment) =>
      comment.id === id
        ? {
            ...comment,
            status: 'hidden' as const,
            hiddenReason: cleanReason,
            hiddenAt: new Date().toISOString(),
            hiddenBy: actor.name,
          }
        : comment,
    ),
  )
  // §34 — notify the comment's author (the moderation decision against their comment).
  const notificationsEnabled = getPlatformSettings().commentNotifications
  if (
    notificationsEnabled &&
    target.authorId !== actor.id &&
    notificationPreferencesStore.list(target.authorId).moderation
  ) {
    const createdAt = new Date().toISOString()
    notificationStore.save([
      {
        id: `ntf-${crypto.randomUUID()}`,
        title: 'তোমার কমেন্টটি লুকানো হয়েছে',
        body: `অ্যাডমিন তোমার একটি কমেন্ট লুকিয়ে রেখেছেন — কারণ: ${cleanReason}.`,
        createdAt,
        read: false,
        tone: 'warning',
        userId: target.authorId,
        targetId: target.postId,
        type: 'moderation',
        priority: 'high',
        actorId: actor.id,
      },
      ...notificationStore.list(),
    ])
  }
  logSecurityEvent({
    action: 'comment_hidden',
    detail: `comment ${id} on post ${target.postId} — ${cleanReason}`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'warning',
    targetId: target.postId,
  })
  return { ok: true }
}

export function unhideComment(
  id: string,
  actor: Pick<User, 'id' | 'role' | 'name'>,
): { ok: boolean; error?: string } {
  if (actor.role !== 'admin')
    return { ok: false, error: 'শুধু অ্যাডমিন কমেন্ট দেখাতে পারবেন।' }
  const items = commentStore.list()
  const target = items.find((comment) => comment.id === id)
  if (!target) return { ok: false, error: 'কমেন্টটি পাওয়া যায়নি।' }
  if (!isCommentHidden(target)) return { ok: true }
  commentStore.save(
    items.map((comment) =>
      comment.id === id
        ? {
            ...comment,
            status: 'visible' as const,
            hiddenReason: undefined,
            hiddenAt: undefined,
            hiddenBy: undefined,
          }
        : comment,
    ),
  )
  logSecurityEvent({
    action: 'comment_unhidden',
    detail: `comment ${id} on post ${target.postId}`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'info',
    targetId: target.postId,
  })
  return { ok: true }
}

/** Soft delete only — never hard delete (spec §11). Idempotent. */
export function restoreComment(
  id: string,
  actor: Pick<User, 'id' | 'role' | 'name'>,
): boolean {
  if (actor.role !== 'admin') return false
  const items = commentStore.list()
  const target = items.find((comment) => comment.id === id)
  if (!target) return false
  if (!isCommentDeleted(target)) return true
  commentStore.save(
    items.map((comment) =>
      comment.id === id
        ? {
            ...comment,
            status: 'visible' as const,
            deletedAt: undefined,
          }
        : comment,
    ),
  )
  bumpCommentCount(target.postId, +1)
  logSecurityEvent({
    action: 'comment_restored',
    detail: `comment ${id} on post ${target.postId} restored`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'success',
    targetId: target.postId,
  })
  return true
}

export function pinComment(
  id: string,
  actor: Pick<User, 'id' | 'role' | 'name'>,
  pin: boolean,
): { ok: boolean; error?: string } {
  if (actor.role !== 'admin')
    return { ok: false, error: 'শুধু অ্যাডমিন পিন করতে পারবেন।' }
  const items = commentStore.list()
  const target = items.find((comment) => comment.id === id)
  if (!target) return { ok: false, error: 'কমেন্টটি পাওয়া যায়নি।' }
  if (isCommentDeleted(target))
    return { ok: false, error: 'মুছে ফেলা কমেন্ট পিন করা যায় না।' }
  commentStore.save(
    items.map((comment) =>
      comment.id === id
        ? {
            ...comment,
            pinnedAt: pin ? new Date().toISOString() : undefined,
            pinnedBy: pin ? actor.name : undefined,
          }
        : comment,
    ),
  )
  logSecurityEvent({
    action: pin ? 'comment_pinned' : 'comment_unpinned',
    detail: `comment ${id} on post ${target.postId}`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'info',
    targetId: target.postId,
  })
  return { ok: true }
}

export function setCommentsLocked(
  postId: string,
  actor: Pick<User, 'id' | 'role' | 'name'>,
  locked: boolean,
): boolean {
  if (actor.role !== 'admin') return false
  const items = postStore.list()
  const target = items.find((post) => post.id === postId)
  if (!target) return false
  postStore.save(
    items.map((post) =>
      post.id === postId ? { ...post, commentsLocked: locked } : post,
    ),
  )
  logSecurityEvent({
    action: locked ? 'comments_locked' : 'comments_unlocked',
    detail: `post ${postId} comments ${locked ? 'locked' : 'unlocked'} by ${actor.name}`,
    actorId: actor.id,
    actorName: actor.name,
    tone: locked ? 'warning' : 'success',
    targetId: postId,
    targetName: target.title,
  })
  return true
}

export function deleteComment(
  id: string,
  user: Pick<User, 'id' | 'role' | 'name'>,
): boolean {
  const items = commentStore.list()
  const target = items.find((comment) => comment.id === id)
  if (!target) return false
  if (target.authorId !== user.id && user.role !== 'admin') return false
  if (isCommentDeleted(target)) return true
  commentStore.save(
    items.map((comment) =>
      comment.id === id
        ? {
            ...comment,
            status: 'removed' as const,
            deletedAt: new Date().toISOString(),
            deletedBy: user.name,
          }
        : comment,
    ),
  )
  bumpCommentCount(target.postId, -1)
  logSecurityEvent({
    action: 'comment_deleted',
    detail: `comment ${id} on post ${target.postId}`,
    actorId: user.id,
    actorName: user.name,
    tone: 'warning',
    targetId: target.postId,
  })
  return true
}

export function reportComment(
  commentId: string,
  author: Pick<User, 'id' | 'name'>,
  reason: CommentReport['reason'],
  detail?: string,
): { ok: boolean; error?: string } {
  const items = commentStore.list()
  const target = items.find((comment) => comment.id === commentId)
  if (!target) return { ok: false, error: 'কমেন্টটি পাওয়া যায়নি।' }
  if (isCommentDeleted(target))
    return { ok: false, error: 'মুছে ফেলা কমেন্ট রিপোর্ট করা যাবে না।' }
  if (target.authorId === author.id)
    return { ok: false, error: 'নিজের কমেন্ট রিপোর্ট করা যাবে না।' }
  const reports = commentReportStore.list()
  const existing = reports.find(
    (report) =>
      report.commentId === commentId &&
      report.reportedBy === author.id &&
      report.status === 'open',
  )
  if (existing)
    return { ok: false, error: 'তুমি এই কমেন্ট আগেই রিপোর্ট করেছ।' }
  commentReportStore.save([
    {
      id: `crpt-${crypto.randomUUID()}`,
      commentId,
      postId: target.postId,
      reportedBy: author.id,
      reason,
      detail: detail?.trim().slice(0, 500) || undefined,
      status: 'open',
      createdAt: new Date().toISOString(),
    },
    ...reports,
  ])
  logSecurityEvent({
    action: 'comment_reported',
    detail: `comment ${commentId} on post ${target.postId} — ${reason}`,
    actorId: author.id,
    actorName: author.name,
    tone: 'warning',
    targetId: target.postId,
  })
  return { ok: true }
}

export function resolveCommentReport(
  reportId: string,
  decision: 'resolved' | 'dismissed',
  actor: Pick<User, 'id' | 'name'>,
  note: string,
): CommentReport | null {
  const items = commentReportStore.list()
  const target = items.find((report) => report.id === reportId)
  if (!target) return null
  const updated: CommentReport = {
    ...target,
    status: decision,
    resolvedAt: new Date().toISOString(),
    resolvedBy: actor.name,
    resolutionNote: note.trim().slice(0, 500) || undefined,
  }
  commentReportStore.save(
    items.map((report) => (report.id === reportId ? updated : report)),
  )
  logSecurityEvent({
    action:
      decision === 'resolved'
        ? 'comment_report_resolved'
        : 'comment_report_dismissed',
    detail: `comment ${target.commentId} on post ${target.postId} — ${target.reason}${
      updated.resolutionNote ? ` — ${updated.resolutionNote.slice(0, 140)}` : ''
    }`,
    actorId: actor.id,
    actorName: actor.name,
    tone: decision === 'resolved' ? 'warning' : 'info',
    targetId: target.commentId,
  })
  return updated
}

export function openCommentReportCount(): number {
  return commentReportStore.list().filter((report) => report.status === 'open')
    .length
}

/** The author's recent comment bodies — feeds the spam duplicate check. */
export function latestCommentBodies(
  authorId: string,
  limit: number,
): string[] {
  return commentStore
    .list()
    .filter(
      (comment) => comment.authorId === authorId && !isCommentDeleted(comment),
    )
    .slice(-limit)
    .map((comment) => htmlToPlainText(comment.body).trim().toLowerCase())
}

export function toggleSavedPost(
  postId: string,
  actor?: Pick<User, 'id' | 'name'>,
): boolean {
  const ids = savedPostStore.list()
  const wasSaved = ids.includes(postId)
  const next = wasSaved
    ? ids.filter((id) => id !== postId)
    : [postId, ...ids]
  savedPostStore.save(next)
  // Re-read the persisted list: a failed write must not be reported as a real
  // save/unsave or recorded as activity.
  const nowSaved = savedPostStore.list().includes(postId)
  // Genuine activity only: log after persistence, once per real transition.
  // The stored detail carries the id only — the timeline resolves the live,
  // authorized title at render time (spec §84, §91.5).
  if (actor?.id && nowSaved !== wasSaved) {
    logSecurityEvent({
      action: nowSaved ? 'post_saved' : 'post_unsaved',
      detail: `post ${postId}`,
      actorId: actor.id,
      actorName: actor.name,
      tone: 'info',
      targetId: postId,
    })
  }
  return nowSaved
}

/** Toggle save state of a comment. Returns true when the comment is now saved. */
export function toggleSavedComment(commentId: string): boolean {
  const ids = savedCommentStore.list()
  const next = ids.includes(commentId)
    ? ids.filter((id) => id !== commentId)
    : [commentId, ...ids]
  savedCommentStore.save(next)
  return next.includes(commentId)
}

/**
 * Same-tab synchronization event. `storage` only fires in OTHER tabs, so every
 * notification mutation also emits this event so the topbar/sidebar counters,
 * Dashboard preview and Notification Center stay in step immediately.
 */
export const NOTIFICATIONS_CHANGED_EVENT = 'btl:notifications-changed'

function emitNotificationsChanged(): void {
  try {
    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT))
  } catch {
    /* non-browser / storage-less environment */
  }
}

export const notificationStore = {
  list: () => readStorage<Notification[]>('notifications', []),
  save: (items: Notification[]) => {
    writeStorage('notifications', items)
    emitNotificationsChanged()
  },
}

// ── Notification view/ops helpers (12_Notifications.md — owner can only see/act on own notifications) ──

export function visibleNotifications(
  items: Notification[],
  userId: string | undefined,
): Notification[] {
  if (!userId) return []
  // Notifications have NO deletedAt = live; ownership: item.userId === userId
  // OR legacy/anonymous (userId falsy) — those are global broadcasts.
  return items.filter(
    (item) =>
      !item.deletedAt &&
      (!item.userId || item.userId === userId || item.userId === 'all'),
  )
}

/** Unread badge count — only live notifications addressed to this recipient. */
export function unreadNotificationCountFor(
  userId: string | undefined,
  items = notificationStore.list(),
): number {
  return visibleNotifications(items, userId).filter((item) => !item.read).length
}

/**
 * Ownership guard shared by every read/delete/restore operation. The demo store
 * cannot rely on RLS, so each mutation also verifies the recipient explicitly.
 * Legacy/global rows (`userId` missing or `all`) are treated as broadcasts.
 */
function canActOnNotification(item: Notification, userId: string): boolean {
  if (!userId) return false
  return !item.userId || item.userId === userId || item.userId === 'all'
}

/**
 * Set one notification's read state. Owner-scoped, idempotent and returns a
 * truthful result so the UI can reconcile instead of assuming success.
 */
export function setNotificationRead(
  id: string,
  userId: string,
  read: boolean,
): { ok: boolean; changed: boolean; error?: string } {
  if (!userId) return { ok: false, changed: false, error: 'লগইন প্রয়োজন।' }
  const items = notificationStore.list()
  const target = items.find((item) => item.id === id)
  if (!target) return { ok: false, changed: false, error: 'নোটিফিকেশনটি পাওয়া যায়নি।' }
  if (!canActOnNotification(target, userId)) {
    return { ok: false, changed: false, error: 'এই নোটিফিকেশনটি আপনার নয়।' }
  }
  if (target.deletedAt) {
    return { ok: false, changed: false, error: 'মুছে ফেলা নোটিফিকেশন পরিবর্তন করা যায় না।' }
  }
  if (target.read === read) return { ok: true, changed: false }
  notificationStore.save(
    items.map((item) => (item.id === id ? { ...item, read } : item)),
  )
  const persisted = notificationStore.list().find((item) => item.id === id)
  if (!persisted || persisted.read !== read) {
    return { ok: false, changed: false, error: 'পরিবর্তন সংরক্ষণ করা যায়নি।' }
  }
  return { ok: true, changed: true }
}

/** Soft delete — the notification is archived, not destroyed (spec §soft delete). */
export function deleteNotification(
  id: string,
  actorId: string,
): { ok: boolean; error?: string } {
  if (!actorId) return { ok: false, error: 'লগইন প্রয়োজন।' }
  const items = notificationStore.list()
  const target = items.find((item) => item.id === id)
  if (!target) return { ok: false, error: 'নোটিফিকেশনটি পাওয়া যায়নি।' }
  if (!canActOnNotification(target, actorId)) {
    return { ok: false, error: 'এই নোটিফিকেশনটি আপনার নয়।' }
  }
  // Hard rule: a critical notification cannot be soft-deleted by its owner.
  if (target.priority === 'critical') {
    return { ok: false, error: 'সমালোচনামূলক নোটিফিকেশন মুছা যাবে না।' }
  }
  notificationStore.save(
    items.map((item) =>
      item.id === id ? { ...item, deletedAt: new Date().toISOString() } : item,
    ),
  )
  const persisted = notificationStore.list().find((item) => item.id === id)
  if (!persisted?.deletedAt) {
    return { ok: false, error: 'নোটিফিকেশন মুছে ফেলা সংরক্ষণ করা যায়নি।' }
  }
  logSecurityEvent({
    action: 'notification_deleted',
    detail: `notification ${id} deleted by ${actorId}`,
    actorId,
    actorName: 'self',
    tone: 'info',
    targetId: target.targetId ?? id,
  })
  return { ok: true }
}

/** Restore a soft-deleted notification back to the live inbox. */
export function restoreNotification(
  id: string,
  actorId: string,
): { ok: boolean; error?: string } {
  if (!actorId) return { ok: false, error: 'লগইন প্রয়োজন।' }
  const items = notificationStore.list()
  const target = items.find((item) => item.id === id)
  if (!target || !target.deletedAt) {
    return { ok: false, error: 'ফিরিয়ে আনার মতো কোনো নোটিফিকেশন নেই।' }
  }
  if (!canActOnNotification(target, actorId)) {
    return { ok: false, error: 'এই নোটিফিকেশনটি আপনার নয়।' }
  }
  notificationStore.save(
    items.map((item) =>
      item.id === id ? { ...item, deletedAt: undefined } : item,
    ),
  )
  const persisted = notificationStore.list().find((item) => item.id === id)
  if (!persisted || persisted.deletedAt) {
    return { ok: false, error: 'ফিরিয়ে আনা সংরক্ষণ করা যায়নি।' }
  }
  return { ok: true }
}

/** Mark every eligible live notification for this user as read (owner-scoped). */
export function markAllNotificationsRead(userId: string): {
  ok: boolean
  updated: number
  error?: string
} {
  if (!userId) return { ok: false, updated: 0, error: 'লগইন প্রয়োজন।' }
  const items = notificationStore.list()
  let updated = 0
  const next = items.map((item) => {
    if (item.deletedAt || item.read || !canActOnNotification(item, userId)) return item
    updated += 1
    return { ...item, read: true }
  })
  if (updated > 0) {
    notificationStore.save(next)
    const stillUnread = notificationStore
      .list()
      .some(
        (item) =>
          !item.deletedAt &&
          !item.read &&
          canActOnNotification(item, userId),
      )
    if (stillUnread) {
      return { ok: false, updated: 0, error: 'সব পঠিত হিসেবে সংরক্ষণ করা যায়নি।' }
    }
  }
  return { ok: true, updated }
}

// ── Per-user notification preferences (toggle per category; system/critical is non-muteable) ──

export type NotificationPrefs = {
  announcement: boolean
  comment: boolean
  reply: boolean
  reaction: boolean
  moderation: boolean
  /** Non-muteable — the system's own reports always deliver. */
  system: boolean
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  announcement: true,
  comment: true,
  reply: true,
  reaction: true,
  moderation: true,
  system: true,
}

export const notificationPreferencesStore = {
  list: (userId: string): NotificationPrefs => ({
    ...DEFAULT_NOTIFICATION_PREFS,
    ...(readStorage<Partial<NotificationPrefs>>(`notification-prefs-${userId}`, {})),
    // System (critical) is always on — user cannot mute it.
    system: true,
  }),
  save: (userId: string, prefs: NotificationPrefs): NotificationPrefs => {
    const merged = { ...DEFAULT_NOTIFICATION_PREFS, ...prefs, system: true }
    writeStorage(`notification-prefs-${userId}`, merged)
    return merged
  },
}

export const deletionStore = {
  list: () => readStorage<DeletionRequest[]>('deletions', []),
  save: (items: DeletionRequest[]) => writeStorage('deletions', items),
}

export const securityEventStore = {
  list: () => readStorage<SecurityEvent[]>('security-events', []),
  save: (items: SecurityEvent[]) => writeStorage('security-events', items),
}

/** Opaque per-session correlation id (created once per browser/profile). */
export function sessionId(): string {
  try {
    const existing = window.localStorage.getItem('btl.session-id')
    if (existing) return existing
    const id = `ses-${crypto.randomUUID()}`
    window.localStorage.setItem('btl.session-id', id)
    return id
  } catch {
    return 'ses-unknown'
  }
}

/** Best-effort device class from the UA string. IP is never collected client-side. */
export function deviceClass(userAgent: string): string {
  const ua = userAgent.toLowerCase()
  const browser =
    ua.includes('edg/') ? 'Edge' :
    ua.includes('chrome/') ? 'Chrome' :
    ua.includes('firefox/') ? 'Firefox' :
    ua.includes('safari/') && !ua.includes('chrome') ? 'Safari' : 'Other'
  const os =
    ua.includes('windows') ? 'Windows' :
    ua.includes('android') ? 'Android' :
    ua.includes('iphone') || ua.includes('ipad') ? 'iOS' :
    ua.includes('mac os') ? 'macOS' :
    ua.includes('linux') ? 'Linux' : 'Unknown'
  const form = ua.includes('mobile') || ua.includes('android') || ua.includes('iphone') ? 'Mobile' : 'Desktop'
  return `${form} · ${os} · ${browser}`
}

export function logSecurityEvent(
  event: Omit<SecurityEvent, 'id' | 'createdAt'> & { createdAt?: string },
): SecurityEvent {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown'
  const entry: SecurityEvent = {
    ...event,
    sessionId: sessionId(),
    userAgent: ua,
    id: `evt-${crypto.randomUUID()}`,
    createdAt: event.createdAt ?? new Date().toISOString(),
  }
  securityEventStore.save([entry, ...securityEventStore.list()])
  try {
    window.dispatchEvent(new Event(SECURITY_EVENTS_CHANGED_EVENT))
  } catch {
    /* non-browser / storage-less environment */
  }
  return entry
}

export const DEFAULT_SETTINGS: PlatformSettings = {
  registrationOpen: true,
  requireIdentityVerification: true,
  requireAdminApproval: true,
  requirePostApproval: false,
  announcementBroadcast: true,
  commentNotifications: true,
  reactionNotifications: true,
  platformName: 'BTL Connect',
  platformDescription: 'Connect · Learn · Share · Grow',
  contactEmail: 'support@besttimelearn.com',
  supportUrl: 'https://btlconnect.pages.dev',
  websiteUrl: 'https://btlconnect.pages.dev',
  instagramUrl: 'https://instagram.com/btlconnect',
  maintenanceEnabled: false,
  maintenanceMessage: 'বোর্ড পরিবর্তন হচ্ছে — শীঘ্রই ফিরে আসছি।',
  maintenanceEta: '~30 মিনিট',
  maintenanceEnabledAt: null,
  logoUrl: '',
  coursePlayerSidebar: true,
  lessonShowTitle: true,
  lessonShowLessonMeta: true,
  lessonShowMarkComplete: true,
  lessonShowTools: true,
  lessonTabNotes: true,
  lessonTabMyNotes: true,
  lessonTabBookmarks: true,
  lessonTabCopyright: true,
  lessonTabResources: true,
  lessonTabAssistant: true,
  lessonTabQuiz: true,
  coursePlayerNavbar: {
    dashboard: { label: 'Dashboard', url: '/feed', showForPaid: true, showForFree: false },
    courses: { label: 'My Courses', url: '/feed', showForPaid: true, showForFree: false },
    certificates: { label: 'Certificates', url: '', showForPaid: true, showForFree: false },
    support: { label: 'Support', url: 'mailto:support@besttimelearn.com', showForPaid: true, showForFree: false },
  },
}

/** Merge stored settings over defaults — new keys survive old localStorage payloads. */
export function getPlatformSettings(): PlatformSettings {
  const stored = readStorage<Partial<PlatformSettings>>('settings', {})
  const defaults = DEFAULT_SETTINGS.coursePlayerNavbar
  const storedNavbar = stored.coursePlayerNavbar
  // Deep-merge the navbar config per link so old payloads missing an id/field stay valid.
  const coursePlayerNavbar = storedNavbar
    ? {
        dashboard: { ...defaults.dashboard, ...storedNavbar.dashboard },
        courses: { ...defaults.courses, ...storedNavbar.courses },
        certificates: { ...defaults.certificates, ...storedNavbar.certificates },
        support: { ...defaults.support, ...storedNavbar.support },
      }
    : defaults
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    coursePlayerNavbar,
  }
}

export interface TaxonomyUsage {
  tags: Array<[string, number]>
  categories: Array<[string, number]>
}

/** Frequencies of tags/categories across the given posts, most-used first. */
export function collectTaxonomy(posts: Post[]): TaxonomyUsage {
  const tagCount = new Map<string, number>()
  const categoryCount = new Map<string, number>()
  for (const post of posts) {
    for (const tag of post.tags ?? []) {
      const key = tag.trim()
      if (key) tagCount.set(key, (tagCount.get(key) ?? 0) + 1)
    }
    const category = post.category?.trim()
    if (category) categoryCount.set(category, (categoryCount.get(category) ?? 0) + 1)
  }
  const byCountThenAlpha = (a: [string, number], b: [string, number]) =>
    b[1] - a[1] || a[0].localeCompare(b[0], 'bn')
  return {
    tags: [...tagCount.entries()].sort(byCountThenAlpha),
    categories: [...categoryCount.entries()].sort(byCountThenAlpha),
  }
}

const dedupeTags = (tags: string[]): string[] => {
  const seen = new Set<string>()
  const out: string[] = []
  for (const tag of tags) {
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(tag)
  }
  return out
}

export function renameTagEverywhere(
  from: string,
  to: string,
  actor: Pick<User, 'id' | 'name'>,
): number {
  const clean = to.trim().slice(0, 30)
  if (!clean || clean.toLowerCase() === from.toLowerCase()) return 0
  let affected = 0
  const next = postStore.list().map((post) => {
    const tags = post.tags ?? []
    if (!tags.some((tag) => tag.toLowerCase() === from.toLowerCase())) {
      return post
    }
    affected += 1
    return {
      ...post,
      tags: dedupeTags(
        tags.map((tag) => (tag.toLowerCase() === from.toLowerCase() ? clean : tag)),
      ),
    }
  })
  if (affected > 0) {
    postStore.save(next)
    logSecurityEvent({
      action: 'tag_renamed',
      detail: `#${from} → #${clean} — ${affected}টি পোস্ট আপডেট`,
      actorId: actor.id,
      actorName: actor.name,
      tone: 'info',
      targetName: clean,
    })
  }
  return affected
}

export function deleteTagEverywhere(
  tag: string,
  actor: Pick<User, 'id' | 'name'>,
): number {
  let affected = 0
  const next = postStore.list().map((post) => {
    const tags = post.tags ?? []
    const remaining = tags.filter((item) => item.toLowerCase() !== tag.toLowerCase())
    if (remaining.length === tags.length) return post
    affected += 1
    return { ...post, tags: remaining }
  })
  if (affected > 0) {
    postStore.save(next)
    logSecurityEvent({
      action: 'tag_removed',
      detail: `#${tag} — ${affected}টি পোস্ট থেকে সরানো হয়েছে`,
      actorId: actor.id,
      actorName: actor.name,
      tone: 'warning',
      targetName: tag,
    })
  }
  return affected
}

export function renameCategoryEverywhere(
  from: string,
  to: string,
  actor: Pick<User, 'id' | 'name'>,
): number {
  const clean = to.trim().slice(0, 30)
  if (!clean || clean.toLowerCase() === from.toLowerCase()) return 0
  let affected = 0
  const next = postStore.list().map((post) => {
    if (post.category?.toLowerCase() !== from.toLowerCase()) return post
    affected += 1
    return { ...post, category: clean }
  })
  const registry = customCategoryStore.list()
  const registryHas = registry.some((item) => item.name.toLowerCase() === from.toLowerCase())
  if (affected > 0) postStore.save(next)
  if (registryHas) {
    customCategoryStore.save(
      registry.map((item) =>
        item.name.toLowerCase() === from.toLowerCase() ? { ...item, name: clean } : item,
      ),
    )
  }
  if (affected > 0 || registryHas) {
    logSecurityEvent({
      action: 'category_renamed',
      detail: `${from} → ${clean} — ${affected}টি পোস্ট আপডেট`,
      actorId: actor.id,
      actorName: actor.name,
      tone: 'info',
      targetName: clean,
    })
  }
  return affected
}

export function deleteCategoryEverywhere(
  name: string,
  actor: Pick<User, 'id' | 'name'>,
): number {
  let affected = 0
  const next = postStore.list().map((post) => {
    if (post.category?.toLowerCase() !== name.toLowerCase()) return post
    affected += 1
    return { ...post, category: undefined }
  })
  const registry = customCategoryStore.list()
  const registryHas = registry.some((item) => item.name.toLowerCase() === name.toLowerCase())
  if (affected > 0) postStore.save(next)
  if (registryHas) {
    customCategoryStore.save(
      registry.filter((item) => item.name.toLowerCase() !== name.toLowerCase()),
    )
  }
  if (affected > 0 || registryHas) {
    logSecurityEvent({
      action: 'category_removed',
      detail: `${name} — ${affected}টি পোস্ট থেকে ক্যাটাগরি সরানো হয়েছে`,
      actorId: actor.id,
      actorName: actor.name,
      tone: 'warning',
      targetName: name,
    })
  }
  return affected
}

export interface CustomCategory {
  name: string
  createdAt: string
}

/** Admin-registered category names — merged into the composer picker. */
export const customCategoryStore = {
  list: () => readStorage<CustomCategory[]>('custom-categories', []),
  save: (items: CustomCategory[]) => writeStorage('custom-categories', items),
}

export interface Batch {
  id: string
  name: string
  createdAt: string
}

/**
 * BTLDIT batch registry — the registration form's batch dropdown is fed by
 * this list. Seeds Batch 1 & Batch 2 out of the box; admins add / rename /
 * delete batches from **CMS & Settings → ব্যাচ সমূহ**.
 *
 * Applications snapshot the batch *name* (`RegistrationRequest.batchName`),
 * so renaming a batch here intentionally rewrites the snapshot everywhere
 * (applications + accounts) — otherwise old rows would keep stale names.
 * Deleting a batch only removes it from the registry; historical snapshots
 * are kept (the account was — or wasn't — in that batch).
 */
const DEFAULT_BATCHES: Batch[] = [
  { id: 'batch-1', name: 'Batch 1', createdAt: '2026-11-01T00:00:00.000Z' },
  { id: 'batch-2', name: 'Batch 2', createdAt: '2026-11-01T00:00:00.000Z' },
]

export const batchStore = {
  list: () => readStorage<Batch[]>('btl-batches', DEFAULT_BATCHES),
  save: (items: Batch[]) => writeStorage('btl-batches', items),
}

export function listBatches(): Batch[] {
  return batchStore.list()
}

export function addBatch(
  name: string,
  actor: Pick<User, 'id' | 'name'>,
): { ok: true; name: string } | { ok: false; reason: string } {
  const clean = name.trim().slice(0, 40)
  if (clean.length < 2) {
    return { ok: false, reason: 'ব্যাচের নাম অন্তত ২ অক্ষরের হতে হবে।' }
  }
  const known = new Set(batchStore.list().map((b) => b.name.toLowerCase()))
  if (known.has(clean.toLowerCase())) {
    return { ok: false, reason: 'একই নামে ব্যাচ আগে থেকেই আছে।' }
  }
  batchStore.save([
    { id: `batch-${crypto.randomUUID()}`, name: clean, createdAt: new Date().toISOString() },
    ...batchStore.list(),
  ])
  logSecurityEvent({
    action: 'batch_added',
    detail: clean,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'success',
    targetName: clean,
  })
  return { ok: true, name: clean }
}

export function renameBatch(
  from: string,
  to: string,
  actor: Pick<User, 'id' | 'name'>,
): { ok: true; affected: number } | { ok: false; reason: string } {
  const clean = to.trim().slice(0, 40)
  if (clean.length < 2) {
    return { ok: false, reason: 'ব্যাচের নাম অন্তত ২ অক্ষরের হতে হবে।' }
  }
  if (clean.toLowerCase() === from.trim().toLowerCase()) {
    return { ok: false, reason: 'নতুন নামটি আগের মতোই।' }
  }
  const known = new Set(batchStore.list().map((b) => b.name.toLowerCase()))
  if (known.has(clean.toLowerCase())) {
    return { ok: false, reason: 'একই নামে আরেকটি ব্যাচ আছে।' }
  }
  batchStore.save(
    batchStore
      .list()
      .map((b) =>
        b.name.toLowerCase() === from.trim().toLowerCase() ? { ...b, name: clean } : b,
      ),
  )
  const fromKey = from.trim().toLowerCase()
  const matches = (value?: string) => (value ?? '').trim().toLowerCase() === fromKey
  const affectedRequests = requestStore
    .list()
    .filter((r) => matches(r.batchName))
    .length
  if (affectedRequests > 0) {
    requestStore.save(
      requestStore.list().map((r) => (matches(r.batchName) ? { ...r, batchName: clean } : r)),
    )
  }
  const affectedAccounts = accountStore
    .list()
    .filter((a) => matches(a.batchName))
    .length
  if (affectedAccounts > 0) {
    accountStore.save(
      accountStore.list().map((a) => (matches(a.batchName) ? { ...a, batchName: clean } : a)),
    )
  }
  const affected = affectedRequests + affectedAccounts
  logSecurityEvent({
    action: 'batch_renamed',
    detail: `${from.trim()} → ${clean} — ${affectedRequests}টি আবেদন ও ${affectedAccounts}টি অ্যাকাউন্ট আপডেট`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'info',
    targetName: clean,
  })
  return { ok: true, affected }
}

export function deleteBatch(
  name: string,
  actor: Pick<User, 'id' | 'name'>,
): { ok: true; affected: number } {
  const key = name.trim().toLowerCase()
  const affectedRequests = requestStore
    .list()
    .filter((r) => (r.batchName ?? '').trim().toLowerCase() === key).length
  const affectedAccounts = accountStore
    .list()
    .filter((a) => (a.batchName ?? '').trim().toLowerCase() === key).length
  batchStore.save(
    batchStore.list().filter((b) => b.name.toLowerCase() !== key),
  )
  logSecurityEvent({
    action: 'batch_removed',
    detail: `${name.trim()} রেজিস্ট্রি থেকে মুছে ফেলা হয়েছে — ${affectedRequests}টি আবেদন ও ${affectedAccounts}টি অ্যাকাউন্টের স্ন্যাপশট অপরিবর্তিত থাকছে`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'warning',
    targetName: name.trim(),
  })
  return { ok: true, affected: affectedRequests + affectedAccounts }
}

export function listCustomCategories(): string[] {
  return customCategoryStore.list().map((item) => item.name)
}

export function addCustomCategory(
  name: string,
  actor: Pick<User, 'id' | 'name'>,
): { ok: true; name: string } | { ok: false; reason: string } {
  const clean = name.trim().slice(0, 30)
  if (clean.length < 2) {
    return { ok: false, reason: 'ক্যাটাগরির নাম অন্তত ২ অক্ষরের হতে হবে।' }
  }
  const known = new Set<string>()
  for (const [category] of collectTaxonomy(postStore.list()).categories) known.add(category.toLowerCase())
  for (const registered of listCustomCategories()) known.add(registered.toLowerCase())
  for (const spec of SPEC_CATEGORIES) known.add(spec.name.toLowerCase())
  if (known.has(clean.toLowerCase())) {
    return { ok: false, reason: 'একই নামে ক্যাটাগরি আগে থেকেই আছে।' }
  }
  customCategoryStore.save([
    { name: clean, createdAt: new Date().toISOString() },
    ...customCategoryStore.list(),
  ])
  logSecurityEvent({
    action: 'category_added',
    detail: clean,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'success',
    targetName: clean,
  })
  return { ok: true, name: clean }
}

/** Remove a registry-only custom category; posts using it keep their category text. */
export function removeCustomCategory(
  name: string,
  actor: Pick<User, 'id' | 'name'>,
): void {
  customCategoryStore.save(
    customCategoryStore
      .list()
      .filter((item) => item.name.toLowerCase() !== name.toLowerCase()),
  )
  logSecurityEvent({
    action: 'category_removed',
    detail: `${name} (custom registry)`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'warning',
    targetName: name,
  })
}

/** Delete one image or attachment (by index) from a post. */
export function removePostMediaItem(
  postId: string,
  kind: 'image' | 'attachment',
  index: number,
  actor: Pick<User, 'id' | 'name'>,
): boolean {
  const posts = postStore.list()
  const target = posts.find((post) => post.id === postId)
  if (!target) return false
  let removedName = ''
  if (kind === 'image') {
    const images = [...(target.imageUrls ?? [])]
    if (index < 0 || index >= images.length) return false
    images.splice(index, 1)
    removedName = `image #${index + 1}`
    const alts = [...(target.imageAlts ?? [])]
    if (alts.length > 0) {
      alts.splice(index, 1)
    }
    postStore.save(
      posts.map((post) =>
        post.id === postId ? { ...post, imageUrls: images, imageAlts: alts } : post,
      ),
    )
  } else {
    const attachments = [...(target.attachments ?? [])]
    if (index < 0 || index >= attachments.length) return false
    const [removed] = attachments.splice(index, 1)
    removedName = removed?.name ?? `attachment #${index + 1}`
    postStore.save(
      posts.map((post) => (post.id === postId ? { ...post, attachments } : post)),
    )
  }
  logSecurityEvent({
    action: 'media_removed',
    detail: `${target.title} · ${removedName}`,
    actorId: actor.id,
    actorName: actor.name,
    tone: 'warning',
    targetId: postId,
    targetName: target.title,
  })
  return true
}
