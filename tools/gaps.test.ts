/** A name or a number that goes into a line in plain quotes comes out as its code: "Full: ${sky.flyers.length} of ${a.sky!.room}" stood on a tile (2026-12-28). */
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseAst } from 'vite'
import { expect, it } from 'vitest'

const ROOT = join(import.meta.dirname, '..')
/** Every string in plain quotes of a file that holds a gap. */
function gapsIn(source: string, file = 'x.ts'): string[] {
  const out: string[] = []
  const see = (n: unknown): void => {
    if (Array.isArray(n)) return n.forEach(see)
    if (typeof n !== 'object' || n === null) return
    const { type, value } = n as { type?: unknown; value?: unknown }
    if (type === 'Literal' && typeof value === 'string' && value.includes('${')) out.push(`${file}: ${value.slice(0, 120)}`)
    for (const [k, v] of Object.entries(n)) if (k !== 'parent') see(v)
  }
  see(parseAst(source, { lang: 'ts' }))
  return out
}

it('no line has a gap in plain quotes', () => {
  expect(gapsIn("const a = full ? '<b>Full: ${n}</b>' : `${n}`")).toHaveLength(1)
  expect(globSync('src/{game,core}/**/*.ts', { cwd: ROOT }).filter((f) => !f.endsWith('.test.ts')).flatMap((f) => { const s = readFileSync(join(ROOT, f), 'utf8'); return s.includes("${") ? gapsIn(s, f) : [] })).toEqual([])
})
