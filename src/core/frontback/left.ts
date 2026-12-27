/**
 * One of his that is given or sold away (R391). day-5, 2026-12-26, who let Juniper go to a triceratops that sat by itself: "Her pen, fence, copper
 * tree, walk colours: gone in one blink, bare grass, no farewell, no van, no word. The coldest second of the game." So one he made something of leaves
 * its place as it was, with nobody in it, until he takes that up himself; the island has had such pens since R331 (areas/empty.ts). One without a name
 * of his own or a statue is stock, and goes as stock does.
 */
import { penEnds, sideOf, squareCells, type FbGround, type FbPark, type FbPen } from './park.ts'

/** To whom one has gone: the park that takes whoever is sold, the rancher or the small zoo that asked for it (running/offers.ts), or whoever wrote for one on the island (areas/orders.ts); and how many of ours went that way before. */
export interface GoneTo { readonly kind: 'park' | 'buyer' | 'company' | 'order'; readonly nth: number }
/** A pen nobody lives in, as it stood. */
export type EmptyPen = FbGround & { readonly empty: NonNullable<FbGround['empty']> }

/** Whether he made something of it: it has a name he gave it, a statue of it stands or waits (what he wrote stands on a statue), or it came over the sea with him. */
export const isDearToHim = (park: Pick<FbPark, 'decor' | 'crated'>, pen: FbPen): boolean =>
  pen.named === true || pen.zoo === true || (pen.casts?.length ?? 0) > 0 || [...(park.decor ?? []), ...(park.crated ?? [])].some((d) => d.of?.pen === pen.id)

/** Its ground with nobody in it any more, from this day on. */
export function emptied(pen: FbPen, day: number, to?: GoneTo): EmptyPen {
  const { front, back } = penEnds(pen)
  return { id: pen.id, use: 'safari', species: pen.species, head: 0, name: pen.name, cells: squareCells(pen.corner, sideOf(pen))!, fence: pen.fence, front, back, empty: { pen, since: day, ...(to ? { to } : {}) } }
}
export const emptyPens = (site: Pick<FbPark, 'grounds'>): readonly EmptyPen[] => site.grounds.filter((g): g is EmptyPen => g.empty !== undefined)
export const emptyOf = (site: Pick<FbPark, 'grounds'>, id: number): EmptyPen | undefined => emptyPens(site).find((g) => g.id === id)

/**
 * Whether its name hangs over the gate still. "After Tansy left, her empty pen kept its sign" (day-7, 2026-12-27, D341): with one that has gone to live elsewhere it comes down, unless he hangs it
 * up again; one that got away may be back, and its name waits for it.
 */
export const signHangs = ({ empty }: EmptyPen): boolean => empty.to === undefined || empty.sign === true
/** The grounds with that sign up, or down again; null where there is none of that number, or it is so already. */
export function withSign(grounds: readonly FbGround[], id: number, up: boolean): readonly FbGround[] | null {
  const g = emptyOf({ grounds }, id)
  if (!g?.empty.to || (g.empty.sign === true) === up) return null
  const { sign: _, ...bare } = g.empty
  return grounds.map((x) => (x === g ? { ...g, empty: up ? { ...bare, sign: true as const } : bare } : x))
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
