/**
 * Pens nobody lives in (R331): one whose animal got away or died stands as it stood, with its fence, its look, its
 * furniture and its ways, until the player has somebody move in or takes it down. It is a ground of the site
 * (`FbGround.empty`), so nothing is built on it and no guest comes for it.
 */
import { FB_FENCE, type FenceKind } from '../data/frontBack.ts'
import { sideOf, type Cast, type FbPen, type Had, type Killed, type PenLook } from '../frontback/park.ts'
import { emptied, type EmptyPen } from '../frontback/left.ts'
import type { Area, Crate } from './state.ts'

export { emptyOf, emptyPens, withEmpty, type EmptyPen } from '../frontback/left.ts'

/** The area with nobody in this pen any more. */
export function leftEmpty(area: Area, pen: FbPen, day: number): Area {
  const { site } = area, { [pen.id]: _care, ...attention } = site.attention
  return { ...area, site: { ...site, attention, pens: site.pens.filter((p) => p.id !== pen.id), broken: site.broken.filter((id) => id !== pen.id), grounds: [...site.grounds.filter((g) => g.id !== pen.id), emptied(pen, day)] } }
}

/** What a fence cost over plain wire, $M. */
export const fenceM = (f: FenceKind | undefined): number => (f ? FB_FENCE[f].priceM : 0)
/** The better of two fences that were paid for stands; the other brings back what it cost. */
export const fencesMet = (stands: FenceKind, comes: FenceKind | undefined): { readonly fence: FenceKind; readonly backM: number } =>
  (fenceM(comes) > fenceM(stands) ? { fence: comes!, backM: fenceM(stands) } : { fence: stands, backM: fenceM(comes) })

/** What was made for an animal, which goes where it goes (R329): how its pen looks, and the statues of it nobody has stood up yet; that it knows him since the night (R389, R433), and whom it has killed (R451). */
export const theirs = (x: { readonly look?: PenLook | undefined; readonly casts?: readonly Cast[] | undefined; readonly wood?: number | undefined; readonly had?: readonly Had[] | undefined; readonly carer?: number | undefined; readonly knows?: true | undefined; readonly killed?: Killed | undefined }): { readonly look?: PenLook; readonly casts?: readonly Cast[]; readonly wood?: number; readonly had?: readonly Had[]; readonly carer?: number; readonly knows?: true; readonly killed?: Killed } => ({ ...(x.killed ? { killed: x.killed } : {}), ...(x.knows ? { knows: true as const } : {}),...(x.carer === undefined ? {} : { carer: x.carer }), ...(x.had?.length ? { had: x.had } : {}), ...(x.look ? { look: x.look } : {}), ...(x.casts?.length ? { casts: x.casts } : {}), ...(x.wood ? { wood: x.wood } : {}) })

/** Whoever moves into a pen: out of a crate, the nursery's yard, or bought. */
export type Mover = Pick<Crate, 'species' | 'name' | 'coat' | 'genes' | 'who' | 'zoo' | 'care' | 'fence' | 'look' | 'casts' | 'wood' | 'had' | 'carer' | 'knows' | 'killed'>
/** The pen as it stands with somebody else in it from this day on, and what the fence it brought along is worth. */
export function housed(pen: FbPen, who: Mover, day: number): { readonly pen: FbPen; readonly backM: number } {
  const { coat: _c, genes: _g, who: _w, zoo: _z, named: _n, casts: _s, wood: _p, had: _h, carer: _k, lately: _l, knows: _i, killed: _d, ...stands } = pen, { fence, backM } = fencesMet(pen.fence, who.fence)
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

