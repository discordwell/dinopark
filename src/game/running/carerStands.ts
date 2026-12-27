/**
 * One of the six where his animal is or was (R410): by its gate as it comes home, whoever brought it; and there once more on the day it is his no longer, with a
 * sentence, said once somebody can see him and not before. For the zoo and the island alike. What he says is core/view/carerWords.ts's. No page in it.
 */
import { KEEPER_SIX } from '../../assets/looks/brochure/assets/person.keeper.ts'
import type { EntityView } from '../../contract/view.ts'
import { ROSTER } from '../../core/data/risk.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { penEnds, sideOf, xOf, yOf, type FbPen } from '../../core/frontback/park.ts'

/** Seconds he stands by one that is home, and that his sentence stands; how large he is drawn, as the keeper who leads one to the van is (builder/fetched.ts). */
const HOME = 45, SAYS = 8, SIZE = 1.7

interface Place { readonly x: number; readonly z: number; readonly facing: number }
interface Stand extends Place {
  readonly who: number
  /** The area of the island, or 'zoo'; the pen; and the day it is. */
  readonly on: string
  readonly pen: number
  readonly day: number
  readonly text: string | null
  left: number
}
export interface CarerStands {
  /** At the back gate of a pen, looking in; or at a `place`. With `text` he stays till it is said, or the day is over. */
  stand(who: number, pen: FbPen, on: string, day: number, text: string | null, place?: Place): void
  /** That animal is his after all. */
  drop(on: string, pen: number): void
  /** `on`: what is in view; `seen`: whether a place of it is on the page. */
  frame(on: string | null, day: number, seconds: number, seen: (x: number, z: number) => boolean): void
  says(): { readonly who: string; readonly text: string; readonly at: { readonly x: number; readonly z: number; readonly y: number } } | null
  /** Who stands there in what is in view, by his name: he is nowhere else meanwhile. */
  man(): string | null
  views(half: number, time: number): readonly EntityView[]
}

/** By its back gate, to one side of it, with his face to the pen. */
export function gateOfPen(pen: FbPen): Place {
  const c = penEnds(pen).back >= 0 ? penEnds(pen).back : penEnds(pen).front, half = (sideOf(pen) * M) / 2, mid = { x: xOf(pen.corner) * M + half, z: yOf(pen.corner) * M + half }
  const x = (xOf(c) + 0.5) * M, z = (yOf(c) + 0.5) * M, d = Math.hypot(mid.x - x, mid.z - z) || 1, to = { x: (mid.x - x) / d, z: (mid.z - z) / d }
  return { x: x + to.x * 4 + to.z * 5, z: z + to.z * 4 - to.x * 5, facing: Math.atan2(to.x, to.z) }
}

const keeperView = (key: string, who: number, at: Place, half: number, time: number): EntityView => ({
  key, asset: 'person.keeper', variant: KEEPER_SIX + who, at: { x: at.x, y: 0.12, z: at.z }, facing: at.facing,
  clip: 'idle', clipTime: time + who, scale: Math.max(SIZE, Math.min(3.2, half / 30)), length: null, tint: 'none',
})

/** Metres from the middle of a crate to whoever waits beside it. */
const BESIDE = 13
/** While an animal waits in its crate its keeper is beside it; one who has several, by the first of them. `away`: those who are on a lane with the feed just now. */
export function byTheCrates(crates: readonly { readonly crate: { readonly carer?: number }; readonly x: number; readonly z: number }[], away: ReadonlySet<number | undefined>, half: number, time: number): readonly EntityView[] {
  const seen = new Set(away)
  return crates.flatMap(({ crate: { carer }, x, z }) => {
    if (carer === undefined || seen.has(carer)) return []
    seen.add(carer)
    return [keeperView(`carer:crate:${carer}`, carer, { x: x + BESIDE, z: z + 3, facing: -Math.PI / 2 }, half, time)]
  })
}

export function createCarerStands(): CarerStands {
  let all: Stand[] = [], shown: string | null = null, speaks: Stand | null = null
  return {
    stand(who, pen, on, day, text, place = gateOfPen(pen)) {
      all = [...all.filter((s) => s.on !== on || s.pen !== pen.id), { ...place, who, on, pen: pen.id, day, text, left: text === null ? HOME : SAYS }]
    },
    drop(on, pen) { all = all.filter((s) => s.on !== on || s.pen !== pen) },
    frame(on, day, seconds, seen) {
      shown = on
      all = all.filter((s) => s.left > 0 && s.day === day)
      // One at a time.
      speaks = all.find((s) => s === speaks && s.on === on) ?? all.find((s) => s.text !== null && s.on === on && seen(s.x, s.z)) ?? null
      for (const s of all) if (s.text === null || s === speaks) s.left -= seconds
    },
    says: () => (speaks?.text ? { who: ROSTER[speaks.who]!, text: `${ROSTER[speaks.who]!}: “${speaks.text}”`, at: { x: speaks.x, z: speaks.z, y: 4.6 } } : null),
    man: () => { const s = all.find((x) => x.on === shown); return s ? ROSTER[s.who]! : null },
    views: (half, time) => all.filter((s) => s.on === shown).map((s) => keeperView(`carer:stands:${s.on}:${s.pen}`, s.who, s, half, time)),
  }
}
