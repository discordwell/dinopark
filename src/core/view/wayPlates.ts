/**
 * The small plates beside the hand: how keepers come to what is held, by a tunnel or over a back area, each with what the click costs so and how many more come; and for a pen the walk all the
 * way round it. One click changes it (the owner, 2026-12-29: "yeah you *can* build an ordinary back area but dinosaurs are expensive so it's financial sense"). The zoo and the island share it.
 */
import type { Served } from '../frontback/actions.ts'
import { act, type Action } from '../frontback/actions.ts'
import { penById, type FbPark } from '../frontback/park.ts'
import { STAR_ROUND } from '../frontback/rules.ts'
import { drawsOf } from '../running/sights.ts'
import { heldAction, heldWay, type HandFrame } from './fbView.ts'

export interface WayPlate {
  readonly is: 'tunnel' | 'back' | 'round'
  readonly on: boolean
  /** The whole click so; of the walk round it only that walk. Null: it cannot be done here. */
  readonly priceM: number | null
  /** Guests a month more, or fewer. */
  readonly guests: number
}
export interface Costs { readonly priceM: number; readonly guests: number }

/** `now`: as it would go down there; `tried`: the same click served another way. */
export function platesOf(now: Served, isPen: boolean, tried: (s: Served) => Costs | null): readonly WayPlate[] {
  const way = now.way ?? 'back', round = now.round ? { round: true as const } : {}, both = { tunnel: tried({ way: 'tunnel', ...round }), back: tried({ way: 'back', ...round }) }
  const plate = (is: 'tunnel' | 'back'): WayPlate => ({ is, on: is === way, priceM: both[is]?.priceM ?? null, guests: both[is]?.guests ?? 0 })
  const bare = now.round ? tried({ way }) : both[way], all = now.round ? both[way] : tried({ way, round: true })
  const more = isPen && bare && all && all.priceM > bare.priceM + 1e-9 ? { priceM: all.priceM - bare.priceM, guests: all.guests - bare.guests } : null
  return [plate('tunnel'), plate('back'), ...(more ? [{ is: 'round' as const, on: now.round === true, ...more }] : [])]
}

const kept = new WeakMap<HandFrame['preview'], readonly WayPlate[]>()
/** Those of the zoo's hand, with money for any of them; none before the keepers come, nor of what no keeper goes to. */
export function handPlates(park: FbPark, { held, corner, turn, preview }: HandFrame): readonly WayPlate[] {
  if (held.kind === 'stake' || park.round < STAR_ROUND.kept) return []
  let out = kept.get(preview)
  if (out) return out
  const rich = { ...park, cashM: 1e6 }, was = drawsOf(park), isPen = held.kind === 'part' ? held.part.type === 'pen' : penById(park, held.id) !== undefined
  const { way: _w, round: _r, said: _s, ...bare } = held
  const tried = (s: Served): Costs | null => { const done = act(rich, heldAction({ ...bare, ...s }, corner, turn)); return done.ok ? { priceM: done.priceM, guests: Math.round(drawsOf(done.park) - was) } : null }
  kept.set(preview, (out = platesOf({ way: heldWay(park, held), ...(held.round ? { round: true } : {}) }, isPen, tried)))
  return out
}

/** What a standing pen's window offers: a tunnel for its back area, or, where it has one or that brings nothing, the walk all the way round; null where there is nothing left to do. */
export interface ServeOffer extends Costs { readonly is: 'tunnel' | 'round'; readonly affordable: boolean }
export function serveOffer(pen: { readonly id: number; readonly tunnel?: true }, tried: (a: Extract<Action, { type: 'tunnel' | 'round' }>) => Costs | null, cashM: number): ServeOffer | null {
  for (const is of pen.tunnel ? ['round'] as const : ['tunnel', 'round'] as const) { const t = tried({ type: is, id: pen.id }); if (t) return { is, ...t, affordable: t.priceM <= cashM + 1e-9 } }
  return null
}
const offers = new WeakMap<FbPark, Map<number, Omit<ServeOffer, 'affordable'> | null>>()
/** The same of a pen of the zoo. */
export function zooServe(park: FbPark, pen: number, cashM: number): ServeOffer | null {
  const p = park.round < STAR_ROUND.kept ? undefined : penById(park, pen)
  if (!p) return null
  let of = offers.get(park)
  if (!of) offers.set(park, (of = new Map()))
  if (!of.has(pen)) of.set(pen, serveOffer(p, (a) => { const out = act({ ...park, cashM: 1e6 }, a); return out.ok ? { priceM: out.priceM, guests: Math.round(drawsOf(out.park) - drawsOf(park)) } : null }, Infinity))
  const o = of.get(pen)
  return o ? { ...o, affordable: o.priceM <= cashM + 1e-9 } : null
}
