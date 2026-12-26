/**
 * Whether what is on the list has any ground on our land, and if not what would make some and for how much (D112). "No room for a diplodocus on our
 * land" had come after two days of saving $16M for it: "It never said so while I was saving" (day-4, 2026-12-26). It stands on its row, money aside.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { act, type Action, type PlaceableBuilding } from '../frontback/actions.ts'
import { attentionOrder } from '../frontback/attention.ts'
import { stationSpots } from '../frontback/lineAct.ts'
import { N, TURNS, plotOnOffer, sideOf, type FbPark, type FbPen } from '../frontback/park.ts'
import { fitsAnywhere } from '../frontback/players.ts'
import { fitCorners, type Held } from './fbView.ts'

/** What asks for ground: an animal, a house, or the station of a ride. */
export type Wants = { readonly pen: SpeciesId } | { readonly house: PlaceableBuilding } | { readonly ride: true }
/** What would make room: the land next door bought, or a pen moved to where it leaves some; the price of that alone. `how` null: nothing one click does. */
export type NoRoom = { readonly how: 'land'; readonly priceM: number } | { readonly how: 'move'; readonly pen: number; readonly name: string; readonly priceM: number } | { readonly how: null }

const fits = (park: FbPark, w: Wants): boolean =>
  ('ride' in w ? stationSpots(park, -1, []).length > 0 : 'pen' in w ? fitsAnywhere(park, w.pen, false) : TURNS.some((turn) => { for (let corner = 0; corner < N; corner++) if (act(park, { type: 'building', kind: w.house, corner, turn }).ok) return true; return false }))

const lostKept = new WeakMap<Uint8Array, WeakMap<Uint8Array, readonly SpeciesId[]>>()
/** The animals he could buy that had ground before and have none after: a coaster had taken the last of it, and nobody had warned him (day-4, D121). Of a size once: they want the same ground. */
export function roomLost(was: FbPark, now: FbPark, of: readonly SpeciesId[]): readonly SpeciesId[] {
  let by = lostKept.get(was.kind)
  if (!by) lostKept.set(was.kind, (by = new WeakMap()))
  let out = by.get(now.kind)
  if (!out) {
    const gone = new Map<number, boolean>(), before = { ...was, cashM: 1e6 }, after = { ...now, cashM: 1e6 }
    const lost = (s: SpeciesId): boolean => { const side = sideOf(s); let g = gone.get(side); if (g === undefined) gone.set(side, (g = !fitsAnywhere(after, s, false) && fitsAnywhere(before, s, false))); return g }
    by.set(now.kind, (out = of.filter(lost)))
  }
  return out
}

/** Places tried for each pen that might go elsewhere: the first few of each way round. */
const TRIES = 6
const NONE: NoRoom = { how: null }
/** The question in small steps, so that a screen can ask while it draws: null while there is room for it. Each step hands out what is known by then. */
function* asked(park: FbPark, w: Wants): Generator<NoRoom, NoRoom | null> {
  const now: FbPark = { ...park, cashM: 1e6 }, plot = plotOnOffer(park)
  if (fits(now, w)) return null
  yield NONE
  const land = plot ? act(now, { type: 'land' }) : null
  if (land?.ok && fits(land.park, w)) return { how: 'land', priceM: plot!.priceM }
  yield NONE
  // The pen whose move leaves room, the one he has cared for least first; its new place is one the rules take, with its ways.
  const cared = attentionOrder(now).map((a) => a.pen)
  for (const pen of [...now.pens].sort((p, q) => cared.indexOf(q.id) - cared.indexOf(p.id))) {
    let best: { readonly pen: FbPen; readonly priceM: number } | null = null
    for (const turn of TURNS) {
      const held: Held = { kind: 'moving', id: pen.id }, at = fitCorners(now, held, turn), step = Math.max(1, Math.floor(at.length / TRIES))
      yield NONE
      for (let i = 0; i < at.length; i += step) {
        const go: Action = { type: 'move', id: pen.id, corner: at[i]!, turn }, out = act(now, go)
        if (out.ok && (!best || out.priceM < best.priceM - 0.05) && fits(out.park, w)) best = { pen, priceM: out.priceM }
        yield NONE
      }
    }
    if (best) return { how: 'move', pen: best.pen.id, name: best.pen.name, priceM: best.priceM }
  }
  return NONE
}

/** The whole answer at once, for tools and tests: up to a third of a second. */
export function roomFor(park: FbPark, w: Wants): NoRoom | null {
  const steps = asked(park, w)
  for (;;) { const s = steps.next(); if (s.done) return s.value }
}

export interface RoomWatch {
  /** What is known of it: the last answer until the next is worked out, and that there is room before the first. */
  of(park: FbPark, w: Wants): NoRoom | null
  /** Goes on with what was asked since, for a few milliseconds. */
  step(): void
}
/** Milliseconds of a frame the question may take. */
const BUDGET = 3
export function createRoomWatch(clock: () => number): RoomWatch {
  const known = new Map<string, { of: string; kind: Uint8Array; steps: Generator<NoRoom, NoRoom | null> | null; is: NoRoom | null }>()
  return {
    of(park, w) {
      const key = JSON.stringify(w), of = `${park.bought}:${park.round}`, was = known.get(key)
      if (was && was.kind === park.kind && was.of === of) return was.is
      known.set(key, { of, kind: park.kind, steps: asked(park, w), is: was?.is ?? null })
      return was?.is ?? null
    },
    step() {
      const until = clock() + BUDGET
      // One step each, turn about: that there is no room for it is the first step's answer.
      for (let k = [...known].find(([, x]) => x.steps); k; k = [...known].find(([, x]) => x.steps)) {
        const [key, asks] = k, s = asks.steps!.next()
        if (s.done) { asks.is = s.value; asks.steps = null } else asks.is ??= s.value
        known.delete(key)
        known.set(key, asks)
        if (clock() >= until) return
      }
    },
  }
}

const sum = (m: number): string => `$${m.toFixed(1)}M`
export const NO_ROOM_FOR = {
  /** Before a ride is built, that takes the last of it. */
  takes: (names: readonly string[]): string => `It takes the last room for ${names.length > 1 ? `${names.slice(0, -1).map((n) => `a ${n}`).join(', ')} or a ${names.at(-1)!}` : `a ${names[0]!}`}.`,
  /** On its row, under its name. */
  row: (r: NoRoom): string => (r.how === 'land' ? `No room. Land: ${sum(r.priceM)}` : r.how === 'move' ? `No room. Move ${r.name}: ${sum(r.priceM)}` : 'No room here'),
  /** Over the list, once, where none of the animals on it fits: what makes room, for which of them, and its price (09:05Z: six rows said it at once). */
  none: (all: readonly { readonly what: string; readonly no: NoRoom }[]): string => {
    const by = all.filter((a): a is { what: string; no: Exclude<NoRoom, { how: null }> } => a.no.how !== null).sort((a, b) => a.no.priceM - b.no.priceM)[0]
    return `No room for one more animal. ${by === undefined ? 'Something of ours has to go first.' : by.no.how === 'land' ? `The land next door has some for a ${by.what}: ${sum(by.no.priceM)}.` : `With ${by.no.name} moved there is some for a ${by.what}: ${sum(by.no.priceM)}.`}`
  },
  /** Pointed at, and with it in hand. */
  says: (what: string, r: NoRoom): string => `No room for a ${what} on our land. ${r.how === 'land' ? `The land next door has some: ${sum(r.priceM)}, on its sign.` : r.how === 'move' ? `With ${r.name} moved there would be some: ${sum(r.priceM)}, on its card.` : 'Something would have to be sold first.'}`,
} as const
