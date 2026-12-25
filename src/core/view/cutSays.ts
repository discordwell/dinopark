/** What a click would take up of what the player planted, said before it: the walk to a new pen had cut his hedge in two, and he saw it a day later (day-2, 2026-12-24). */
import type { SceneryKind } from '../data/scenery.ts'
import type { Laid } from '../frontback/actions.ts'
import { KIND, type FbPark, type FbPiece } from '../frontback/park.ts'
import { cellOfSpot, isKept, settled, spotsOf, statueOf } from '../frontback/pieces.ts'
import { CALLED, CRATED } from './gardenWords.ts'
import { CUTS, YOUR_PLANTS, namesOf } from './runWords.ts'

export interface Cut { /** What is cut; '' where only a kept piece goes. */ readonly text: string; /** Of kept ones, that they go into crates; '' for none. */ readonly crated: string; /** "your hedge and your flowers" */ readonly what: string; readonly cells: readonly number[] }
/** Null where nothing goes. `laid`: the ways the click lays, which are named where it is they that cut. */
export function cutBy(was: FbPark, now: FbPark, laid: Pick<Laid, 'path' | 'lane'>): Cut | null {
  if (!was.decor?.length || was.decor === now.decor) return null
  const stays = new Set(now.decor?.map((p) => p.id)), gone = was.decor.filter((p) => !stays.has(p.id))
  if (!gone.length) return null
  const plants = gone.filter((p) => !isKept(p)), kept = gone.filter(isKept), cellsOf = (of: readonly FbPiece[]): number[] => [...new Set(of.flatMap((p) => (spotsOf(p) ?? []).map(cellOfSpot)))]
  const cells = cellsOf(plants)
  const by = cells.some((c) => laid.path.includes(c)) ? 'walk' : cells.some((c) => laid.lane.includes(c)) ? 'lane' : 'self'
  const many = new Map<SceneryKind, number>()
  for (const p of plants) many.set(p.kind, (many.get(p.kind) ?? 0) + 1)
  const kinds = [...many].sort((a, b) => b[1] - a[1]).map(([k]) => k)
  return { text: plants.length ? CUTS[by](kinds) : '', crated: kept.length ? CRATED.will(cratedNames(was, kept), kept.length) : '', what: [...(kept.length ? [cratedNames(was, kept)] : []), ...(plants.length ? [YOUR_PLANTS(kinds)] : [])].join(' and '), cells: cellsOf(gone) }
}
/** The same as the hand says it. */
export const cutRows = (cut: Cut | null | undefined): { readonly icon: 'flower' | null; readonly text: string; readonly bad: true; readonly own?: true }[] =>
  (cut ? [...(cut.crated ? [{ icon: null, text: cut.crated, bad: true as const, own: true as const }] : []), ...(cut.text ? [{ icon: 'flower' as const, text: cut.text, bad: true as const }] : [])] : [])
/** The kept ones by name, each statue's animal as it is called now. */
export const cratedNames = (park: FbPark, kept: readonly FbPiece[]): string => namesOf(kept.map((p) => { const of = statueOf(park, p); return CALLED(of ? { ...p, of } : p) }))
/** What went into crates between two parks, by name and number; null where nothing did. */
export function cratedBy(was: FbPark, now: FbPark): { readonly names: string; readonly n: number } | null {
  if (!now.crated?.length || now.crated === was.crated) return null
  const had = new Set(was.crated?.map((p) => p.id)), kept = now.crated.filter((p) => !had.has(p.id))
  return kept.length ? { names: cratedNames(now, kept), n: kept.length } : null
}
/** What goes for the ground a ride in hand has taken so far, `stood` with its station and these squares its own: said at the piece that takes it, and not only at the click that builds the whole. */
export function cutUnder(was: FbPark, stood: FbPark, cells: readonly number[], laid: Pick<Laid, 'path' | 'lane'>): Cut | null {
  if (!was.decor?.length) return null
  const kind = stood.kind.slice()
  for (const c of cells) kind[c] = KIND.building
  const { decor } = settled({ ...stood, kind })
  return cutBy(was, decor ? { ...stood, decor } : stood, laid)
}
