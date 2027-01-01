/**
 * The plain address is the whole game (R314), and shows nothing of what comes: what it loads at first is the zoo, and the control screen, the
 * move, the island and the night are each fetched as they come near. This walks the static imports of the page's entry and of the
 * game it opens, and holds that none of those is among them and that the page itself names none of them.
 */
import { existsSync, globSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..', '..')
const main = readFileSync(join(root, 'src/game/main.ts'), 'utf8')

/** Every module `entries` reach by static imports; a type-only import is erased and does not count. */
function staticGraph(...entries: string[]): Set<string> {
  const seen = new Set<string>()
  const todo = entries.map((e) => resolve(root, e))
  while (todo.length) {
    const file = todo.pop()!
    if (seen.has(file)) continue
    seen.add(file)
    const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    for (const m of code.matchAll(/^\s*(?:import|export)\s(?!type\b)([^;'"]*?)from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]/gm)) {
      const named = m[1]?.trim()
      if (named?.startsWith('{') && named.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean).every((s) => s.startsWith('type '))) continue
      const spec = m[2] ?? m[3]!
      const to = spec.startsWith('.') ? resolve(dirname(file), spec) : null
      if (to && existsSync(to)) todo.push(to)
    }
  }
  return new Set([...seen].map((f) => relative(root, f)))
}

describe('the plain address', () => {
  // The bar is fetched with the page, by a word of main.ts's (src/game/bar/seam.ts).
  const graph = staticGraph('src/game/main.ts', 'src/game/running/runDay.ts', 'src/game/bar/bar.ts')
  const reached = (re: RegExp): string[] => [...graph].filter((f) => re.test(f))

  it('opens the whole game, and every other thing only by a word of its own in the address', () => {
    expect(main).toMatch(/\} else \{\s*const \{ playGame \} = await import\('\.\/running\/runDay\.ts'\)/)
    expect(graph.has('src/game/running/runGame.ts')).toBe(true)
    expect(staticGraph('src/game/main.ts').has('src/game/running/runDay.ts')).toBe(false)
    expect(main).toMatch(/params\.has\('areas'\)\) \{\s*const [^\n]*import\('\.\/areas\/startAreas\.ts'\)/)
  })

  it.each([
    ['the control screen or its art', /^src\/game\/control\/|^src\/core\/control\/(escape|crew|crowd|minds|commanders)\b|^src\/core\/view\/control|^src\/assets\/looks\/brochure\/response\//],
    ['the move: its screen', /^src\/game\/move\/moveScreen\b/],
    ['the pages of the front, and the title for who has been through it all', /^src\/game\/front\/(settingsPage|settingsWords|gamesPage|monitor)\b/],
    ['the island: its rules, numbers, screens or art', /^src\/(game|core)\/(areas|island)\/|^src\/core\/data\/(areas|hatchery|island\w*)\.ts$|^src\/assets\/looks\/brochure\/areas\//],
    // But for the one lettering of day and night (2026-12-31), whose names lie by the printed map.
    ['the night: its app, its view, its look, its map', /^src\/game\/(horror|paper(?!\/fonts\/faces\.ts)|scene)\/|^src\/game\/fp\/(?!flight\.ts)|^src\/game\/app\/(hooks|nightPage|cutNight|session|cards)\b|^src\/core\/paper\//],
    ['the night: its rules', /^src\/core\/acts\/|^src\/core\/game\.ts|^src\/core\/breach\/|^src\/core\/view\/(firstPerson|opening\.ts)|^src\/assets\/looks\/brochure\/own[hH]ands/],
    ['the handbook: its page and its text', /^src\/game\/front\/handbook(Page|Html)\b|^src\/core\/view\/handbook/],
    ['the test page: its parks, its islands, its scripted players', /^src\/(core\/)?testing\/|^src\/core\/scripted\/|^src\/game\/app\/(test|dev)|^src\/game\/running\/testDays\b/],
  ])('comes with nothing of %s', (_what, re) => {
    expect(reached(re)).toEqual([])
  })

  it('has the handbook’s last stage from the island alone, which asks first whether he has been through it, and the others only as they are come to', () => {
    const named = globSync('src/**/*.ts', { cwd: root }).filter((f) => !f.endsWith('.test.ts') && /from '[^']*handbookNight|import\('[^']*handbookNight/.test(readFileSync(join(root, f), 'utf8')))
    expect(named).toEqual(['src/game/areas/areasGame.ts'])
    expect(readFileSync(join(root, named[0]!), 'utf8')).toMatch(/further: [^\n]*hasSeat\(r\) \? import\('[^']*handbookNight\.ts'\)[^:]*: \[\]/)
    // What the page and its first part need is fetched with them: no rule or number of the island, of the move or of the breeding is among it.
    const page = [...staticGraph('src/game/front/handbookPage.ts')]
    expect(page).toContain('src/core/view/handbook.ts')
    expect(page.filter((f) => /^src\/(game|core)\/(areas|island|squares|breach|journey)\/|^src\/core\/data\/(areas|hatchery|island\w*|squares|breeding|journey)\.ts$|handbook(Closing|Found|Island|Night)/.test(f))).toEqual([])
    expect(readFileSync(join(root, 'src/game/running/runGame.ts'), 'utf8')).toMatch(/further: \(\) => handbookSoFar\(\{ closes: run\.stage !== 'rounds', found: !!run\.move && stageOf\(run\.move\) !== 'clock' && /)
  })

  it('names nothing of it in the page', () => {
    expect(readFileSync(join(root, 'index.html'), 'utf8')).not.toMatch(/night|island|escape|control|first.person|attack|breach|look speed|\bfp\b|lobby|Tuvalu|DinoTopia|[?&](move|areas|day|park)=/i)
  })
})
