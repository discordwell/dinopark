/**
 * The board (R292): orders from people with a reason, three at a time and none with a date. An order asks for one, two or
 * three things to be seen or heard; an animal that shows each of them at least a little will do, and pays by how fully it
 * shows them. What counts is what it was born with, never paint. One of the three is always for something somebody here shows.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { BOARD, HATCHERY, ORDERS_MORE, ORDERS_ONE } from '../data/areas.ts'
import type { Asked, Whom } from '../data/breeding.ts'
import { copiesOf, ofItsKind, type Genes } from '../data/genes.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { createRng } from '../rng.ts'
import { ownedOf, type Owned } from './bred.ts'
import { isHis } from './dear.ts'
import { isHunter } from './hatchery.ts'
import { firstOf, type Isle, type Order, type Want } from './state.ts'

export const isWhom = (whom: Whom, species: SpeciesId): boolean => whom === 'any' || (whom === 'hunter' ? isHunter(species) : whom === 'grazer' ? !isHunter(species) : whom === species)
/** How much of one thing an animal shows: 0, 1 (a little) or 2 copies. */
export const showsOf = (g: Genes, [t, copy]: Asked): number => copiesOf(g, t).filter((c) => c === copy).length

/** The share of an order an animal fills: 0 where it lacks any of it, 1 with all of it shown fully. */
export function fills(o: Pick<Order, 'whom' | 'wants'>, a: { readonly species: SpeciesId; readonly genes: Genes }): number {
  if (!isWhom(o.whom, a.species)) return 0
  const n = o.wants.map((w) => showsOf(a.genes, w))
  return n.some((x) => x === 0) ? 0 : n.reduce((m, x) => m + x, 0) / (2 * n.length)
}
/** What an order pays over the animal's price, $M, for one that fills all of it, or this share. */
export const orderPaysM = (o: Pick<Order, 'whom' | 'wants'>, share = 1): number =>
  Math.round(BOARD.paysM[Math.min(o.wants.length, BOARD.paysM.length) - 1]! * (o.whom === 'hunter' || (o.whom !== 'any' && o.whom !== 'grazer' && isHunter(o.whom)) ? BOARD.hunter : 1) * share * 10) / 10

/** Who could go: every animal in a pen or a crate, and the grown young ones, those that fill it best first; and nobody he has given a name, a coat or a stone, or drawn (R397). */
export const mayGo = (isle: Isle, o: Order): readonly { readonly who: Owned; readonly share: number }[] =>
  ownedOf(isle, HATCHERY.growDays).filter((a) => a.at.kind !== 'young' || a.at.grown).map((who) => ({ who, share: fills(o, who) })).filter((x) => x.share > 0 && !isHis(isle, x.who)).sort((x, y) => y.share - x.share || FB_SPECIES[x.who.species].priceM - FB_SPECIES[y.who.species].priceM)

/** The first that has all an order asks for and is not offered for it, because it is his own (dear.ts); undefined: none. */
export const keptBack = (isle: Isle, o: Order): Owned | undefined => ownedOf(isle, HATCHERY.growDays).find((a) => (a.at.kind !== 'young' || a.at.grown) && fills(o, a) === 1 && isHis(isle, a))

/** The next order for the board, or null: nothing to ask for yet. */
function drawn(isle: Isle, easy: boolean, lately: readonly string[]): Omit<Order, 'key'> | null {
  const { bred } = isle, rng = createRng(isle.seed).fork(`order:${bred.lastOrder}`), up = new Set([...bred.orders.map((o) => o.id), ...lately])
  const own = ownedOf(isle, HATCHERY.growDays)
  const known = (w: Asked): boolean => bred.met.includes(w[0])
  const one = (): Omit<Order, 'key'> | null => {
    // Something an animal here shows already, a little or fully.
    const can = ORDERS_ONE.filter((w) => known(w) && !up.has(w[1]) && own.some((a) => showsOf(a.genes, w) > 0))
    const w = can[rng.int(Math.max(1, can.length))]
    return w ? { id: w[1], whom: 'any', wants: [w] } : null
  }
  if (easy) { const o = one(); if (o) return o }
  const kinds = new Set(own.map((a) => a.species))
  // For kinds he has, and nothing that is not of any such kind by nature unless a jar of it stands in the drawer.
  const could = (whom: Whom, w: Asked): boolean => [...kinds].some((s) => isWhom(whom, s) && (ofItsKind(s, w[0]).includes(w[1]) || bred.jars.some((j) => j.copy === w[1])))
  const more = ORDERS_MORE.filter((f) => !up.has(f.id) && f.wants.every((w) => known(w) && could(f.whom, w)) && (!f.needs || firstOf(isle, f.needs)) && (!f.gives || (bred.filled >= 2 && !bred.jars.some((j) => j.copy === f.gives![1]))))
  // One that brings a sample comes as soon as it may.
  const f = more.find((x) => x.gives) ?? more[rng.int(Math.max(1, more.length))]
  return f ? { id: f.id, whom: f.whom, wants: f.wants, ...(f.gives ? { gives: f.gives } : {}) } : one()
}

/** What somebody could ask for of the animal he has drawn, each trait once, as many as the board pays for. */
const drawnAsks = (want: Want): Asked[] => ORDERS_ONE.filter((w, i, all) => showsOf(want.genes, w) > 0 && all.findIndex((x) => x[0] === w[0] && showsOf(want.genes, x) > 0) === i).slice(0, BOARD.paysM.length)
/** Whether an order is for the animal he has drawn, two things of it at the least where he drew as many (R373): it would do as he drew it, and so would a brother that shows as much. */
export const forHis = (isle: Isle, o: Pick<Order, 'whom' | 'wants'>): boolean => { const { want } = isle.bred; return want !== null && o.wants.length >= Math.min(2, drawnAsks(want).length) && fills(o, want) > 0 }
/** Somebody who asks for it: one who always writes for such a one, or somebody who asks for all of it. Null while he has drawn nothing that anybody asks for. */
function alsoWanted(isle: Isle): Omit<Order, 'key'> | null {
  const { bred } = isle, wants = bred.want ? drawnAsks(bred.want) : [], up = new Set(bred.orders.map((o) => o.id)), late = bred.wrote ?? []
  if (!wants.length) return null
  const form = ORDERS_MORE.find((f) => !f.gives && (!f.needs || firstOf(isle, f.needs)) && !up.has(f.id) && !late.includes(f.id) && forHis(isle, f))
  if (form) return { id: form.id, whom: form.whom, wants: form.wants }
  const who = [...wants].sort((a, b) => Number(up.has(a[1])) - Number(up.has(b[1])) || late.indexOf(a[1]) - late.indexOf(b[1]))[0]!
  return { id: who[1], whom: wants.length > 1 ? bred.want!.species : 'any', wants }
}

/** Whether somebody here could fill one of these. */
const anyFills = (isle: Isle): boolean => isle.bred.orders.some((o) => mayGo(isle, o).length > 0)
const posted = (isle: Isle, o: Omit<Order, 'key'>): Isle => {
  const { bred } = isle, key = bred.lastOrder + 1
  return { ...isle, bred: { ...bred, orders: [...bred.orders, { ...o, key }], lastOrder: key, wrote: [...(bred.wrote ?? []).filter((id) => id !== o.id), o.id].slice(-WROTE) } }
}
/** The morning's post: one more order where the board has room, for something he has while nothing on it is. And while none is for what he has drawn, one that is, whatever hangs there. */
export function ordersCome(isle: Isle): Isle {
  const { bred } = isle
  if (bred.clutches < BOARD.after) return isle
  const his = bred.want && BOARD.wanted > 0 && bred.orders.length < BOARD.open + BOARD.wanted && !bred.orders.some((o) => forHis(isle, o)) ? alsoWanted(isle) : null
  if (his) return posted(isle, his)
  if (bred.orders.length >= BOARD.open) return isle
  // Whoever wrote of late does not write the same again (breeds-2: the harbour police's letter, twice in two days); but somebody writes for what is here, if only they can.
  const easy = !anyFills(isle), lately = bred.wrote ?? [], can = (o: Omit<Order, 'key'> | null): boolean => o !== null && (!easy || mayGo(isle, { ...o, key: 0 }).length > 0)
  const fresh = drawn(isle, easy, lately), o = can(fresh) ? fresh : drawn(isle, easy, []) ?? fresh
  return o ? posted(isle, o) : isle
}
/** How many of the last who wrote are remembered. */
const WROTE = 8
