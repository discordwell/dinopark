/** Nothing of the island of areas on the plain address: none of its rules, its look or its words is loaded by the page before `?areas=` opens it. */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..', '..')

function staticGraph(entry: string): string[] {
  const seen = new Set<string>(), todo = [resolve(root, entry)]
  while (todo.length) {
    const file = todo.pop()!
    if (seen.has(file)) continue
    seen.add(file)
    const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    for (const m of code.matchAll(/^\s*(?:import|export)\s[^;'"]*?from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]/gm)) {
      const to = (m[1] ?? m[2]!).startsWith('.') ? resolve(dirname(file), m[1] ?? m[2]!) : null
      if (to && existsSync(to)) todo.push(to)
    }
  }
  return [...seen].map((f) => relative(root, f))
}

describe('the plain address and the island of areas', () => {
  it('loads none of it before its own address asks for it', () => {
    const graph = staticGraph('src/game/main.ts')
    expect(graph.length).toBeGreaterThan(50)
    expect(graph.filter((f) => /^src\/(game\/areas|core\/areas|assets\/looks\/brochure\/areas)\/|^src\/core\/data\/areas\.ts$/.test(f))).toEqual([])
  })
  it('is opened by one dynamic import behind ?areas=, and is named nowhere on the page', () => {
    const main = readFileSync(join(root, 'src/game/main.ts'), 'utf8')
    expect(main.match(/areas\/startAreas/g)).toHaveLength(1)
    expect(main).toMatch(/params\.has\('areas'\)\) \{\s*\/\/[^\n]*\n\s*const \{ startAreas \} = await import\('\.\/areas\/startAreas\.ts'\)/)
    expect(readFileSync(join(root, 'index.html'), 'utf8')).not.toMatch(/areas=/)
  })
})
