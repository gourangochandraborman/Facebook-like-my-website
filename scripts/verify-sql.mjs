// Verifies the Supabase migrations with the real PostgreSQL parser (libpg-query,
// PostgreSQL 18 grammar) plus a few structural checks that the parser cannot see:
// every public table has RLS enabled and at least one policy, and every
// SECURITY DEFINER function pins search_path.
//
// Usage: node scripts/verify-sql.mjs

import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { parse, parsePlPgSQL } from 'libpg-query'

const MIGRATIONS_DIR = 'supabase/migrations'

if (!existsSync(MIGRATIONS_DIR)) {
  console.error(`FAIL: ${MIGRATIONS_DIR} does not exist`)
  process.exit(1)
}

const files = readdirSync(MIGRATIONS_DIR)
  .filter((file) => file.endsWith('.sql'))
  .sort()

if (files.length === 0) {
  console.error(`FAIL: no .sql files in ${MIGRATIONS_DIR}`)
  process.exit(1)
}

let failures = 0
const fail = (message) => {
  failures += 1
  console.error(`FAIL ${message}`)
}

for (const file of files) {
  const path = join(MIGRATIONS_DIR, file)
  const sql = readFileSync(path, 'utf8')

  // 1. Real PostgreSQL grammar.
  let statementCount = 0
  try {
    const result = await parse(sql)
    statementCount = result.stmts.length
    console.log(`PASS ${file}: ${statementCount} statements parse as PostgreSQL 18`)
  } catch (error) {
    fail(`${file}: ${error.message}`)
    continue
  }

  if (!/\bbegin\s*;/i.test(sql) || !/\bcommit\s*;/i.test(sql)) {
    fail(`${file}: migration must be wrapped in begin; ... commit;`)
  }

  // 2. Every table created in public must enable RLS.
  const tables = [
    ...sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z_][a-z0-9_]*)/gi),
  ].map((match) => match[1])

  const uniqueTables = [...new Set(tables)]
  for (const table of uniqueTables) {
    const rls = new RegExp(
      `alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`,
      'i',
    )
    if (!rls.test(sql)) {
      fail(`${file}: public.${table} does not enable row level security`)
    }

    const policy = new RegExp(
      `create\\s+policy\\s+[a-z0-9_]+\\s+on\\s+public\\.${table}\\b`,
      'i',
    )
    if (!policy.test(sql)) {
      fail(`${file}: public.${table} has RLS but no policy (all access denied)`)
    }
  }

  // 3. Validate PL/pgSQL bodies with the same parser, not just the outer DDL.
  const functionPattern =
    /(create\s+or\s+replace\s+function\s+([a-z_.][a-z0-9_.]*)\s*\([^)]*\)([\s\S]*?)\$\$;)/gi
  const functionBlocks = [...sql.matchAll(functionPattern)]

  for (const [, statement, name, attributes] of functionBlocks) {
    try {
      await parsePlPgSQL(statement)
    } catch (error) {
      fail(`${file}: ${name} has an invalid PL/pgSQL body: ${error.message.split('\n')[0]}`)
    }

    // SECURITY DEFINER functions must pin search_path, otherwise a caller's
    // search_path could resolve functions/tables to attacker-controlled objects.
    if (/security\s+definer/i.test(attributes) && !/set\s+search_path/i.test(attributes)) {
      fail(`${file}: ${name} is SECURITY DEFINER but does not set search_path`)
    }
  }

  console.log(
    `INFO ${file}: ${uniqueTables.length} tables, ` +
      `${functionBlocks.length} functions, ` +
      `${[...sql.matchAll(/create\s+policy\s+/gi)].length} policies`,
  )
}

if (failures > 0) {
  console.error(`\n${failures} check(s) failed`)
  process.exit(1)
}

console.log('\nAll SQL checks passed')
