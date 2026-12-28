/**
 * An island of squares with a zone of every kind, bought as a scripted player buys them and with nothing on it: for a test that lays a road between two of his zones, or needs one's id, and no pens in it.
 * Until 2026-12-28 the tests of the night's roads named the areas of before 270 (`from: 'stables'`), and played roads between places no island has.
 */
import { areaAct, landIsle } from '../areas/acts.ts'
import { nextLand } from '../areas/landPlayers.ts'
import { zonesOn, type Isle } from '../areas/state.ts'
import { HEART, KINDS, heartOf, kindOf, type HeartId, type HeartSpec, type Kind } from '../data/areas.ts'
import type { Use } from '../data/squares.ts'
import type { ZoneOn } from '../squares/zones.ts'
import { withKind, type ZoneThere } from './isleWith.ts'

function bought(): Isle {
  let isle: Isle = { ...landIsle(2, { cashM: 1e5, crates: [] }) }
  for (let next = nextLand(isle, 'squares'); next !== null && isle.areas.length < 7; next = nextLand(isle, 'squares')) {
    const out = areaAct(isle, next.act)
    if (!out.ok) throw new Error(`the scripted player cannot buy ${JSON.stringify(next.act)}`)
    isle = out.isle
  }
  for (const kind of KINDS) if (!isle.areas.some((a) => kindOf(a.id) === kind)) isle = withKind(isle, kind, 0).isle
  return isle
}
/** The landing of an island and one zone on those squares, bought, with so much left in his purse. `flat`: all of the island's ground is open. */
export function onSquares(seed: number, use: Use, squares: readonly number[], cashM: number, flat = false): ZoneThere {
  const out = areaAct({ ...landIsle(seed, { cashM: 1e5, crates: [] }), cashM: 1e5 }, { do: 'zone', use, squares })
  if (!out.ok) throw new Error(`${use} cannot be bought on ${squares.join(', ')} of island ${seed}: ${JSON.stringify(out.refusal)}`)
  const areas = out.isle.areas.map((a) => (flat ? { ...a, site: { ...a.site, terrain: a.site.terrain.map(() => 'open' as const) } } : a)), area = areas.at(-1)!
  return { isle: { ...out.isle, areas, cashM }, id: area.id, area }
}
/** An island and a block of six squares on it where a zone's house was fitted at the very place the plan of its kind has it (found among islands 1 to 90, 2026-12-28). A breeding zone has none: its houses are laid otherwise on squares. */
const PLANNED = { stables: [13, [68, 69, 70, 80, 81, 82]], safari: [9, [20, 21, 22, 32, 33, 34]], aviary: [37, [29, 30, 31, 41, 42, 43]] } as const satisfies Partial<Record<Use, readonly [seed: number, squares: readonly number[]]>>
/** That one: for a test that names cells round the house. */
export function asPlanned(use: keyof typeof PLANNED, cashM: number, flat = false): ZoneThere {
  const [seed, squares] = PLANNED[use], there = onSquares(seed, use, squares, cashM, flat), at = (h: HeartSpec): string => h.pieces.map((p) => `${p.what} ${p.x},${p.y}`).join('; ')
  if (at(heartOf(there.area)) !== at(HEART[kindOf(there.id)])) throw new Error(`the house of ${there.id} on island ${seed} stands elsewhere now: ${at(heartOf(there.area))}; look for another block (PLANNED)`)
  return there
}

export const LAND: Isle = bought()
export const ZONES: readonly ZoneOn[] = zonesOn(LAND)
/** The first zone of each kind on it. */
export const AT = Object.fromEntries(KINDS.map((k) => [k, LAND.areas.find((a) => kindOf(a.id) === k)!.id])) as Readonly<Record<Kind, HeartId>>
