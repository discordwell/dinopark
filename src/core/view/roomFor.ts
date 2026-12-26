/**
 * Whether what is on the list has any ground on our land, and if not what would make some and for how much (D112). "No room for a diplodocus on our
 * land" had come after two days of saving $16M for it: "It never said so while I was saving" (day-4, 2026-12-26). It stands on its row, money aside.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { act, type Action, type PlaceableBuilding } from '../frontback/actions.ts'
import { attentionOrder } from '../frontback/attention.ts'
import { stationSpots } from '../frontback/lineAct.ts'
import { N, TURNS, plotOnOffer, type FbPark, type FbPen } from '../frontback/park.ts'
import { fitsAnywhere } from '../frontback/players.ts'
import { fitCorners, type Held } from './fbView.ts'

/** What asks for ground: an animal, a house, or the station of a ride. */
export type Wants = { readonly pen: SpeciesId } | { readonly house: PlaceableBuilding } | { readonly ride: true }
/** What would make room: the land next door bought, or a pen moved to where it leaves some; the price of that alone. `how` null: nothing one click does. */
export type NoRoom = { readonly how: 'land'; readonly priceM: number } | { readonly how: 'move'; readonly pen: number; readonly name: string; readonly priceM: number } | { readonly how: null }

const fits = (park: FbPark, w: Wants): boolean =>
  ('ride' in w ? stationSpots(park, -1, []).length > 0 : 'pen' in w ? fitsAnywhere(park, w.pen, false) : TURNS.some((turn) => { for (let corner = 0; corner < N; corner++) if (act(park, { type: 'building', kind: w.house, corner, turn }).ok) return true; return false }))

/** Places tried for each pen that might go elsewhere: the first few of each way round. */
const TRIES = 6
/** The question in small steps, so that a screen can ask while it draws: null while there is room for it. */
function* asked(park: FbPark, w: Wants): Generator<void, NoRoom | null> {
  const now: FbPark = { ...park, cashM: 1e6 }, plot = plotOnOffer(park)
  if (fits(now, w)) return null
  yield
  const land = plot ? act(now, { type: 'land' }) : null
  if (land?.ok && fits(land.park, w)) return { how: 'land', priceM: plot!.priceM }
  yield
  // The pen whose move leaves room, the one he has cared for least first; its new place is one the rules take, with its ways.
  const cared = attentionOrder(now).map((a) => a.pen)
  for (const pen of [...now.pens].sort((p, q) => cared.indexOf(q.id) - cared.indexOf(p.id))) {
    let best: { readonly pen: FbPen; readonly priceM: number } | null = null
    for (const turn of TURNS) {
      const held: Held = { kind: 'moving', id: pen.id }, at = fitCorners(now, held, turn), step = Math.max(1, Math.floor(at.length / TRIES))
      yield
      for (let i = 0; i < at.length; i += step) {
        const go: Action = { type: 'move', id: pen.id, corner: at[i]!, turn }, out = act(now, go)
        if (out.ok && (!best || out.priceM < best.priceM - 0.05) && fits(out.park, w)) best = { pen, priceM: out.priceM }
        yield
      }
    }
    if (best) return { how: 'move', pen: best.pen.id, name: best.pen.name, priceM: best.priceM }
  }
  return { how: null }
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
export function createRoomWatch(clock: () => number = () => performance.now()): RoomWatch {
  const known = new Map<string, { of: string; kind: Uint8Array; steps: Generator<void, NoRoom | null> | null; is: NoRoom | null }>()
  return {
    of(park, w) {
      const key = JSON.stringify(w), of = `${park.bought}:${park.round}`, was = known.get(key)
      if (was && was.kind === park.kind && was.of === of) return was.is
      known.set(key, { of, kind: park.kind, steps: asked(park, w), is: was?.is ?? null })
      return was?.is ?? null
    },
    step() {
      const until = clock() + BUDGET
      for (const k of known.values()) while (k.steps) {
        const s = k.steps.next()
        if (s.done) { k.is = s.value; k.steps = null }
        if (clock() >= until) return
      }
    },
  }
}

const sum = (m: number): string => `$${m.toFixed(1)}M`
export const NO_ROOM_FOR = {
  /** On its row, under its name. */
  row: (r: NoRoom): string => (r.how === 'land' ? `No room. Land: ${sum(r.priceM)}` : r.how === 'move' ? `No room. Move ${r.name}: ${sum(r.priceM)}` : 'No room on our land'),
  /** Pointed at, and with it in hand. */
  says: (what: string, r: NoRoom): string => `No room for a ${what} on our land. ${r.how === 'land' ? `The land next door has some: ${sum(r.priceM)}, on its sign.` : r.how === 'move' ? `With ${r.name} moved there would be some: ${sum(r.priceM)}, on its card.` : 'Something would have to be sold first.'}`,
} as const
