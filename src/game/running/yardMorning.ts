/**
 * The morning on which the six keepers stand at their yard and leave it to the player who goes to which animal (R410): where they stand, whom he has spoken to,
 * what they say over their heads, and each on his way along the lane to the animal that is his now. Whose it is, is the rules' (core/running/carers.ts); the words
 * are core/view/carerWords.ts's. No page in it but the points it is told.
 */
import type { EntityView } from '../../contract/view.ts'
import { KEEPER_SIX } from '../../assets/people/keeper.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { cellOf, doorOf, isLane, penById, penEnds, sideOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { carersAsk, yardOf } from '../../core/running/carers.ts'
import { laneTo } from '../../core/running/keepers.ts'
import type { Run } from '../../core/running/state.ts'
import { CARERS, carerSelf, carerTakes } from '../../core/view/carerWords.ts'
import { standsOpen } from './eveningCrowd.ts'

/** Metres between two of them, and from the door to their row; metres a second he walks; pixels round one that are him. */
const APART = 6.4, OUT = 9, WALKS = 13, PICK = 24
/** Seconds one line stands. */
const SAYS = 7, ASKS = 12

interface At { readonly x: number; readonly z: number }
interface One extends At { x: number; z: number; facing: number; way: At[]; /** The animal he has been given, last. */ to: number | null }
export interface YardMorning {
  /** `life`: seconds the zoo went on; `seen`: whether a place is on the page. */
  frame(run: Run, life: number, seconds: number, seen: (x: number, z: number) => boolean): void
  /** They stand there still. */
  here(): boolean
  /** One of them under a point of the page, by his place in ROSTER, or null. */
  at(p: At2, page: (x: number, z: number, y: number) => At2 | null): number | null
  /** Where one of them is, metres; null while none is there. */
  where(who: number): At | null
  /** Whom he has spoken to and not yet sent anywhere. */
  spoken(): number | null
  speaks(who: number | null): void
  /** He was given that pen's animal. */
  goes(run: Run, who: number, pen: number): void
  says(run: Run): { readonly text: string; readonly at: { readonly x: number; readonly z: number; readonly y: number } } | null
  views(half: number, time: number): readonly EntityView[]
}
interface At2 { readonly x: number; readonly y: number }

const middle = (cell: number): At => ({ x: (xOf(cell) + 0.5) * M, z: (yOf(cell) + 0.5) * M })
/** Six places in a row before the door of their yard, on what one can stand on. */
function rowOf(park: FbPark): { readonly at: At; readonly facing: number }[] {
  const yard = yardOf(park)
  if (!yard) return []
  const door = middle(doorOf(yard)), cx = (xOf(yard.corner) + 1) * M, cz = (yOf(yard.corner) + 1) * M, out = Math.hypot(door.x - cx, door.z - cz) || 1, dx = (door.x - cx) / out, dz = (door.z - cz) / out
  const stands = (x: number, z: number): boolean => { const c = cellOf(Math.floor(x / M), Math.floor(z / M)); return standsOpen(park, x, z) || (c >= 0 && isLane(park.kind[c]!)) }
  return ROSTER.map((_, i) => {
    const across = (i - (ROSTER.length - 1) / 2) * APART
    // The nearest to the row that takes him, farther out or nearer to the door.
    for (const step of [0, 5, -4, 10, 15, 20]) for (const aside of [0, 4, -4]) { const x = door.x + dx * (OUT + step) - dz * (across + aside), z = door.z + dz * (OUT + step) + dx * (across + aside); if (stands(x, z)) return { at: { x, z }, facing: Math.atan2(dx, dz) } }
    return { at: { x: door.x - dz * across, z: door.z + dx * across }, facing: Math.atan2(dx, dz) }
  })
}

export function createYardMorning(): YardMorning {
  let six: One[] = [], day = -1, spoken: number | null = null, asked = 0, line: { readonly who: number; readonly text: string; left: number } | null = null
  return {
    frame(run, life, seconds, seen) {
      if (!carersAsk(run)) { six = []; spoken = null; line = null; return }
      if (day !== run.carers!.on || !six.length) { day = run.carers!.on; asked = 0; six = rowOf(run.park).map(({ at, facing }) => ({ ...at, facing, way: [], to: null })) }
      for (const one of six) {
        let left = WALKS * life
        while (left > 0 && one.way.length) {
          const to = one.way[0]!, d = Math.hypot(to.x - one.x, to.z - one.z)
          if (d > 0.1) one.facing = Math.atan2(to.x - one.x, to.z - one.z)
          if (d <= left) { one.x = to.x; one.z = to.z; one.way.shift(); left -= d } else { one.x += ((to.x - one.x) / d) * left; one.z += ((to.z - one.z) / d) * left; left = 0 }
        }
        const pen = one.to === null || one.way.length ? undefined : penById(run.park, one.to)
        if (pen) one.facing = Math.atan2((xOf(pen.corner) + sideOf(pen) / 2) * M - one.x, (yOf(pen.corner) + sideOf(pen) / 2) * M - one.z)
      }
      if (line && (line.left -= seconds) <= 0) line = null
      // The first word is one of theirs, once he can see them; and it is said once more if he looks away and comes back.
      const first = six[0]
      if (first && !line && spoken === null && six.every((o) => o.to === null) && seen(first.x, first.z) && asked < ASKS) asked += seconds
    },
    here: () => six.length > 0,
    at(p, page) {
      let best: number | null = null, near = PICK
      six.forEach((one, i) => { const q = page(one.x, one.z, 4), d = q ? Math.hypot(q.x - p.x, q.y - p.y) : Infinity; if (d < near) { near = d; best = i } })
      return best
    },
    where: (who) => { const one = six[who]; return one ? { x: one.x, z: one.z } : null },
    spoken: () => spoken,
    speaks(who) { spoken = who; line = null },
    goes(run, who, pen) {
      const one = six[who], p = penById(run.park, pen), yard = yardOf(run.park)
      spoken = null
      if (!one || !p) return
      const back = penEnds(p).back, lane = yard && back >= 0 ? laneTo(run.park, doorOf(yard), back) : []
      one.to = pen
      one.way = lane.map(middle)
      line = { who, text: `${ROSTER[who]!}: “${carerTakes(who, p)}”`, left: SAYS }
    },
    says(run) {
      const over = (who: number, text: string): { text: string; at: { x: number; z: number; y: number } } | null => { const one = six[who]; return one ? { text, at: { x: one.x, z: one.z, y: 9 } } : null }
      if (spoken !== null) return over(spoken, `${ROSTER[spoken]!}: “${carerSelf(spoken, run.park)}”`)
      if (line) return over(line.who, line.text)
      return six.length && asked > 0 && asked < ASKS && six.every((o) => o.to === null) ? over(0, `${ROSTER[0]!}: “${CARERS.asks(run.park.pens.length)}”`) : null
    },
    views: (half, time) => six.map((one, i): EntityView => ({
      key: `carer:${i}`, asset: 'person.keeper', variant: KEEPER_SIX + i, at: { x: one.x, y: 0.12, z: one.z }, facing: one.facing,
      clip: one.way.length ? 'walk' : i === spoken ? 'wave' : 'idle', clipTime: time + i * 1.3, scale: Math.max(1.9, Math.min(3.4, half / 28)), length: null, tint: 'none',
    })),
  }
}
