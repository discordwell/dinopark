/**
 * The morning on which the six keepers stand at their yard and leave it to the player who goes to which animal (R410): where they stand, whom he has spoken to,
 * what they say over their heads, and each on his way along the lane to the animal that is his now. Whose it is, is the rules' (core/running/carers.ts); the words
 * are core/view/carerWords.ts's. No page in it but the points it is told.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { KEEPER_SIX } from '../../assets/looks/brochure/assets/person.keeper.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { SCENERY } from '../../core/data/scenery.ts'
import { H, KIND, W, cellOf, doorOf, isLane, penById, penEnds, sideOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { middleOf } from '../../core/frontback/pieces.ts'
import { carersAsk, yardOf } from '../../core/running/carers.ts'
import { laneTo } from '../../core/running/keepers.ts'
import type { Run } from '../../core/running/state.ts'
import { CARERS, carerSelf, carerTakes } from '../../core/view/carerWords.ts'
import { walkRadius } from '../../core/view/walkLife.ts'
import { SCREEN_RIGHT, SCREEN_UP } from '../../gfx/rigs/iso.ts'
import { fbMeadow } from '../builder/fbScene.ts'
import { dayGround } from '../builder/island.ts'
import { standsOpen } from './eveningCrowd.ts'

/** Metres between two of them, and from the door to their row; metres a second he walks; pixels round one that are him, and between two that cannot be told apart. */
const APART = 4.6, OUT = 9, WALKS = 13, PICK = 24, CROWD = 16
/** Seconds one line stands, and what they ask, and that the assistant says they are there; the view this near (half its height in metres) has them ask again. */
const SAYS = 7, ASKS = 12, CALLS = 40, NEAR = 50
/** Whose word it is that everybody has somebody: Marsh, who is on time. */
const LAST_WORD = 3

interface At { readonly x: number; readonly z: number }
interface Point { readonly x: number; readonly y: number }
interface One { x: number; z: number; facing: number; /** The cells before him. */ way: readonly number[]; /** The animal he was given last. */ to: number | null }
/** `by`: the animal he was given, over which it stands while he himself is off the page: whoever sends one to the far end of the zoo had heard nothing. */
interface Line { readonly who: number; readonly text: string; readonly by: At; left: number }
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
  says(run: Run): { readonly who: string; readonly text: string; readonly at: { readonly x: number; readonly z: number; readonly y: number } } | null
  views(half: number, time: number): readonly EntityView[]
}

/** As the keepers on their lanes are drawn (topDownScene.ts): life size close in, and growing with the view. */
const sizeAt = (half: number): number => Math.min(PLAN_LOOK.guestScale, Math.max(1, half / PLAN_LOOK.guestLifeSizeBelow))
const middle = (cell: number): At => ({ x: (xOf(cell) + 0.5) * M, z: (yOf(cell) + 0.5) * M })
const backOf = (park: FbPark, pen: number | null): number => { const p = pen === null ? undefined : penById(park, pen); return p ? penEnds(p).back : -1 }

/** Something that stands on the ground: its middle, how far it reaches to each side and how high, metres. */
interface Thing extends At { readonly r: number; readonly h: number }
const walksOwn = dayGround({ width: W, height: H, cellWorldMetres: M })
/** What there is about the walks: their own banners, sunshades and stands, and what the player laid there. */
export const thingsOf = (park: FbPark): readonly Thing[] => [
  ...walksOwn(fbMeadow(park)).life.map((e): Thing => ({ x: e.at.x, z: e.at.z, r: walkRadius(e.asset), h: assetSpec(e.asset).size[1] * e.scale })),
  ...(park.decor ?? []).filter((d) => SCENERY[d.kind].place === 'open').map((d): Thing => ({ ...middleOf(d), r: 3, h: 5 })),
]
/** Metres the line to the player's eye rises with each metre of ground, and as high up as a man has to be seen. */
const RISES = Math.tan((PLAN_LOOK.iso.pitchDegrees * Math.PI) / 180), CHEST = 0.9
/** Whether something stands between that place and the player: two of the six had stood behind a banner (seen on the page, 2026-12-27). */
export function hiddenAt(park: FbPark, things: readonly Thing[], p: At): boolean {
  const kindAt = (down: number): number => { const c = cellOf(Math.floor((p.x - SCREEN_UP.x * down) / M), Math.floor((p.z - SCREEN_UP.z * down) / M)); return c < 0 ? -1 : park.kind[c]! }
  if (kindAt(3) === KIND.pen || [6, 12, 18].some((down) => kindAt(down) === KIND.building)) return true
  return things.some((t) => {
    const dx = t.x - p.x, dz = t.z - p.z, side = Math.abs(dx * SCREEN_RIGHT.x + dz * SCREEN_RIGHT.z), down = -(dx * SCREEN_UP.x + dz * SCREEN_UP.z)
    return side < t.r + 0.5 && down > -t.r && t.h > CHEST + Math.max(0, down - t.r) * RISES
  })
}

/**
 * Six places by the door of their yard, on what one can stand on and where nothing hides him: a row from the left of the page to its right, with their faces to the
 * player. A row that ran up the page had what one of them said lying over the other five (seen on the page, 2026-12-27).
 */
export function rowOf(park: FbPark, things: readonly Thing[] = thingsOf(park)): readonly (At & { readonly facing: number })[] {
  const yard = yardOf(park)
  if (!yard) return []
  const door = middle(doorOf(yard)), cx = (xOf(yard.corner) + 1) * M, cz = (yOf(yard.corner) + 1) * M, out = Math.hypot(door.x - cx, door.z - cz) || 1, dx = (door.x - cx) / out, dz = (door.z - cz) / out
  const stands = (p: At): boolean => { const c = cellOf(Math.floor(p.x / M), Math.floor(p.z / M)); return standsOpen(park, p.x, p.z) || (c >= 0 && isLane(park.kind[c]!)) }
  const place = (mid: At, i: number, up = 0): At => { const across = (i - (ROSTER.length - 1) / 2) * APART; return { x: mid.x + SCREEN_RIGHT.x * across + SCREEN_UP.x * up, z: mid.z + SCREEN_RIGHT.z * across + SCREEN_UP.z * up } }
  const seen = (p: At): boolean => stands(p) && !hiddenAt(park, things, p)
  // Before the door, and to all sides of that: where the most of them find room, the nearest of those.
  const mids = [0, 6, 12, 18, 24, 32, 40].flatMap((off) => (off ? [0, 1, 2, 3, 4, 5, 6, 7] : [0]).map((k): At => ({ x: door.x + dx * OUT + Math.sin((k * Math.PI) / 4) * off, z: door.z + dz * OUT + Math.cos((k * Math.PI) / 4) * off })))
  const room = (mid: At): number => ROSTER.filter((_, i) => seen(place(mid, i))).length
  const mid = mids.reduce((a, b) => (room(b) > room(a) ? b : a))
  // Whoever has a hedge there stands a step before or behind the others.
  return ROSTER.map((_, i) => { const near = [0, 4, -4, 8, -8, 12, -12].map((up) => place(mid, i, up)); return { ...(near.find(seen) ?? near.find(stands) ?? near[0]!), facing: Math.atan2(-SCREEN_UP.x, -SCREEN_UP.z) } })
}

export function createYardMorning(): YardMorning {
  let six: One[] = [], open = false, day = -1, spoken: number | null = null, line: Line | null = null
  /** Seconds they have been asking, he being able to see it; whether he has seen it from near; whether the last word is said. */
  let asked = 0, called = 0, near = false, done = false
  /** Metres one of them is high in the view as it is; and who of them is not on the page. */
  let tall = 1.75, offPage: readonly boolean[] = []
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
      tall = 1.75 * sizeAt(half)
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
        if (were && house && run.park.day + 1 === day) for (const one of six) { const door = doorOf(house), back = backOf(run.park, one.to); one.way = back < 0 ? [door] : [...laneTo(run.park, back, door)] }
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
        const { by } = line
        line = null
        if (!done && run.park.pens.every((p) => p.carer !== undefined)) { done = true; line = { who: LAST_WORD, text: CARERS.done, by, left: SAYS } }
      }
      offPage = six.map((o) => !seen(o.x, o.z))
      const first = six[0]
      if (!first || line || spoken !== null || !seen(first.x, first.z)) return
      // From far off he may have missed it: it is asked once more as he comes near.
      if (!near && half <= NEAR) { near = true; asked = 0 }
      asked += seconds
    },
    here: () => open && six.length > 0,
    calls: () => open && !near && spoken === null && six.every((o) => o.to === null) && called < CALLS,
    at(p, page) {
      const on = six.map((one) => page(one.x, one.z, tall / 2)), far = (a: Point | null | undefined, b: Point | null | undefined): number => (a && b ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity)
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
      line = { who, text: carerTakes(who, p), by: { x: (xOf(p.corner) + sideOf(p) / 2) * M, z: (yOf(p.corner) + sideOf(p) / 2) * M }, left: SAYS }
    },
    says(run) {
      const over = (who: number, text: string, by?: At): ReturnType<YardMorning['says']> => { const one = six[who], at = by && offPage[who] ? by : one; return at ? { who: ROSTER[who]!, text: `${ROSTER[who]!}: “${text}”`, at: { x: at.x, z: at.z, y: at === by ? 9 : tall + 0.4 } } : null }
      if (!open) return null
      if (spoken !== null) return over(spoken, carerSelf(spoken, run.park))
      if (line) return over(line.who, line.text, line.by)
      return asked > 0 && asked < ASKS && run.park.pens.every((p) => p.carer === undefined) ? over(0, CARERS.asks(run.park.pens.length)) : null
    },
    views: (half, time) => six.map((one, i): EntityView => ({
      key: `carer:${i}`, asset: 'person.keeper', variant: KEEPER_SIX + i, at: { x: one.x, y: 0.12, z: one.z }, facing: one.facing,
      clip: one.way.length ? 'walk' : 'idle', clipTime: time + i * 1.3, scale: sizeAt(half), length: null, tint: 'none',
    })),
  }
}
