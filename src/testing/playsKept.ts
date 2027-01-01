/**
 * The games scripted players make, kept for the next test file that asks for the same: of half an hour of playing in the tests of the islands a third had been played by another file before, one zoo forty-one times
 * (2027-01-01). vite.config.ts names this file as what runs before each test file; no page and no tool has it.
 *
 * A game is kept under what it was asked for and under all the code of the rules, so that a changed rule plays anew. Within one test file the second asking for a game plays it: a test that plays twice and
 * compares still does.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { keepPlaysBy } from '../core/playsBy.ts'

const ROOT = join(import.meta.dirname, '../..'), KEPT = join(ROOT, 'node_modules/.cache/plays')
/** Where the rules' code lies: whatever of ours a file of src/core comes to by its imports is in one of these. */
export const RULES = ['src/core', 'src/contract', 'src/level', 'src/testing'] as const
/** Days a game is kept that nobody asks for any more. */
const DAYS = 2

let rules: string | null = null
/** All of the rules' code in a word: a tenth of a second, asked only by a test file that plays. */
function rulesNow(): string {
  if (rules !== null) return rules
  const sum = createHash('sha1').update(process.version)
  for (const dir of RULES) for (const name of (readdirSync(join(ROOT, dir), { recursive: true }) as string[]).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).sort()) sum.update(name).update(readFileSync(join(ROOT, dir, name)))
  rules = sum.digest('hex').slice(0, 16)
  const old = Date.now() - DAYS * 86_400_000
  for (const of of existsSync(KEPT) ? readdirSync(KEPT) : []) if (of !== rules && statSync(join(KEPT, of)).mtimeMs < old) rmSync(join(KEPT, of), { recursive: true, force: true })
  mkdirSync(join(KEPT, rules), { recursive: true })
  return rules
}

/** What was asked for, in words: two that are alike are so whether they come out of the store or were just played. */
const inWords = (of: readonly unknown[]): string => JSON.stringify(of, (_, v: unknown) => (ArrayBuffer.isView(v) ? [v.constructor.name, ...(v as Uint8Array)] : v instanceof Map || v instanceof Set ? [v.constructor.name, ...v] : Object.is(v, -0) ? '-0' : v))
const asked = new Set<string>()
keepPlaysBy((what, of, play) => {
  const name = `${what}-${createHash('sha1').update(inWords(of)).digest('hex').slice(0, 20)}`, file = join(KEPT, rulesNow(), name)
  if (!asked.has(name) && existsSync(file)) { asked.add(name); return deserialize(readFileSync(file)) as ReturnType<typeof play> }
  asked.add(name)
  const game = play(), part = `${file}.${process.pid}`
  const { run: _run, ...kept } = game as { run?: unknown }
  writeFileSync(part, serialize(what === 'isle' ? kept : game))
  renameSync(part, file)
  return game
})
