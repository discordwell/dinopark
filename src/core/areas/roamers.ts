/**
 * Who has a name keeps it, wherever it runs (R425). An animal of his own let loose on a range is there as itself: all that its crate had of it
 * goes in with it, and it has a number among the site's things as a pen has, by which its card, a statue of it, a letter or a day of his own
 * finds it. It is one head of the herd it runs with (state.ts Range: `prey` and `pack` count it), and never one that goes: it does not
 * starve, nothing eats it, no gun and no sale takes it. It is fetched home into its crate, and out of that it goes where any other goes.
 */
import { PREY, isHunterKind, type PreyKind } from '../data/island.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { FbPen } from '../frontback/park.ts'
import { theirs } from './empty.ts'
import { areaOf, withArea, type Area, type Crate, type Isle, type Range, type Roamer } from './state.ts'

/** Those of a kind that have a name on this range. */
const ofKind = (r: Pick<Range, 'named'>, kind: SpeciesId | undefined): number => (r.named ?? []).filter((n) => n.species === kind).length
/** How many of its herd and of its pack have a name: those that stay whatever happens to the rest. */
export interface Named { readonly prey: number; readonly pack: number }
export const NOBODY_NAMED: Named = { prey: 0, pack: 0 }
export const namedIn = (r: Pick<Range, 'prey' | 'pack' | 'named'>): Named => (r.named?.length ? { prey: ofKind(r, r.prey?.kind), pack: ofKind(r, r.pack?.kind) } : NOBODY_NAMED)
/** Heads of its herd or its pack that nobody knows by name: only these are sold. */
export const namelessIn = (r: Pick<Range, 'prey' | 'pack' | 'named'>, what: 'prey' | 'pack'): number => (r[what]?.n ?? 0) - namedIn(r)[what]

export interface Loose { readonly area: Area; readonly range: Range; readonly who: Roamer }
/** Everybody with a name on the ranges of an area. */
export const looseIn = (area: Area): readonly Loose[] => area.ranges.flatMap((range) => (range.named ?? []).map((who) => ({ area, range, who })))
export const looseBy = (area: Area, id: number): Loose | undefined => looseIn(area).find((l) => l.who.id === id)
/** The same by its number among the island's kin. */
export const looseWho = (isle: Pick<Isle, 'areas'>, who: number): Loose | undefined => isle.areas.flatMap(looseIn).find((l) => l.who.who === who)

/** Whoever of his lives in an area with a place to look for it: in its pen, or loose on a range. */
export type Living = FbPen | Roamer
export const livingIn = (area: Area): readonly Living[] => (area.ranges.some((r) => r.named?.length) ? [...area.site.pens, ...looseIn(area).map((l) => l.who)] : area.site.pens)
export const livingBy = (area: Area, id: number): Living | undefined => area.site.pens.find((p) => p.id === id) ?? looseBy(area, id)?.who

/** One of them as a pen's animal, for what the zoo's rules and words ask of an animal and not of its pen: it stands in the middle of its range, behind no fence of its own. */
export function asPen({ who, range, area }: Loose): FbPen {
  const { id, species, name, care: _care, strong: _strong, own: _own, raised: _raised, fence: _fence, coat, genes, who: kin, zoo, ...rest } = who
  const cells = area.site.grounds.find((g) => g.id === range.id)?.cells ?? [0]
  return { id, species, name, corner: cells[cells.length >> 1]!, turn: 'south', fence: 'wire', ...(coat ? { coat } : {}), ...(genes ? { genes } : {}), ...(kin === undefined ? {} : { who: kin }), ...(zoo ? { zoo } : {}), ...theirs(rest) }
}

const withRange = (area: Area, r: Range): Area => ({ ...area, ranges: area.ranges.map((x) => (x.id === r.id ? r : x)) })
/** One of them with something about it changed. */
export function changed(area: Area, id: number, f: (who: Roamer) => Roamer): Area {
  const l = looseBy(area, id)
  return l ? withRange(area, { ...l.range, named: l.range.named!.map((n) => (n === l.who ? f(n) : n)) }) : area
}

/** Out of its crate and onto a range of an area: the herd takes after it, as after the one before it. */
export function letLoose(area: Area, r: Range, crate: Crate): Area {
  const { key: _key, at: _at, raised: _raised, ...animal } = crate, kind = crate.species as PreyKind
  const next: Range = { ...r, prey: { kind, n: (r.prey?.n ?? 0) + 1 }, founders: [...(r.prey ? r.founders ?? [] : []), crate.genes ?? {}].slice(-2), named: [...(r.named ?? []), { ...animal, id: area.site.nextId }] }
  return withRange({ ...area, site: { ...area.site, nextId: area.site.nextId + 1 } }, next)
}
/** Off its range: the area without it, and it as it goes into a crate. The herd it leaves takes after it still, for as long as there is one. */
export function offRange(area: Area, id: number): { readonly area: Area; readonly animal: Omit<Crate, 'key' | 'at'> } | null {
  const l = looseBy(area, id)
  if (!l) return null
  const { id: _id, ...animal } = l.who, what = isHunterKind(l.who.species) ? 'pack' : 'prey', lives = l.range[what]
  const { founders, ...bare } = l.range, left = lives && lives.kind === l.who.species ? (lives.n > 1 ? { ...lives, n: lives.n - 1 } : null) : lives
  const herd = what === 'prey' ? left : l.range.prey
  return { area: withRange(area, { ...bare, ...(herd && founders ? { founders } : {}), named: l.range.named!.filter((n) => n !== l.who), [what]: left }), animal }
}
/** Everybody with a name on one range into crates by its area's road: it is taken down, or its ground is another's. */
export function allHome(isle: Isle, area: Area, r: Range): Isle {
  let next = isle
  for (const { id: _id, ...animal } of r.named ?? []) next = { ...next, crates: [...next.crates, { key: next.nextCrate, ...animal, ...(area.id === 'landing' ? {} : { at: area.id }) }], nextCrate: next.nextCrate + 1 }
  return next
}
/** One of them fetched home, whoever it is: into its crate. */
export function fetchedHome(isle: Isle, area: Area, id: number): Isle | null {
  const off = offRange(areaOf(isle, area.id)!, id)
  return off && { ...withArea(isle, off.area), crates: [...isle.crates, { key: isle.nextCrate, ...off.animal, ...(area.id === 'landing' ? {} : { at: area.id }) }], nextCrate: isle.nextCrate + 1 }
}
/** Whether a herd can take after one of its kind. */
export const grazes = (species: SpeciesId): species is PreyKind => species in PREY
