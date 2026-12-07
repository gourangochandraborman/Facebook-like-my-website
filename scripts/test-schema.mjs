// Runs the Supabase migration against an in-process PostgreSQL (PGlite) and
// exercises the policies and RPCs with real JWTs, RLS and triggers.
//
// This is behavioural evidence for step 1 of docs/Done/23_Implementation_Status.md §6.
// It is not a substitute for running `supabase db lint` against the real project.
//
// Usage: node scripts/test-schema.mjs

import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

const MIGRATION = 'supabase/migrations/202611140001_initial_schema.sql'
const MIGRATION_APPLICANT = 'supabase/migrations/202611160001_registration_applicant_kind.sql'
const MIGRATION_COMMENTS = 'supabase/migrations/202611160002_comments_moderation.sql'
const MIGRATION_REACTIONS = 'supabase/migrations/202611170001_reactions.sql'
const MIGRATION_SEARCH = 'supabase/migrations/202611180001_search.sql'
const db = new PGlite()

let passed = 0
let failed = 0

const ok = (name) => {
  passed += 1
  console.log(`PASS ${name}`)
}

const bad = (name, error) => {
  failed += 1
  console.error(`FAIL ${name}: ${error.message}`)
}

const expect = (condition, message) => {
  if (!condition) throw new Error(message)
}

const test = async (name, fn) => {
  try {
    await fn()
    ok(name)
  } catch (error) {
    bad(name, error)
  }
}

const q = (sql, params) => db.query(sql, params)

const expectError = async (sql, params, pattern) => {
  try {
    await q(sql, params)
  } catch (error) {
    expect(
      pattern.test(error.message),
      `expected error matching ${pattern} but got: ${error.message}`,
    )
    return
  }
  throw new Error(`expected query to fail with ${pattern}`)
}

// --- session helpers -------------------------------------------------------

const asSystem = async () => {
  await q(`select set_config('request.jwt.claim.sub', '', false)`)
  await db.exec('set session authorization postgres')
}

const asAuthAdmin = async () => {
  await q(`select set_config('request.jwt.claim.sub', '', false)`)
  await db.exec('set session authorization supabase_auth_admin')
}

const asUser = async (userId) => {
  await db.exec('set session authorization authenticated')
  await q(`select set_config('request.jwt.claim.sub', $1, false)`, [userId ?? ''])
}

// --- fixtures --------------------------------------------------------------

const createAuthUser = async (email, name) => {
  await asAuthAdmin()
  const result = await q(
    `insert into auth.users (email, raw_user_meta_data)
     values ($1, jsonb_build_object('full_name', $2::text))
     returning id`,
    [email, name],
  )
  return result.rows[0].id
}

const makeUser = async (email, name, role, status = 'approved') => {
  const id = await createAuthUser(email, name)
  await asSystem()
  await q(
    `update public.profiles
        set role = $2::public.user_role,
            status = $3::public.account_status,
            approved_at = case when $3 = 'approved' then now() else null end
      where id = $1`,
    [id, role, status],
  )
  return id
}

const insertPost = async (authorId, title, visibility) => {
  const result = await q(
    `insert into public.posts (author_id, title, content, visibility)
     values ($1, $2, 'behavioural test body', $3::public.post_visibility)
     returning id`,
    [authorId, title, visibility],
  )
  return result.rows[0].id
}

const visiblePosts = async () => {
  const result = await q(`select visibility from public.posts`)
  return result.rows.map((row) => row.visibility).sort()
}

// --- bootstrap a minimal Supabase-like environment -------------------------

await db.exec(`
  create schema auth;

  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
  );

  create or replace function auth.uid()
  returns uuid
  language sql
  stable
  as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;

  create role anon nologin;
  create role authenticated nologin;
  create role supabase_auth_admin nologin;

  grant usage on schema auth to anon, authenticated, supabase_auth_admin;
  grant select, insert on auth.users to supabase_auth_admin;
`)

// --- apply the migration ---------------------------------------------------

await test('migration applies cleanly', async () => {
  const sql = readFileSync(MIGRATION, 'utf8')
  await db.exec(sql)
})

await test('registration applicant-kind migration applies cleanly', async () => {
  const sql = readFileSync(MIGRATION_APPLICANT, 'utf8')
  await db.exec(sql)
})

await test('comments moderation migration applies cleanly', async () => {
  const sql = readFileSync(MIGRATION_COMMENTS, 'utf8')
  await db.exec(sql)
})

await test('reactions migration applies cleanly', async () => {
  const sql = readFileSync(MIGRATION_REACTIONS, 'utf8')
  await db.exec(sql)
})

await test('search migration applies cleanly', async () => {
  const sql = readFileSync(MIGRATION_SEARCH, 'utf8')
  await db.exec(sql)
})

// --- registration lock -----------------------------------------------------

const adminId = await makeUser('admin@test.local', 'Test Admin', 'admin')
const paidId = await makeUser('paid@test.local', 'Paid Student', 'paid_student')
const userId = await makeUser('user@test.local', 'Regular User', 'user')
const leaverId = await makeUser('leaver@test.local', 'Leaving User', 'user')

// --- BTLDIT batch registry + "who are you?" registration fields -------------

await test('batch registry is seeded with Batch 1 and Batch 2', async () => {
  await asSystem()
  const result = await q(`select name from public.batches order by name`)
  expect(result.rows.length === 2, `expected 2 seeded batches, got ${result.rows.length}`)
  expect(result.rows.map((r) => r.name).join(',') === 'Batch 1,Batch 2', 'seed names mismatch')
})

await test('anonymous visitors can read batches (pre-auth registration form)', async () => {
  await db.exec('set session authorization anon')
  const result = await q(`select count(*)::int as n from public.batches`)
  expect(result.rows[0].n >= 2, 'anon could not read the batch registry')
})

await test('non-admin cannot add a batch', async () => {
  await asUser(userId)
  await expectError(
    `insert into public.batches (name) values ('Batch 99')`,
    [],
    /row-level security|42501|permission/i,
  )
})

await test('admin can add a batch, and the public can then read it', async () => {
  await asUser(adminId)
  await q(`insert into public.batches (name) values ('Batch 3')`)
  await db.exec('set session authorization anon')
  const result = await q(`select count(*)::int as n from public.batches where name = 'Batch 3'`)
  expect(result.rows[0].n === 1, 'anon could not read the new batch')
  await asSystem()
  await q(`delete from public.batches where name = 'Batch 3'`)
})

await test('admin approval copies "who are you?" answers onto the profile', async () => {
  await asUser(adminId)
  await q(`insert into public.registration_requests
    (full_name, email, phone, nid_number, passport_file_name, video_file_name,
     applicant_kind, batch_name)
    values ('Batch Applicant', 'batch-applicant@test.local', '01711112222',
            '1999111222333', 'p.jpg', 'v.mp4', 'btldit_student', 'Batch 2')`)
  await asSystem()
  const inserted = await q(
    `select id from public.registration_requests where email = 'batch-applicant@test.local'`,
  )
  expect(inserted.rows.length === 1, 'test application was not created')
  const requestId = inserted.rows[0].id

  const applicantId = await createAuthUser('batch-applicant-user@test.local', 'Batch Applicant User')
  await asSystem()
  await q(
    `update public.registration_requests set user_id = $1 where id = $2`,
    [applicantId, requestId],
  )
  await asUser(adminId)
  await q(`select public.admin_decide_registration($1, true, 'test approve')`, [requestId])
  await asSystem()
  const profile = await q(
    `select applicant_kind, batch_name from public.profiles where id = $1`,
    [applicantId],
  )
  expect(profile.rows[0].applicant_kind === 'btldit_student', 'applicant_kind was not copied')
  expect(profile.rows[0].batch_name === 'Batch 2', 'batch_name was not copied')
})

await test('new auth user gets a pending profile', async () => {
  const applicantId = await createAuthUser('applicant@test.local', 'Applicant')
  await asSystem()
  const result = await q(
    `select status, role from public.profiles where id = $1`,
    [applicantId],
  )
  expect(result.rows.length === 1, 'profile was not created')
  expect(result.rows[0].status === 'pending', 'profile should start pending')
  expect(result.rows[0].role === 'user', 'profile should start as user')
})

await test('admin can close the registration lock and it is audited', async () => {
  await asUser(adminId)
  await q(`select public.admin_set_registration_open(false)`)
  await asSystem()
  const settings = await q(`select registration_open from public.platform_settings`)
  expect(settings.rows[0].registration_open === false, 'lock did not close')
  const logs = await q(
    `select count(*)::int as n from public.admin_logs where action = 'set_registration_open'`,
  )
  expect(logs.rows[0].n === 1, 'lock change was not audited')
})

await test('closed lock blocks auth.users signup', async () => {
  await asAuthAdmin()
  await expectError(
    `insert into auth.users (email, raw_user_meta_data)
     values ('closed@test.local', '{"full_name":"Closed Signup"}')`,
    [],
    /Registration is currently closed/,
  )
})

await test('closed lock blocks anonymous registration application', async () => {
  await db.exec('set session authorization anon')
  await expectError(
    `insert into public.registration_requests
       (full_name, email, phone, nid_number, passport_file_name, video_file_name)
     values ('Closed Applicant', 'closed@test.local', '01700000000',
             '1990123456789', 'id.jpg', 'intro.mp4')`,
    [],
    /row-level security/i,
  )
})

await test('non-admin cannot change the lock', async () => {
  await asUser(userId)
  await expectError(
    `select public.admin_set_registration_open(false)`,
    [],
    /Admin only/,
  )
})

await test('reopened lock allows signup and application', async () => {
  await asUser(adminId)
  await q(`select public.admin_set_registration_open(true)`)

  const id = await createAuthUser('reopened@test.local', 'Reopened Applicant')
  await asSystem()
  expect(Boolean(id), 'signup should succeed when open')

  await db.exec('set session authorization anon')
  await q(
    `insert into public.registration_requests
       (full_name, email, phone, nid_number, passport_file_name, video_file_name)
     values ('Reopened Applicant', 'reopened@test.local', '01700000001',
             '1990123456790', 'id.jpg', 'intro.mp4')`,
  )
})

// --- approval flow ---------------------------------------------------------

await test('approval is admin-only and updates the profile + notification', async () => {
  await asSystem()
  const request = await q(
    `select id from public.registration_requests where email = 'reopened@test.local'`,
  )
  const requestId = request.rows[0].id

  await asUser(userId)
  await expectError(
    `select public.admin_decide_registration($1, true, 'ok')`,
    [requestId],
    /Admin only/,
  )

  await asUser(adminId)
  await q(`select public.admin_decide_registration($1, true, 'verified')`, [requestId])

  await asSystem()
  const req = await q(
    `select status, reviewed_by from public.registration_requests where id = $1`,
    [requestId],
  )
  expect(req.rows[0].status === 'approved', 'request was not approved')
  expect(req.rows[0].reviewed_by === adminId, 'reviewer was not recorded')

  const profile = await q(
    `select p.status, p.approved_at, count(n.id)::int as notifications
       from public.profiles p
       left join public.notifications n on n.user_id = p.id and n.type = 'account'
      where p.email = 'reopened@test.local'
      group by p.status, p.approved_at`,
  )
  expect(profile.rows[0].status === 'approved', 'profile was not approved')
  expect(Boolean(profile.rows[0].approved_at), 'approved_at was not set')
  expect(profile.rows[0].notifications === 1, 'applicant was not notified')
})

// --- visibility matrix -----------------------------------------------------

const paidPublic = await (async () => {
  await asUser(paidId)
  return insertPost(paidId, 'Paid public', 'public')
})()

await test('visibility matrix matches docs/09', async () => {
  await asUser(paidId)
  await insertPost(paidId, 'Paid private', 'private')

  await asUser(userId)
  await insertPost(userId, 'User public', 'public')
  await insertPost(userId, 'User private', 'private')

  await asUser(adminId)
  await insertPost(adminId, 'Admin only', 'admin_only')
  await insertPost(adminId, 'Paid audience', 'paid_students')
  await insertPost(adminId, 'User audience', 'users')

  await asUser(userId)
  expect(
    JSON.stringify(await visiblePosts()) ===
      JSON.stringify(['private', 'public', 'public', 'users']),
    `user saw ${JSON.stringify(await visiblePosts())}`,
  )

  await asUser(paidId)
  expect(
    JSON.stringify(await visiblePosts()) ===
      JSON.stringify(['paid_students', 'private', 'public', 'public']),
    `paid student saw ${JSON.stringify(await visiblePosts())}`,
  )

  await asUser(adminId)
  expect((await visiblePosts()).length === 7, 'admin should see all 7 posts')

  await db.exec('set session authorization anon')
  await expectError(`select * from public.posts`, [], /permission denied/i)
})

await test('cross-user update is blocked by RLS', async () => {
  await asUser(userId)
  const result = await q(
    `update public.posts set title = 'hacked' where id = $1`,
    [paidPublic],
  )
  expect(result.affectedRows === 0, 'user changed another author post')
})

await test('counter and role columns are not client-writable', async () => {
  await asUser(userId)
  await expectError(
    `update public.posts set like_count = 999 where id = $1`,
    [paidPublic],
    /permission denied/i,
  )
  await expectError(
    `update public.profiles set role = 'admin' where id = $1`,
    [userId],
    /permission denied/i,
  )
  await expectError(
    `select email from public.profiles where id = $1`,
    [userId],
    /permission denied/i,
  )
})

// --- likes and comments ----------------------------------------------------

await test('likes are unique, increment the counter and follow visibility', async () => {
  await asUser(userId)
  await q(`insert into public.likes (post_id, user_id) values ($1, $2)`, [
    paidPublic,
    userId,
  ])

  let post = await q(`select like_count from public.posts where id = $1`, [paidPublic])
  expect(post.rows[0].like_count === 1, 'like_count did not increment')

  await expectError(
    `insert into public.likes (post_id, user_id) values ($1, $2)`,
    [paidPublic, userId],
    /duplicate key|unique/i,
  )

  const paidPrivate = await (async () => {
    await asSystem()
    const result = await q(
      `select id from public.posts where title = 'Paid private' limit 1`,
    )
    return result.rows[0].id
  })()

  await asUser(userId)
  await expectError(
    `insert into public.likes (post_id, user_id) values ($1, $2)`,
    [paidPrivate, userId],
    /row-level security/i,
  )
})

await test('comments follow visibility, validate parents and update the counter', async () => {
  await asUser(userId)
  const comment = await q(
    `insert into public.comments (post_id, author_id, content)
     values ($1, $2, 'first comment') returning id`,
    [paidPublic, userId],
  )

  let post = await q(`select comment_count from public.posts where id = $1`, [paidPublic])
  expect(post.rows[0].comment_count === 1, 'comment_count did not increment')

  await q(
    `insert into public.comments (post_id, author_id, parent_id, content)
     values ($1, $2, $3, 'a reply')`,
    [paidPublic, userId, comment.rows[0].id],
  )

  const otherPost = await q(
    `select id from public.posts where title = 'User public' limit 1`,
  )
  await expectError(
    `insert into public.comments (post_id, author_id, parent_id, content)
     values ($1, $2, $3, 'wrong thread')`,
    [otherPost.rows[0].id, userId, comment.rows[0].id],
    /Parent comment does not belong to this post/,
  )

  const paidPrivate = await (async () => {
    await asSystem()
    const result = await q(
      `select id from public.posts where title = 'Paid private' limit 1`,
    )
    return result.rows[0].id
  })()

  await asUser(userId)
  await expectError(
    `insert into public.comments (post_id, author_id, content)
     values ($1, $2, 'should not appear')`,
    [paidPrivate, userId],
    /row-level security/i,
  )
})

await test('hidden comment stays hidden from other users, visible to author and admin', async () => {
  await asUser(paidId)
  const comment = await q(
    `insert into public.comments (post_id, author_id, content)
     values ($1, $2, 'hidden probe comment') returning id`,
    [paidPublic, paidId],
  )
  const id = comment.rows[0].id
  await asUser(adminId)
  await q(`select public.admin_hide_comment($1, 'test hide')`, [id])
  await asUser(userId)
  const byUser = await q(
    `select count(*)::int as n from public.comments where id = $1`,
    [id],
  )
  expect(byUser.rows[0].n === 0, 'hidden comment leaked to a different user')
  await asUser(paidId)
  const byOwner = await q(
    `select count(*)::int as n from public.comments where id = $1`,
    [id],
  )
  expect(byOwner.rows[0].n === 1, 'author could not see their own hidden comment')
  await asUser(adminId)
  const byAdmin = await q(
    `select count(*)::int as n from public.comments where id = $1`,
    [id],
  )
  expect(byAdmin.rows[0].n === 1, 'admin could not see the hidden comment')
})

await test('comment reports: file, block duplicate, admin reads + resolves', async () => {
  await asUser(paidId)
  const comment = await q(
    `insert into public.comments (post_id, author_id, content)
     values ($1, $2, 'report probe comment') returning id`,
    [paidPublic, paidId],
  )
  const id = comment.rows[0].id

  // reporter files a report
  await asUser(userId)
  await q(
    `insert into public.comment_reports (comment_id, post_id, reported_by, reason, detail)
     values ($1, $2, $3, 'spam', 'probe')`,
    [id, paidPublic, userId],
  )
  // duplicate open report from the same reporter is rejected by the partial unique index
  await expectError(
    `insert into public.comment_reports (comment_id, post_id, reported_by, reason)
     values ($1, $2, $3, 'spam')`,
    [id, paidPublic, userId],
    /duplicate key|unique/i,
  )
  // non-admin cannot read the report (RLS yields zero rows, not an error)
  await asUser(paidId)
  const invisible = await q(
    `select count(*)::int as n from public.comment_reports where comment_id = $1`,
    [id],
  )
  expect(invisible.rows[0].n === 0, 'non-admin could read comment reports')
  // admin can read and resolve
  await asUser(adminId)
  const visible = await q(
    `select count(*)::int as n from public.comment_reports where comment_id = $1`,
    [id],
  )
  expect(visible.rows[0].n === 1, 'admin could not read comment reports')
  await q(
    `update public.comment_reports
       set status = 'resolved', resolved_at = now(), resolved_by = 'Test Admin'
     where comment_id = $1`,
    [id],
  )
  const resolved = await q(
    `select status from public.comment_reports where comment_id = $1`,
    [id],
  )
  expect(resolved.rows[0].status === 'resolved', 'admin could not resolve the report')
})

await test('owner can edit own comment (is_edited + edited_at); other users cannot', async () => {
  await asUser(paidId)
  const comment = await q(
    `insert into public.comments (post_id, author_id, content)
     values ($1, $2, 'edit probe comment') returning id`,
    [paidPublic, paidId],
  )
  const id = comment.rows[0].id
  // another user's update matches zero rows under comments_update_own
  await asUser(userId)
  await q(`update public.comments set content = 'hijacked' where id = $1`, [id])
  await asSystem()
  const check = await q(`select content from public.comments where id = $1`, [id])
  expect(check.rows[0].content === 'edit probe comment', 'another user edited the comment')
  // owner edits with is_edited + edited_at
  await asUser(paidId)
  await q(
    `update public.comments set content = 'edited body', is_edited = true, edited_at = now()
     where id = $1`,
    [id],
  )
  const after = await q(
    `select content, is_edited, edited_at from public.comments where id = $1`,
    [id],
  )
  expect(after.rows[0].content === 'edited body', 'owner could not edit own comment')
  expect(after.rows[0].is_edited === true, 'is_edited was not set')
  expect(Boolean(after.rows[0].edited_at), 'edited_at was not set')
})

// --- reactions (Part 4 — 11_Likes.md §25–32) ----------------------------------

await test('reaction_kind enum + likes.reaction column (default like) exist', async () => {
  await asSystem()
  const result = await q(
    `select reaction from public.likes where post_id = $1 and user_id = $2`,
    [paidPublic, userId],
  )
  expect(result.rows.length === 1, 'fixture like row is missing')
  expect(
    result.rows[0].reaction === 'like',
    'legacy row did not default to like',
  )
})

// Fresh target post authored by the paid student — reaction counts stay isolated.
const reactionTarget = await (async () => {
  await asUser(paidId)
  return insertPost(paidId, 'Reaction target', 'public')
})()

await test('set_reaction adds, then is idempotent, then changes (counter invariant)', async () => {
  await asUser(userId)
  const added = await q(`select public.set_reaction($1, 'like') as action`, [reactionTarget])
  expect(added.rows[0].action === 'added', 'first add was not added')
  let post = await q(`select like_count from public.posts where id = $1`, [reactionTarget])
  expect(post.rows[0].like_count === 1, 'counter did not increment on add')

  const noop = await q(`select public.set_reaction($1, 'like') as action`, [reactionTarget])
  expect(noop.rows[0].action === 'unchanged', 'same reaction was not a no-op')
  post = await q(`select like_count from public.posts where id = $1`, [reactionTarget])
  expect(post.rows[0].like_count === 1, 'no-op moved the counter')

  const changed = await q(`select public.set_reaction($1, 'love') as action`, [reactionTarget])
  expect(changed.rows[0].action === 'changed', 'change not detected')
  const row = await q(
    `select reaction from public.likes where post_id = $1 and user_id = $2 and deleted_at is null`,
    [reactionTarget, userId],
  )
  expect(row.rows[0].reaction === 'love', 'reaction not updated')
  post = await q(`select like_count from public.posts where id = $1`, [reactionTarget])
  expect(post.rows[0].like_count === 1, 'change moved the counter')
})

await test('remove_reaction soft-deletes only the caller’s ACTIVE row (idempotent)', async () => {
  await asUser(userId)
  const removed = await q(`select public.remove_reaction($1) as action`, [reactionTarget])
  expect(removed.rows[0].action === 'removed', 'remove was not removed')
  const post = await q(`select like_count from public.posts where id = $1`, [reactionTarget])
  expect(post.rows[0].like_count === 0, 'counter did not decrement on remove')
  const again = await q(`select public.remove_reaction($1) as action`, [reactionTarget])
  expect(again.rows[0].action === 'unchanged', 'second remove was not a no-op')
})

await test('remove → re-add inserts a NEW row; the dead one stays the audit trail', async () => {
  await asUser(userId)
  const readded = await q(`select public.set_reaction($1, 'like') as action`, [reactionTarget])
  expect(readded.rows[0].action === 'added', 're-add was not added')
  // Soft-deleted rows are hidden from client SELECT by design (likes_select_visible);
  // the audit trail is only visible to the owner/admin — verify as system.
  await asSystem()
  const rows = await q(
    `select count(*)::int as n, count(*) filter (where deleted_at is null)::int as active
       from public.likes where post_id = $1 and user_id = $2`,
    [reactionTarget, userId],
  )
  expect(
    rows.rows[0].n === 2 && rows.rows[0].active === 1,
    'expected one dead audit row and one active row',
  )
  const dead = await q(
    `select reaction from public.likes
      where post_id = $1 and user_id = $2 and deleted_at is not null`,
    [reactionTarget, userId],
  )
  expect(
    dead.rows.length === 1 && dead.rows[0].reaction === 'love',
    'dead audit row lost its previous reaction kind',
  )
  await expectError(
    `insert into public.likes (post_id, user_id) values ($1, $2)`,
    [reactionTarget, userId],
    /duplicate key|unique/i,
  )
})

await test('a soft-deleted reaction can never be restored or changed (guard_like_update)', async () => {
  await asSystem()
  const dead = await q(
    `select id from public.likes
      where post_id = $1 and user_id = $2 and deleted_at is not null limit 1`,
    [reactionTarget, userId],
  )
  await expectError(
    `update public.likes set deleted_at = null where id = $1`,
    [dead.rows[0].id],
    /removed like cannot be restored|42501/i,
  )
  await expectError(
    `update public.likes set reaction = 'haha' where id = $1`,
    [dead.rows[0].id],
    /removed reaction cannot be changed|42501/i,
  )
})

await test('set_reaction fails closed: invisible post, disabled post, unapproved account', async () => {
  await asSystem()
  const hidden = await q(`select id from public.posts where title = 'Paid private' limit 1`)
  await asUser(userId)
  await expectError(
    `select public.set_reaction($1, 'like')`,
    [hidden.rows[0].id],
    /not visible|42501/i,
  )

  await asSystem()
  await q(`update public.posts set allow_reactions = false where id = $1`, [reactionTarget])
  await asUser(userId)
  await expectError(
    `select public.set_reaction($1, 'wow')`,
    [reactionTarget],
    /disabled|42501/i,
  )
  await asSystem()
  await q(`update public.posts set allow_reactions = true where id = $1`, [reactionTarget])

  const pendingId = await makeUser('pending@test.local', 'Pending User', 'user', 'pending')
  await asUser(pendingId)
  await expectError(
    `select public.set_reaction($1, 'like')`,
    [paidPublic],
    /not approved|42501/i,
  )
})

await test('§29 rate limit: 30 reactions per minute per user, admins exempt', async () => {
  const heavyId = await makeUser('heavy@test.local', 'Heavy Reactor', 'user')
  const targets = []
  for (let i = 0; i < 31; i += 1) {
    await asUser(adminId)
    targets.push(await insertPost(adminId, `Rate target ${i + 1}`, 'public'))
  }
  await asUser(heavyId)
  for (const target of targets.slice(0, 30)) {
    const added = await q(`select public.set_reaction($1, 'like') as action`, [target])
    expect(added.rows[0].action === 'added', `reaction on ${target} did not return added`)
  }
  const blocked = await q(`select public.set_reaction($1, 'like') as action`, [targets[30]])
  expect(blocked.rows[0].action === 'rate_limited', '31st reaction was not rate-limited')
  const blockedEvents = await q(
    `select count(*)::int as n from public.reaction_events where user_id = $1 and action = 'reaction_blocked'`,
    [heavyId],
  )
  expect(blockedEvents.rows[0].n === 1, 'reaction_blocked event was not logged')
  await asUser(adminId)
  const adminAction = await q(`select public.set_reaction($1, 'like') as action`, [targets[30]])
  expect(adminAction.rows[0].action === 'added', 'admin was rate-limited')
})

await test('§29 rate limit: 15 reaction changes per minute per user', async () => {
  const switcherId = await makeUser('switcher@test.local', 'Reaction Switcher', 'user')
  await asUser(adminId)
  const target = await insertPost(adminId, 'Change rate target', 'public')
  await asUser(switcherId)
  await q(`select public.set_reaction($1, 'like')`, [target])
  // Alternate love/like — every call is a real change.
  for (let i = 0; i < 14; i += 1) {
    const kind = i % 2 === 0 ? 'love' : 'like'
    const changed = await q(
      `select public.set_reaction($1, $2::public.reaction_kind) as action`,
      [target, kind],
    )
    expect(changed.rows[0].action === 'changed', `change ${i + 1} was not a change`)
  }
  const fifteenth = await q(`select public.set_reaction($1, 'love') as action`, [target])
  expect(fifteenth.rows[0].action === 'changed', '15th change was blocked too early')
  const blocked = await q(`select public.set_reaction($1, 'like') as action`, [target])
  expect(blocked.rows[0].action === 'rate_limited', '16th change was not rate-limited')
})

await test('§31 reaction_events log the add/change/remove lifecycle with kinds', async () => {
  const loggerId = await makeUser('logger@test.local', 'Reaction Logger', 'user')
  await asUser(adminId)
  const target = await insertPost(adminId, 'Lifecycle target', 'public')
  await asUser(loggerId)
  await q(`select public.set_reaction($1, 'wow')`, [target])
  await q(`select public.set_reaction($1, 'haha')`, [target])
  await q(`select public.remove_reaction($1)`, [target])
  // Map by action — never depend on created_at ordering (Windows clock ties).
  const events = await q(
    `select action, old_reaction, new_reaction from public.reaction_events
      where user_id = $1 and post_id = $2`,
    [loggerId, target],
  )
  const byAction = new Map(events.rows.map((row) => [row.action, row]))
  expect(byAction.size === 3, `expected 3 distinct actions, got ${events.rows.length}`)
  expect(byAction.get('reaction_added')?.new_reaction === 'wow', 'added event lost the kind')
  expect(
    byAction.get('reaction_changed')?.old_reaction === 'wow' &&
      byAction.get('reaction_changed')?.new_reaction === 'haha',
    'change event lost the kinds',
  )
  expect(
    byAction.get('reaction_removed')?.old_reaction === 'haha',
    'remove event lost the previous kind',
  )
})

await test('reaction_events are append-only: clients cannot insert; owner reads own', async () => {
  await asUser(userId)
  await expectError(
    `insert into public.reaction_events (user_id, post_id, action) values ($1, $2, 'reaction_added')`,
    [userId, paidPublic],
    /permission denied/i,
  )
  const own = await q(
    `select count(*)::int as n from public.reaction_events where user_id = $1`,
    [userId],
  )
  expect(own.rows[0].n >= 1, 'owner cannot read own reaction events')
  await asUser(adminId)
  const all = await q(`select count(*)::int as n from public.reaction_events`)
  expect(all.rows[0].n >= 1, 'admin cannot read the audit trail')
})

// --- profile privacy -------------------------------------------------------

await test('profile_cards hides pending members and private columns', async () => {
  await asUser(userId)

  const cards = await q(`select full_name from public.profile_cards`)
  expect(cards.rows.length >= 4, 'approved profiles missing from view')
  const names = cards.rows.map((row) => row.full_name)
  expect(!names.includes('Applicant'), 'pending applicant leaked into the view')
  expect(names.includes('Reopened Applicant'), 'newly approved profile missing')

  await expectError(
    `select email from public.profile_cards`,
    [],
    /column .* does not exist|permission denied/i,
  )
})

// --- notifications ---------------------------------------------------------

await test('notifications are owner/admin readable and not client-insertable', async () => {
  await asUser(leaverId)
  await expectError(
    `insert into public.notifications (user_id, title, body)
     values ($1, 'fake', 'fake')`,
    [leaverId],
    /permission denied/i,
  )

  await asUser(adminId)
  const all = await q(`select count(*)::int as n from public.notifications`)
  expect(all.rows[0].n >= 2, 'admin audit view cannot read notifications')
})

// --- Trust - Draft deletion ------------------------------------------------

await test('deletion request moves to Trust-Draft and keeps an admin-only snapshot', async () => {
  await asSystem()
  await q(
    `insert into public.profile_kyc (profile_id, nid_number, passport_file_name, video_file_name)
     values ($1, '1990123456789', 'leaver-id.jpg', 'leaver-intro.mp4')`,
    [leaverId],
  )

  await asUser(leaverId)
  const result = await q(
    `select public.request_account_deletion('I no longer need this account') as id`,
  )
  const requestId = result.rows[0].id

  let profile = await q(`select status from public.profiles where id = $1`, [leaverId])
  expect(profile.rows[0].status === 'deletion_requested', 'status was not set')

  await expectError(
    `select public.request_account_deletion('A second pending request')`,
    [],
    /Only approved accounts|duplicate key|unique/i,
  )

  // The RPC's approved-only guard fires first on a repeat call, so prove the
  // one-pending-request rule directly with a system insert.
  await asSystem()
  await expectError(
    `insert into public.deletion_requests (user_id, reason)
     values ($1, 'A second pending request')`,
    [leaverId],
    /duplicate key|unique/i,
  )

  const hidden = await q(`select count(*)::int as n from public.audit_snapshots`)
  expect(hidden.rows[0].n === 0, 'non-admin can read audit snapshots')

  await asUser(adminId)
  await q(`select public.admin_decide_deletion($1, true)`, [requestId])

  await asSystem()
  const snapshot = await q(
    `select full_name, nid_number, role, snapshot from public.audit_snapshots where user_id = $1`,
    [leaverId],
  )
  expect(snapshot.rows.length === 1, 'Trust-Draft snapshot was not written')
  expect(snapshot.rows[0].nid_number === '1990123456789', 'snapshot lost KYC data')
  expect(
    snapshot.rows[0].snapshot.profile.full_name === 'Leaving User',
    'snapshot payload is incomplete',
  )

  profile = await q(
    `select status, deleted_at from public.profiles where id = $1`,
    [leaverId],
  )
  expect(profile.rows[0].status === 'trust_draft', 'profile is not in Trust-Draft')
  expect(Boolean(profile.rows[0].deleted_at), 'profile was not soft-deleted')

  const request = await q(
    `select status from public.deletion_requests where id = $1`,
    [requestId],
  )
  expect(request.rows[0].status === 'approved', 'request was not approved')

  const adminOnly = await q(`select count(*)::int as n from public.audit_snapshots`)
  expect(adminOnly.rows[0].n === 1, 'admin cannot read the snapshot')
})

// --- search backend (spec 13_Search.md Part 4) -----------------------------

// Keyword-unique fixtures so every assertion stays deterministic no matter
// what the earlier suites created.
const searchProbePost = await (async () => {
  await asUser(userId)
  return insertPost(userId, 'Search probe zxquniprobe public', 'public')
})()
await asUser(userId)
await insertPost(userId, 'Search probe zxquniprobe private', 'private')
await asUser(adminId)
await insertPost(adminId, 'Search probe zxquniprobe adminonly', 'admin_only')
await asSystem()
await q(
  `insert into public.posts (author_id, title, content, visibility, deleted_at)
   values ($1, 'Search probe zxquniprobe deleted', 'behavioural test body', 'public', now())`,
  [userId],
)

await test('search validation rejects short and oversized queries', async () => {
  await asUser(userId)
  await expectError(
    `select public.search_posts('a')`,
    [],
    /at least 2 characters/,
  )
  await expectError(
    `select public.search_posts(repeat('x', 101))`,
    [],
    /too long/,
  )
})

await test('authentication is required for search', async () => {
  await q(`select set_config('request.jwt.claim.sub', '', false)`)
  await db.exec('set session authorization anon')
  await expectError(
    `select public.search_posts('probe', 5)`,
    [],
    /permission denied|Authentication required/i,
  )
  await asUser(userId)
})

await test('unapproved account cannot search', async () => {
  const pendingSearchId = await makeUser('pendingsearch@test.local', 'Pending Probe', 'user', 'pending')
  await asUser(pendingSearchId)
  await expectError(
    `select public.search_posts('probe', 5)`,
    [],
    /not approved/i,
  )
})

await test('search_posts matches, enforces visibility and hides soft-deleted', async () => {
  await asUser(userId)
  const result = await q(`select title from public.search_posts('zxquniprobe', 10)`)
  const titles = result.rows.map((row) => row.title)
  expect(titles.includes('Search probe zxquniprobe public'), 'public probe post missing')
  expect(
    titles.includes('Search probe zxquniprobe private'),
    'own private post missing',
  )
  expect(
    !titles.includes('Search probe zxquniprobe adminonly'),
    'admin-only post leaked to a member',
  )
  expect(
    !titles.includes('Search probe zxquniprobe deleted'),
    'soft-deleted post leaked',
  )
  await asUser(adminId)
  const adminResult = await q(`select title from public.search_posts('zxquniprobe', 10)`)
  const adminTitles = adminResult.rows.map((row) => row.title)
  expect(
    adminTitles.includes('Search probe zxquniprobe adminonly'),
    'admin cannot search admin-only posts',
  )
})

await test('search_comments finds replies, excludes the hidden one', async () => {
  await asUser(userId)
  const top = await q(
    `insert into public.comments (post_id, author_id, content)
     values ($1, $2, 'zxquniprobe visible comment') returning id`,
    [searchProbePost, userId],
  )
  await asUser(paidId)
  await q(
    `insert into public.comments (post_id, author_id, parent_id, content)
     values ($1, $2, $3, 'zxquniprobe nested reply')`,
    [searchProbePost, paidId, top.rows[0].id],
  )
  await asUser(paidId)
  const hidden = await q(
    `insert into public.comments (post_id, author_id, content)
     values ($1, $2, 'zxquniprobe hidden comment') returning id`,
    [paidPublic, paidId],
  )
  await asUser(adminId)
  await q(`select public.admin_hide_comment($1, 'hidden for search test')`, [
    hidden.rows[0].id,
  ])
  await asUser(userId)
  const result = await q(
    `select content from public.search_comments('zxquniprobe', 10)`,
  )
  const contents = result.rows.map((row) => row.content)
  expect(contents.includes('zxquniprobe visible comment'), 'visible comment missing')
  expect(contents.includes('zxquniprobe nested reply'), 'nested reply missing')
  expect(
    !contents.includes('zxquniprobe hidden comment'),
    'hidden comment leaked into search',
  )
})

await test('search_users: no email for members; email search for admins only', async () => {
  await makeUser('pending2@test.local', 'Zxquniprobe Pendingmember', 'user', 'pending')
  await asUser(userId)
  const result = await q(`select full_name, email from public.search_users('Zxquniprobe', 10)`)
  expect(
    result.rows.every((row) => row.email === null),
    'member search leaked an email',
  )
  expect(
    !result.rows.some((row) => row.full_name === 'Zxquniprobe Pendingmember'),
    'pending member leaked to a non-admin',
  )
  await asUser(adminId)
  const adminResult = await q(`select email from public.search_users('Zxquniprobe', 10)`)
  expect(
    adminResult.rows.some((row) => row.email === 'pending2@test.local'),
    'admin cannot search email',
  )
})

await test('search_notifications is owner-scoped with read/unread filter', async () => {
  await asSystem()
  await q(
    `insert into public.notifications (user_id, title, body)
     values ($1, 'zxquniprobe notice', 'own body'), ($2, 'zxquniprobe notice', 'other body')`,
    [userId, paidId],
  )
  await asUser(userId)
  const all = await q(`select count(*)::int as n from public.search_notifications('zxquniprobe', 10)`)
  expect(all.rows[0].n === 1, `expected only own notification, got ${all.rows[0].n}`)
  const unread = await q(
    `select count(*)::int as n from public.search_notifications('zxquniprobe', 10, 'unread')`,
  )
  expect(unread.rows[0].n === 1, 'unread filter did not apply')
  const read = await q(
    `select count(*)::int as n from public.search_notifications('zxquniprobe', 10, 'read')`,
  )
  expect(read.rows[0].n === 0, 'read filter did not apply')
  await expectError(
    `select public.search_notifications('zxquniprobe', 10, 'sideways')`,
    [],
    /read filter/,
  )
})

await test('search_global returns all sections and logs exactly one row', async () => {
  await asSystem()
  const before = await q(
    `select count(*)::int as n from public.search_logs where user_id = $1`,
    [userId],
  )
  await asUser(userId)
  const result = await q(`select public.search_global('zxquniprobe', 20) as payload`)
  const payload = result.rows[0].payload
  expect(payload && typeof payload === 'object', 'payload is not an object')
  expect(Array.isArray(payload.posts), 'posts section missing')
  expect(Array.isArray(payload.comments), 'comments section missing')
  expect(Array.isArray(payload.users), 'users section missing')
  expect(payload.total >= 1, 'expected at least one result')
  await asSystem()
  const after = await q(
    `select count(*)::int as n from public.search_logs where user_id = $1`,
    [userId],
  )
  expect(
    after.rows[0].n === before.rows[0].n + 1,
    'search_global did not log exactly one row',
  )
  const logged = await q(
    `select outcome, result_count from public.search_logs
      where user_id = $1 order by created_at desc, id desc limit 1`,
    [userId],
  )
  expect(logged.rows[0].outcome === 'ok', 'logged outcome is not ok')
  expect(
    logged.rows[0].result_count === payload.total,
    'logged result_count does not match the payload',
  )
})

await test('admin_search refuses members and the denial is logged', async () => {
  await asUser(userId)
  const result = await q(`select public.admin_search('zxquniprobe', 5) as payload`)
  const payload = result.rows[0].payload
  expect(
    payload?.error === 'Admin access required',
    `expected an Admin access required error payload, got: ${JSON.stringify(payload)}`,
  )
  await asSystem()
  const logged = await q(
    `select outcome from public.search_logs
      where user_id = $1 and search_type = 'admin'
      order by created_at desc, id desc limit 1`,
    [userId],
  )
  expect(logged.rows[0].outcome === 'denied', 'denied admin search was not logged')
})

await test('admin_search works for admins and is logged', async () => {
  await asUser(adminId)
  const result = await q(`select public.admin_search('zxquniprobe', 10) as payload`)
  const payload = result.rows[0].payload
  expect(payload && Array.isArray(payload.posts), 'admin payload missing posts')
  expect(payload.total >= 1, 'admin search found nothing')
  await asSystem()
  const logged = await q(
    `select outcome from public.search_logs
      where user_id = $1 and search_type = 'admin'
      order by created_at desc, id desc limit 1`,
    [adminId],
  )
  expect(logged.rows[0].outcome === 'ok', 'admin search was not logged ok')
})

await test('search_logs: members read/write nothing; admin reads + analytics + purge', async () => {
  await asUser(userId)
  const visible = await q(`select count(*)::int as n from public.search_logs`)
  expect(visible.rows[0].n === 0, 'member can read the admin-only audit log')
  await expectError(
    `insert into public.search_logs (user_id, search_type, query) values ($1, 'global', 'forge')`,
    [userId],
    /permission|row-level|RLS/i,
  )
  await expectError(
    `select public.purge_search_logs(30)`,
    [],
    /Admin access required/i,
  )
  await expectError(
    `select public.admin_search_analytics(30)`,
    [],
    /Admin access required/i,
  )
  await asUser(adminId)
  const adminView = await q(`select count(*)::int as n from public.search_logs`)
  expect(adminView.rows[0].n >= 1, 'admin cannot read search_logs')
  const analytics = await q(`select public.admin_search_analytics(30) as payload`)
  const payload = analytics.rows[0].payload
  expect(payload.total_searches >= 1, 'analytics does not count searches')
  expect(typeof payload.by_type === 'object', 'analytics by_type map missing')
  const purged = await q(`select public.purge_search_logs(3650) as n`)
  expect(typeof purged.rows[0].n === 'number', 'purge did not return a count')
  await asSystem()
  const purgeEvent = await q(
    `select action from public.admin_logs
      where action = 'search_logs_purged'
      order by created_at desc, id desc limit 1`,
  )
  expect(purgeEvent.rows.length === 1, 'purge did not write admin_logs')
})

// --- summary ---------------------------------------------------------------

await db.close()

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
