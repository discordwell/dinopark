/**
 * What gives way to what, as the hand shows it before the click (D294). day-6 had found the place for a pen, set a keepers' yard, and the yard's lane "had pushed the pen aside without a word":
 * a thing in hand goes to the nearest ground that takes it, and never said for what it had moved; and what a new way takes away of his own stood unmarked. No page in it.
 */
import { asCorner } from '../../core/areas/fits.ts'
import { KIND, squareCells, type FbPark } from '../../core/frontback/park.ts'
import { spotsOf } from '../../core/frontback/pieces.ts'
import { thingAt } from '../../core/view/lineView.ts'

/**
 * What stands on the ground under the pointer, where the thing in hand, `side` squares wide, has moved aside to `corner` for it, and the squares it has there. Null where it stands under the
 * pointer, where no place near takes it, and where nothing with a name is on those squares: then it is its walk or its lane that finds no way. `own`: what is being moved is in nobody's way.
 */
export function asideFor(site: FbPark, side: number, hover: number, corner: number, own = -1): { readonly what: string; readonly cells: readonly number[] } | null {
  const want = asCorner(side, hover)
  if (want === corner) return null
  const cells = (squareCells(want, side) ?? []).filter((c) => site.kind[c] !== KIND.free && (own < 0 || site.owner[c] !== own)), found = cells.map((c) => ({ c, what: thingAt(site, c) })).filter((x): x is { c: number; what: string } => x.what !== null)
  if (!found.length) return null
  // The one that has the most of them.
  const many = new Map<string, number>()
  for (const { what } of found) many.set(what, (many.get(what) ?? 0) + 1)
  const what = [...many].reduce((a, b) => (b[1] > a[1] ? b : a))[0]
  return { what, cells: found.filter((x) => x.what === what).map((x) => x.c) }
}

/** The garden's spots of everything of his own that is gone from one site to the other. */
export function goesFor(was: Pick<FbPark, 'decor'>, now: Pick<FbPark, 'decor'>): readonly number[] {
  if (!was.decor?.length || was.decor === now.decor) return []
  const stays = new Set(now.decor?.map((p) => p.id))
  return was.decor.filter((p) => !stays.has(p.id)).flatMap((p) => spotsOf(p) ?? [])
}
