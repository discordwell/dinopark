/**
 * How a scripted player has his animals served: whoever knows of the tunnels takes, for each pen and each house, what has paid for itself soonest, a tunnel with the walk all the way round, a tunnel
 * alone or a back area; and what stands already he makes better once that pays. He sees only what the hand shows (the owner, 2026-12-29: "dinosaurs are expensive so it's financial sense").
 */
import { RUN_MONEY } from '../data/running.ts'
import { act, type Action, type Served } from './actions.ts'
import { reading } from './hand.ts'
import type { FbPark } from './park.ts'
import { STAR_ROUND } from './rules.ts'

/** 'tunnel': he takes a tunnel wherever it pays. 'back': he knows nothing of them, nor of a walk round a pen. */
export type Keeping = 'tunnel' | 'back'
/** Months a thing may take to pay for itself: past that he keeps his money. */
export const PAYS_IN = 18
/** What one guest a month more brings the zoo: his ticket, and what he buys at the two or three animals he looks at. */
const GUEST_M = RUN_MONEY.gateM + 2.5 * RUN_MONEY.treatM[3]
/** Ways to serve a thing, the dearest first: of two that come to the same he takes the later. */
export const WAYS: readonly Served[] = [{ way: 'tunnel', round: true }, { way: 'tunnel' }, { way: 'back' }]

/** Of the same thing done in several ways the one that has brought most by then, its price taken off. `tried`: what it costs and brings a month, $M; null where it cannot be done. */
export function paysBest<A>(ways: readonly A[], tried: (a: A) => { readonly priceM: number; readonly netM: number } | null): A | null {
  let top: { readonly a: A; readonly worth: number } | null = null
  for (const a of ways) {
    const t = tried(a), worth = t ? t.netM * PAYS_IN - t.priceM : -Infinity
    if (t && (!top || worth >= top.worth - 1e-9)) top = { a, worth }
  }
  return top?.a ?? null
}

const triedIn = (park: FbPark) => (a: Action): { readonly priceM: number; readonly netM: number } | null => {
  const out = act(park, a)
  return out.ok ? { priceM: out.priceM, netM: (reading(out.park).guests - reading(park).guests) * GUEST_M } : null
}
/** The same click, served as pays best. In the first round nothing is laid for the keepers yet, and it is as it was. */
export function servedBest(park: FbPark, a: Action): Action {
  if ((a.type !== 'pen' && a.type !== 'building' && a.type !== 'move') || a.way || park.round < STAR_ROUND.kept) return a
  const pens = a.type === 'pen' || (a.type === 'move' && park.pens.some((p) => p.id === a.id))
  return paysBest((pens ? WAYS : WAYS.slice(1)).map((w): Action => ({ ...a, ...w })), triedIn(park)) ?? a
}

/** What he does for a pen that stands, by a zoo's or an island's own reckoning: the act that pays for itself soonest, within `PAYS_IN`; a tunnel is reckoned with the walk it makes room for. */
export function betterServed<S>(pens: FbPark['pens'], from: S, tried: (at: S, a: Action) => { readonly priceM: number; readonly netM: number; readonly after: S } | null, purseM: number): Action | null {
  let top: { readonly a: Action; readonly months: number } | null = null
  for (const { id, tunnel } of pens) {
    const first = tried(from, { type: tunnel ? 'round' : 'tunnel', id }), then = first && !tunnel ? tried(first.after, { type: 'round', id }) : null
    if (!first) continue
    const priceM = first.priceM + (then?.priceM ?? 0), netM = first.netM + (then?.netM ?? 0), months = netM > 0 ? Math.max(0, priceM) / netM : Infinity
    if (priceM <= purseM && months <= PAYS_IN && (!top || months < top.months)) top = { a: { type: tunnel ? 'round' : 'tunnel', id }, months }
  }
  return top?.a ?? null
}
export const betterZoo = (park: FbPark, purseM = park.cashM): Action | null =>
  park.round < STAR_ROUND.kept ? null : betterServed(park.pens, { ...park, cashM: 1e6 }, (at, a) => { const out = act(at, a), t = triedIn(at)(a); return out.ok && t ? { ...t, after: out.park } : null }, purseM)
