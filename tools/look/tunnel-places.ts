// Where in the scripted zoos of the test page (running/testDays.ts) a tunnel lies with nothing on it: node tools/look/tunnel-places.ts [from=1] [to=40] [days=14] [--room]
// --room: and what could be built near each grate: pens for which a tunnel is dug (`dug`), and things whose guests' walk goes over the one that is there (`over`). For the pictures of tools/look/tunnels-page.ts.
import type { SpeciesId } from '../../src/contract/park.ts'
import { FB_SPECIES } from '../../src/core/data/frontBack.ts'
import { act, type Action } from '../../src/core/frontback/actions.ts'
import { KIND, TURNS, W, xOf, yOf, type FbPark } from '../../src/core/frontback/park.ts'
import { openToSky } from '../../src/core/frontback/staffWay.ts'
import { isBelow } from '../../src/core/frontback/ways.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { grates } from '../../src/game/builder/staffway.ts'

export interface Room { readonly act: Action; readonly name: string; readonly centre: number; readonly park: FbPark; /** Squares dug for it. */ readonly dug: number; /** Open squares of tunnel its guests' walk goes over. */ readonly over: readonly number[] }
/** Every pen that could stand so near a place, served from below. */
export function roomNear(was: FbPark, x: number, z: number, metres: number): readonly Room[] {
  const rich = { ...was, cashM: 500 }, near = (c: number): boolean => Math.hypot((xOf(c) + 0.5) * 24 - x, (yOf(c) + 0.5) * 24 - z) < metres
  return (['gallimimus', 'triceratops', 'stegosaurus'] as const satisfies readonly SpeciesId[]).flatMap((species) => [...was.kind.keys()].flatMap((corner) => TURNS.flatMap((turn): Room[] => {
    const centre = corner + (FB_SPECIES[species].side >> 1) * (W + 1)
    if (!near(centre)) return []
    const a: Action = { type: 'pen', species, corner, turn, fence: 'wire', way: 'tunnel' }, got = act(rich, a)
    if (!got.ok) return []
    const { park } = got, cells = [...park.kind.keys()]
    return [{ act: a, name: species, centre, park, dug: cells.filter((c) => isBelow(park, c) && !isBelow(was, c)).length, over: cells.filter((c) => openToSky(was, c) && park.kind[c] === KIND.path) }]
  })))
}

if (process.argv[1]?.endsWith('tunnel-places.ts')) {
  const [from = 1, to = 40, days = 14] = process.argv.slice(2).filter((a) => !a.startsWith('--')).map(Number), rooms = process.argv.includes('--room')
  let squares = 0, open = 0, zoos = 0
  for (let seed = from; seed <= to; seed++) {
    const { run: { park } } = playRunning(seed, 'careful', { days, leaves: true, keepers: 'tunnel' }), below = [...(park.below ?? [])].flatMap((p, c) => (p === -2 ? [] : [c])), free = below.filter((c) => openToSky(park, c)), lie = grates(park)
    squares += below.length; open += free.length; zoos += lie.length ? 1 : 0
    if (!lie.length) continue
    console.log(`seed ${seed}: ${below.length} squares, ${free.length} open (${free.map((c) => `${xOf(c)},${yOf(c)}`).join(' ')})`)
    for (const { at } of lie) {
      const near = rooms ? roomNear(park, at.x, at.z, 150) : []
      console.log(`  a grate at ${Math.round(at.x)},${Math.round(at.z)}${rooms ? `: ${near.length} pens fit, ${near.filter((r) => r.dug > 2).length} with more than two squares dug, ${near.filter((r) => r.over.length).length} with a walk over it` : ''}`)
    }
  }
  console.log(`${squares} squares of tunnel, ${open} of them open to the sky; a grate in ${zoos} zoos of ${to - from + 1}`)
}
