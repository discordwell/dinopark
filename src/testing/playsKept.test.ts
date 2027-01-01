/** A game kept between test files is played anew once a rule is another: only so long as all the code of the rules is in its key (2027-01-01: src/level was not, and the land of a zone lies by it). */
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { expect, it } from 'vitest'
import { RULES } from './playsKept.ts'

const ROOT = join(import.meta.dirname, '../..')

it('knows a kept game by all the code it was played by', () => {
  // From every file of the rules on, by what each reads.
  const open = (readdirSync(join(ROOT, 'src/core'), { recursive: true }) as string[]).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts')).map((f) => join(ROOT, 'src/core', f)), read = new Set(open)
  for (const f of open) for (const m of readFileSync(f, 'utf8').matchAll(/(?:from|import\()\s*'(\.[^']+\.ts)'/g)) { const to = resolve(f, '..', m[1]!); if (!read.has(to)) { read.add(to); open.push(to) } }
  expect(read.size).toBeGreaterThan(900)
  expect([...read].map((f) => relative(ROOT, f)).filter((f) => !RULES.some((dir) => f.startsWith(`${dir}/`)))).toEqual([])
})
