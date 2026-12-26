// What the resorts' windows look out on, and what a door would take more with a pool in every pen before one, where the window has it in sight (R383):
//   node tools/areas/windows.ts [seeds 1-24] [days 6,16]
import { readIsle, viewCells } from '../../src/core/areas/reading.ts'
import { tryAct } from '../../src/core/areas/acts.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import { lent } from '../../src/core/areas/site.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { RESORT } from '../../src/core/data/areas.ts'
import { penById, type FbPark } from '../../src/core/frontback/park.ts'
import { cornerSpot, refusedAt, spotAt, sxOf, syOf } from '../../src/core/frontback/pieces.ts'

const [a, b] = (process.argv[2] ?? '1-24').split('-').map(Number) as [number, number?], days = (process.argv[3] ?? '6,16').split(',').map(Number)
const at = (xs: readonly number[], q: number): number => [...xs].sort((x, y) => x - y)[Math.min(xs.length - 1, Math.floor(xs.length * q))] ?? NaN
/** A pool in a pen, on a square a window looks over. */
function pool(park: FbPark, pen: number, seen: readonly number[]) {
  for (const c of seen) if (park.owner[c] === pen) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const at = cornerSpot(c), put = { kind: 'pool' as const, spot: spotAt(sxOf(at) + x, syOf(at) + y), turn: penById(park, pen)!.turn, look: 0, ink: 0 }
    if (!refusedAt(park, put)) return { type: 'decor' as const, put: [put], take: [] }
  }
  return null
}
const three = (xs: readonly number[], d = 2): string => `${at(xs, 0.1).toFixed(d)} / ${at(xs, 0.5).toFixed(d)} / ${at(xs, 0.9).toFixed(d)}`
for (const day of days) {
  const views = [0, 0, 0, 0], after = [0, 0, 0, 0], room: number[] = [], roomThen: number[] = [], moreM: number[] = [], share: number[] = [], costM: number[] = [], pens: number[] = []
  for (let seed = a; seed <= (b ?? a); seed++) {
    let isle: Isle = { ...playIsle(seed, landingZoo(seed), 'sensible', day).isle, cashM: 900 }
    const was = readIsle(isle)
    let n = 0, cost = 0
    for (const area of was.areas) for (const r of area.resorts) for (const id of r.sees) {
      const site = isle.areas.find((x) => x.id === area.area.id)!, act = pool(lent(site, isle.day), id, viewCells(r.resort)), t = act && tryAct(isle, { do: 'site', area: area.area.id, action: act })
      if (t?.ok) { n++; cost += t.priceM; isle = { ...t.isle, cashM: 900 } }
    }
    const now = readIsle(isle)
    for (const [read, of] of [[was, views], [now, after]] as const) for (const x of read.areas) for (const r of x.resorts) of[Math.min(RESORT.viewsMost, r.views.length)]!++
    room.push(was.roomM); roomThen.push(now.roomM); moreM.push(now.takesM - was.takesM); share.push((now.takesM - was.takesM) / was.takesM); costM.push(cost); pens.push(n)
  }
  console.log(`day ${day}: resorts with 0, 1, 2, 3 things before their windows: ${views.join(' ')}; with a pool in every pen before one: ${after.join(' ')}`)
  console.log(`  a room, $M: ${three(room, 3)} -> ${three(roomThen, 3)}; pools ${three(pens, 0)} for $M ${three(costM)}; the island takes more a day, $M: ${three(moreM)}, of all it takes ${three(share, 3)}`)
}
