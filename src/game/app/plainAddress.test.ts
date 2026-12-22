/**
 * The plain address shows nothing of the move (R148; the builder's brief, round nineteen, step 4: "No button,
 * link, word or picture of any of it on the plain address"). The move is reached only from the test page,
 * through the test door's dynamic import: this walks the static imports from the page's entry and holds that
 * none of the move's modules (its screen, its script, art's letters) is among them, and that the page itself
 * names none of it.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..', '..')

/** Every module the file at `entry` reaches by static imports (type-only imports too: they are erased, and harmless). */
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

/** The move's modules: none may be reached by the plain page's static imports. */
const MOVE_MODULES = [/^src\/game\/move\//, /^src\/assets\/looks\/brochure\/ui\/move\.ts$/, /^src\/core\/frontback\/move\b/, /^src\/core\/data\/move\b/, /^src\/core\/data\/theMove\b/]

describe('the plain address', () => {
  const graph = staticGraph('src/game/main.ts')

  it('reaches the builder by static imports, and the test door only by its dynamic one', () => {
    expect(graph.has('src/core/view/fbView.ts')).toBe(true)
    expect(graph.has('src/game/app/testDoor.ts')).toBe(false)
  })

  it('reaches none of the move: its screen, its script or its pictures', () => {
    expect([...graph].filter((f) => MOVE_MODULES.some((re) => re.test(f)))).toEqual([])
  })

  it('opens the move only by its dynamic import, behind ?move=', () => {
    const main = readFileSync(join(root, 'src/game/main.ts'), 'utf8')
    expect(main).toMatch(/params\.has\('move'\)\) \{\s*\/\/[^\n]*\n\s*const \{ openMove \} = await import\('\.\/move\/moveScreen\.ts'\)/)
  })

  it('opens the zoo, the move and the island only by its dynamic import, behind 07 step 10\'s switch, which is off', () => {
    const main = readFileSync(join(root, 'src/game/main.ts'), 'utf8')
    expect(graph.has('src/game/app/islandDay.ts')).toBe(false)
    expect(main).toMatch(/^const ISLAND_REPLACES_ROUNDS_4_TO_6 = false$/m)
    expect(main.match(/ISLAND_REPLACES_ROUNDS_4_TO_6/g)).toHaveLength(2)
    expect(main).toMatch(/islandDay && [^\n]*\) \{\s*\/\/[^\n]*\n\s*const \{ playIslandDay \} = await import\('\.\/app\/islandDay\.ts'\)/)
  })

  // home/running-days, 2026-12-22 (R245): the zoo on one clock is `?day=run`'s alone until it is chosen, and the closing year with it.
  it('reaches none of the running zoo, and opens it only by its dynamic import behind ?day=run', () => {
    expect([...graph].filter((f) => /^src\/(?:core|game)\/running\/|^src\/core\/data\/running\b|^src\/core\/view\/run(?:View|Words)\b/.test(f))).toEqual([])
    const main = readFileSync(join(root, 'src/game/main.ts'), 'utf8')
    expect(main).toMatch(/^const runningDay = params\.get\('day'\) === 'run' && /m)
    expect(main).toMatch(/\} else if \(runningDay\) \{\s*\/\/[^\n]*\n\s*const \{ playRunDay \} = await import\('\.\/running\/runDay\.ts'\)/)
  })

  it("carries none of the move's words in what the plain page loads", () => {
    const words = /Tuvalu|DinoTopia|lobbyist|regulatory clock|island is not built|top-rated dinosaur park/i
    expect([...graph].filter((f) => words.test(readFileSync(join(root, f), 'utf8')))).toEqual([])
  })

  // lane/way, 2026-12-19 (R173 (2)): the map's night is the test door's alone until a cold player has got through it. Of the
  // modules the plain page loads, only the test door (reached by its dynamic import) may choose it: nothing else calls
  // withWay or sets `way` on a night.
  it("chooses the map's night nowhere the plain page loads", () => {
    const choosers = [...graph].filter((f) => f !== 'src/core/breach/mapNight.ts' && /\bwithWay\(|\bway: 'map'|\bway: way\b/.test(readFileSync(join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')))
    expect(choosers).toEqual([])
  })

  // home/one-night, 2026-12-22 (R267): the one night is the test page's until the session changes the default, which is this one line.
  it('cuts to the night it had, and loads the one night only by the dynamic import behind that line', () => {
    expect(graph.has('src/core/breach/oneNight.ts')).toBe(false)
    const cut = readFileSync(join(root, 'src/game/app/cutNight.ts'), 'utf8')
    expect(cut).toMatch(/^export const ONE_NIGHT_AT_THE_CUT = false as boolean$/m)
    expect(cut).toMatch(/if \(!on\) return \{ lay: \(cut\) => cut \}\n\s*const \{ [^}]* \} = await import\('\.\.\/\.\.\/core\/breach\/oneNight\.ts'\)/)
  })

  // home/night-face, 2026-12-22 (R264): the night's face is the test door's `&night=one` alone, and the printed map's drawing is
  // loaded only when a level has one.
  it("gives the night its face nowhere the plain page loads, and loads none of the printed map's drawing", () => {
    expect([...graph].filter((f) => f.startsWith('src/game/paper/'))).toEqual([])
    expect([...graph].filter((f) => !/^src\/core\/(paper\/survey|breach\/(nightFace|ownHands))\.ts$/.test(f) && /\bwith(Paper|NoScreen|Face)\(/.test(readFileSync(join(root, f), 'utf8')))).toEqual([])
  })

  // The control screen and the turn of the chair are the running zoo's alone (R268).
  it('reaches none of the control screen or its art', () => {
    expect([...graph].filter((f) => /^src\/game\/control\/|^src\/core\/control\/|^src\/core\/data\/control\b|^src\/core\/view\/control|^src\/assets\/looks\/brochure\/response\//.test(f))).toEqual([])
  })

  it('links nothing of the move from the page', () => {
    const page = readFileSync(join(root, 'index.html'), 'utf8')
    expect(page).not.toMatch(/move=|day=|\bmove\.ts\b|islandDay|lobby|Tuvalu|DinoTopia|regulat/i)
  })
})
