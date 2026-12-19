/**
 * Nothing of the island's first screen on the plain address (the brief, round one: "no button, no link, no preloaded
 * picture or module, no word" until 07's step 10). Beside the builder's plainAddress.test.ts, which holds the move off
 * it, this walks the plain page's static imports and holds that none of the island's screen, its look or its words is
 * among them, that main.ts opens it only by its dynamic import behind `?island=`, and that the page names none of it.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { stripTypeScriptTypes } from 'node:module'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..', '..')

function staticGraph(entry: string): Set<string> {
  const seen = new Set<string>()
  const todo = [resolve(root, entry)]
  while (todo.length) {
    const file = todo.pop()!
    if (seen.has(file)) continue
    seen.add(file)
    const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    for (const m of code.matchAll(/^\s*(?:import|export)\s[^;'"]*?from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]/gm)) {
      const spec = m[1] ?? m[2]!
      if (!spec.startsWith('.')) continue
      const to = resolve(dirname(file), spec)
      if (existsSync(to)) todo.push(to)
    }
  }
  return new Set([...seen].map((f) => relative(root, f)))
}

const ISLAND_SCREEN = [/^src\/game\/island\//, /^src\/assets\/looks\/brochure\/island\//, /^src\/core\/data\/islandLook\.ts$/, /^src\/core\/island\//, /^src\/core\/data\/island\.ts$/]

describe("the plain address and the island's screen", () => {
  const graph = staticGraph('src/game/main.ts')

  it("reaches none of the island's screen, its look or its rules by static imports", () => {
    expect(graph.size).toBeGreaterThan(50)
    expect([...graph].filter((f) => ISLAND_SCREEN.some((re) => re.test(f)))).toEqual([])
  })

  it('opens the island only by its dynamic import, behind ?island=', () => {
    const main = readFileSync(join(root, 'src/game/main.ts'), 'utf8')
    expect(main).toMatch(/params\.has\('island'\)\) \{\s*\/\/[^\n]*\n\s*const \[\{ openIsland \}, \{ landingZoo \}\] = await Promise\.all\(\[import\('\.\/island\/islandScreen\.ts'\), import\('\.\/island\/islandStart\.ts'\)\]\)/)
  })

  it("carries none of the island's words in what the plain page loads", () => {
    // What ships: each file's code with its types and comments erased (art/island's `IslandPiece` names are a type only).
    const shipped = (f: string): string =>
      stripTypeScriptTypes(readFileSync(join(root, f), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    const words = /megazoo|Island council|Airstrip|Drop the crates|dirt cheap|guests in beds/i
    expect([...graph].filter((f) => f.endsWith('.ts') && words.test(shipped(f)))).toEqual([])
  })

  it('links nothing of the island from the page', () => {
    const page = readFileSync(join(root, 'index.html'), 'utf8')
    expect(page).not.toMatch(/island=|islandScreen|megazoo|council/i)
  })
})
