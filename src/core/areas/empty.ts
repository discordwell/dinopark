/**
 * Pens nobody lives in (R331): one whose animal got away or died stands as it stood, with its fence, its look, its
 * furniture and its ways, until the player has somebody move in or takes it down. It is a ground of the site
 * (`FbGround.empty`), so nothing is built on it and no guest comes for it.
 */
import { FB_FENCE, type FenceKind } from '../data/frontBack.ts'
import { penEnds, sideOf, squareCells, type Cast, type FbGround, type FbPark, type FbPen, type Had, type PenLook } from '../frontback/park.ts'
import type { Area, Crate } from './state.ts'

/** A pen that stands empty. */
export type EmptyPen = FbGround & { readonly empty: NonNullable<FbGround['empty']> }
const isEmpty = (g: FbGround): g is EmptyPen => g.empty !== undefined
export const emptyPens = (site: Pick<FbPark, 'grounds'>): readonly EmptyPen[] => site.grounds.filter(isEmpty)
export const emptyOf = (site: Pick<FbPark, 'grounds'>, id: number): EmptyPen | undefined => emptyPens(site).find((g) => g.id === id)

/** The area with nobody in this pen any more. */
export function leftEmpty(area: Area, pen: FbPen, day: number): Area {
  const { site } = area, { front, back } = penEnds(pen), { [pen.id]: _care, ...attention } = site.attention
  const ground: EmptyPen = { id: pen.id, use: 'safari', species: pen.species, head: 0, name: pen.name, cells: squareCells(pen.corner, sideOf(pen))!, fence: pen.fence, front, back, empty: { pen, since: day } }
  return { ...area, site: { ...site, attention, pens: site.pens.filter((p) => p.id !== pen.id), broken: site.broken.filter((id) => id !== pen.id), grounds: [...site.grounds.filter((g) => g.id !== pen.id), ground] } }
}

/** What a fence cost over plain wire, $M. */
export const fenceM = (f: FenceKind | undefined): number => (f ? FB_FENCE[f].priceM : 0)
/** The better of two fences that were paid for stands; the other brings back what it cost. */
export const fencesMet = (stands: FenceKind, comes: FenceKind | undefined): { readonly fence: FenceKind; readonly backM: number } =>
  (fenceM(comes) > fenceM(stands) ? { fence: comes!, backM: fenceM(stands) } : { fence: stands, backM: fenceM(comes) })

/** What was made for an animal, which goes where it goes (R329): how its pen looks, and the statues of it nobody has stood up yet. */
export const theirs = (x: { readonly look?: PenLook | undefined; readonly casts?: readonly Cast[] | undefined; readonly wood?: number | undefined; readonly had?: readonly Had[] | undefined }): { readonly look?: PenLook; readonly casts?: readonly Cast[]; readonly wood?: number; readonly had?: readonly Had[] } => ({ ...(x.had?.length ? { had: x.had } : {}), ...(x.look ? { look: x.look } : {}), ...(x.casts?.length ? { casts: x.casts } : {}), ...(x.wood ? { wood: x.wood } : {}) })

/** Whoever moves into a pen: out of a crate, the nursery's yard, or bought. */
export type Mover = Pick<Crate, 'species' | 'name' | 'coat' | 'genes' | 'who' | 'zoo' | 'care' | 'fence' | 'look' | 'casts' | 'wood' | 'had'>
/** The pen as it stands with somebody else in it from this day on, and what the fence it brought along is worth. */
export function housed(pen: FbPen, who: Mover, day: number): { readonly pen: FbPen; readonly backM: number } {
  const { coat: _c, genes: _g, who: _w, zoo: _z, named: _n, casts: _s, wood: _p, had: _h, ...stands } = pen, { fence, backM } = fencesMet(pen.fence, who.fence)
  return { backM, pen: { ...stands, stands: day, fence, species: who.species, name: who.name, ...(who.coat ? { coat: who.coat } : {}), ...(who.genes ? { genes: who.genes } : {}), ...(who.who === undefined ? {} : { who: who.who }), ...(who.zoo ? { zoo: true as const } : {}), ...theirs(who) } }
}
/** Whether it is a pen of the size this animal needs. */
export const fitsIn = (pen: Pick<FbPen, 'species' | 'genes'>, who: Pick<Mover, 'species' | 'genes'>): boolean =>
  sideOf(pen) === sideOf({ species: who.species, ...(who.genes ? { genes: who.genes } : {}) })

/** Somebody moves into an empty pen of its size. */
export function movedIn(area: Area, g: EmptyPen, who: Mover, day: number): { readonly area: Area; readonly backM: number } {
  const { site } = area, { pen, backM } = housed(g.empty.pen, who, day)
  return { backM, area: { ...area, site: { ...site, grounds: site.grounds.filter((x) => x.id !== g.id), pens: [...site.pens, pen].sort((p, q) => p.id - q.id), attention: who.care ? { ...site.attention, [pen.id]: who.care } : site.attention } } }
}

const drawn = new WeakMap<FbPark, FbPark>()
/** The site with its empty pens among the others: for whoever draws them. No rule reads it. */
export function withEmpty(site: FbPark): FbPark {
  const empty = emptyPens(site)
  if (!empty.length) return site
  let out = drawn.get(site)
  if (!out) drawn.set(site, (out = { ...site, pens: [...site.pens, ...empty.map((g) => g.empty.pen)].sort((p, q) => p.id - q.id), grounds: site.grounds.filter((g) => !g.empty) }))
  return out
}
