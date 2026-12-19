/**
 * Nothing of the island is reachable from the plain address (core round twelve's brief: "no island screen before 07's
 * step 7; nothing of the island reachable from the plain address"; R155). This walks the static imports from the page's
 * entry and holds that no module of the island's rules or numbers is among them, as the builder's plainAddress.test does
 * for the move.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { expect, it } from 'vitest'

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

const ISLAND = [/^src\/core\/island\//, /^src\/core\/testing\/islands?\w*\.ts$/, /^src\/core\/data\/island(Players)?\.ts$/]

it("reaches none of the island's rules or numbers from the plain page's entry", () => {
  const graph = staticGraph('src/game/main.ts')
  expect(graph.size).toBeGreaterThan(50)
  expect([...graph].filter((f) => ISLAND.some((re) => re.test(f)))).toEqual([])
})
