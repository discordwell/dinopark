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

/** Metres between two of them, and from the door to their row; metres a second he walks; pixels round one that are him, and between two that cannot be told apart. */
const APART = 6.4, OUT = 9, WALKS = 13, PICK = 24, CROWD = 16
/** Seconds one line stands, and what they ask, and that the assistant says they are there; the view this near (half its height in metres) has them ask again. */
const SAYS = 7, ASKS = 12, CALLS = 40, NEAR = 50
/** Whose word it is that everybody has somebody: Marsh, who is on time. */
const LAST_WORD = 3

interface At { readonly x: number; readonly z: number }
interface Point { readonly x: number; readonly y: number }
interface One { x: number; z: number; facing: number; /** The cells before him. */ way: readonly number[]; /** The animal he was given last. */ to: number | null }
interface Line { readonly who: number; readonly text: string; left: number }
export interface YardMorning {
  /** `life`: seconds the zoo went on; `half`: half the view's height in metres; `seen`: whether a place is on the page. */
  frame(run: Run, life: number, seconds: number, half: number, seen: (x: number, z: number) => boolean): void
  /** They stand there and can be spoken to. */
  here(): boolean
  /** They are there, and he has not been near them yet. */
  calls(): boolean
  /** One of them under a point of the page, by his place in ROSTER; `crowd`: from so far off they cannot be told apart; or null. */
  at(p: Point, page: (x: number, z: number, y: number) => Point | null): number | 'crowd' | null
  /** Where one of them is, metres; null while none is there. */
  where(who: number): At | null
  /** Whom he has spoken to and not yet sent anywhere. */
  spoken(): number | null
  speaks(who: number | null): void
  /** What they ask, once more. */
  again(): void
  /** He was given that pen's animal. */
  goes(run: Run, who: number, pen: number): void
  says(run: Run): { readonly text: string; readonly at: { readonly x: number; readonly z: number; readonly y: number } } | null
  views(half: number, time: number): readonly EntityView[]
}

const middle = (cell: number): At => ({ x: (xOf(cell) + 0.5) * M, z: (yOf(cell) + 0.5) * M })
const backOf = (park: FbPark, pen: number | null): number => { const p = pen === null ? undefined : penById(park, pen); return p ? penEnds(p).back : -1 }

/** Six places in a row before the door of their yard, on what one can stand on. */
export function rowOf(park: FbPark): readonly (At & { readonly facing: number })[] {
  const yard = yardOf(park)
  if (!yard) return []
  const door = middle(doorOf(yard)), cx = (xOf(yard.corner) + 1) * M, cz = (yOf(yard.corner) + 1) * M, out = Math.hypot(door.x - cx, door.z - cz) || 1, dx = (door.x - cx) / out, dz = (door.z - cz) / out
  const stands = (x: number, z: number): boolean => { const c = cellOf(Math.floor(x / M), Math.floor(z / M)); return standsOpen(park, x, z) || (c >= 0 && isLane(park.kind[c]!)) }
  const taken: At[] = [], facing = Math.atan2(dx, dz)
  for (let i = 0; i < ROSTER.length; i++) {
    const across = (i - (ROSTER.length - 1) / 2) * APART
    // The nearest to the row that takes him, farther out or nearer to the door, and nobody on another's feet.
    const places = [0, 5, -4, 10, 15, 20].flatMap((step) => [0, 4, -4].map((aside): At => ({ x: door.x + dx * (OUT + step) - dz * (across + aside), z: door.z + dz * (OUT + step) + dx * (across + aside) })))
    taken.push(places.find((p) => stands(p.x, p.z) && taken.every((t) => Math.hypot(t.x - p.x, t.z - p.z) >= APART / 2)) ?? { x: door.x - dz * across, z: door.z + dx * across })
  }
  return taken.map((at) => ({ ...at, facing }))
}

export function createYardMorning(): YardMorning {
  let six: One[] = [], open = false, day = -1, spoken: number | null = null, line: Line | null = null
  /** Seconds they have been asking, he being able to see it; whether he has seen it from near; whether the last word is said. */
  let asked = 0, called = 0, near = false, done = false
  const walks = (one: One, metres: number): void => {
    for (let left = metres; left > 0 && one.way.length;) {
      const to = middle(one.way[0]!), d = Math.hypot(to.x - one.x, to.z - one.z), part = d <= left ? 1 : left / d
      if (d > 0.1) one.facing = Math.atan2(to.x - one.x, to.z - one.z)
      one.x += (to.x - one.x) * part
      one.z += (to.z - one.z) * part
      left -= d
      if (part === 1) one.way = one.way.slice(1)
    }
  }
  return {
    frame(run, life, seconds, half, seen) {
      const house = yardOf(run.park), were = open
      open = carersAsk(run)
      if (open && (day !== run.carers!.on || !six.length)) {
        day = run.carers!.on
        asked = called = 0
        near = done = false
        // Who has been given somebody already, in a zoo gone on with that morning, is with him.
        six = rowOf(run.park).map((at, i) => { const to = run.park.pens.find((p) => p.carer === i)?.id ?? null, back = backOf(run.park, to); return { ...at, ...(back >= 0 ? middle(back) : {}), way: [], to } })
      }
      if (!open) {
        spoken = line = null
        // The evening: each goes in by the way he came.
        if (were && house) for (const one of six) { const door = doorOf(house), back = backOf(run.park, one.to); one.way = back < 0 ? [door] : [...laneTo(run.park, back, door)] }
        six = house ? six.filter((o) => o.way.length) : []
      }
      for (const one of six) {
        walks(one, WALKS * life)
        const pen = !open || one.to === null || one.way.length ? undefined : penById(run.park, one.to)
        if (pen) one.facing = Math.atan2((xOf(pen.corner) + sideOf(pen) / 2) * M - one.x, (yOf(pen.corner) + sideOf(pen) / 2) * M - one.z)
      }
      if (!open) return
      called += seconds
      if (line && (line.left -= seconds) <= 0) {
        line = null
        if (!done && run.park.pens.every((p) => p.carer !== undefined)) { done = true; line = { who: LAST_WORD, text: CARERS.done, left: SAYS } }
      }
      const first = six[0]
      if (!first || line || spoken !== null || !seen(first.x, first.z)) return
      // From far off he may have missed it: it is asked once more as he comes near.
      if (!near && half <= NEAR) { near = true; asked = 0 }
      asked += seconds
    },
    here: () => open && six.length > 0,
    calls: () => open && !near && spoken === null && six.every((o) => o.to === null) && called < CALLS,
    at(p, page) {
      const on = six.map((one) => page(one.x, one.z, 4)), far = (a: Point | null | undefined, b: Point | null | undefined): number => (a && b ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity)
      const best = on.reduce((b, q, i) => (far(q, p) < far(on[b], p) ? i : b), 0)
      if (far(on[best], p) >= PICK) return null
      return on.some((q, i) => i !== best && far(q, on[best]) < CROWD) ? 'crowd' : best
    },
    where: (who) => { const one = six[who]; return one ? { x: one.x, z: one.z } : null },
    spoken: () => spoken,
    speaks(who) { spoken = who; line = null },
    again() { asked = 0 },
    goes(run, who, pen) {
      const one = six[who], p = penById(run.park, pen), house = yardOf(run.park), back = backOf(run.park, pen)
      spoken = null
      if (!one || !p) return
      // From the door, from the gate he stands at, or from where on the lane he is.
      const from = one.to === null ? (house ? doorOf(house) : -1) : one.way[0] ?? backOf(run.park, one.to)
      one.to = pen
      one.way = from >= 0 && back >= 0 ? [from, ...laneTo(run.park, from, back)] : []
      line = { who, text: carerTakes(who, p), left: SAYS }
    },
    says(run) {
      const over = (who: number, text: string): ReturnType<YardMorning['says']> => { const one = six[who]; return one ? { text: `${ROSTER[who]!}: “${text}”`, at: { x: one.x, z: one.z, y: 9 } } : null }
      if (!open) return null
      if (spoken !== null) return over(spoken, carerSelf(spoken, run.park))
      if (line) return over(line.who, line.text)
      return asked > 0 && asked < ASKS && run.park.pens.every((p) => p.carer === undefined) ? over(0, CARERS.asks(run.park.pens.length)) : null
    },
    views: (half, time) => six.map((one, i): EntityView => ({
      key: `carer:${i}`, asset: 'person.keeper', variant: KEEPER_SIX + i, at: { x: one.x, y: 0.12, z: one.z }, facing: one.facing,
      clip: one.way.length ? 'walk' : i === spoken ? 'wave' : 'idle', clipTime: time + i * 1.3, scale: Math.max(1.9, Math.min(3.4, half / 28)), length: null, tint: 'none',
    })),
  }
}
