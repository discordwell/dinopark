/**
 * Who has a name keeps it, wherever it runs (R425). An animal of his own let loose on a range is there as itself: all that its crate had of it
 * goes in with it, and it has a number among the site's things as a pen has, by which its card, a statue of it, a letter or a day of his own
 * finds it. With its own kind it is one head of the herd or the pack (state.ts Range: `prey` and `pack` count it); among another it is somebody that runs along.
 * And it is never one that goes: it does not
 * starve, nothing eats it, no gun and no sale takes it. It is fetched home into its crate, and out of that it goes where any other goes.
 */
import { PREY, isHunterKind, type HunterKind, type PreyKind } from '../data/island.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Cast, FbPen, FbPiece } from '../frontback/park.ts'
import { castIs } from '../frontback/pieces.ts'
import { theirs } from './empty.ts'
import { areaOf, withArea, type Area, type Calf, type Crate, type Head, type Isle, type Range, type Roamer } from './state.ts'

/** Those of a kind that have a name on this range. */
const ofKind = (r: Pick<Range, 'named'>, kind: SpeciesId | undefined): number => (r.named ?? []).filter((n) => n.species === kind).length
/** Those with a name that run along and are of neither kind: somebody, and not a second herd. */
export const guestsIn = (r: Pick<Range, 'prey' | 'pack' | 'named'>): readonly Roamer[] => (r.named ?? []).filter((n) => n.species !== r.prey?.kind && n.species !== r.pack?.kind)
/** Heads on a range, whoever they are. */
export const headsOn = (r: Pick<Range, 'prey' | 'pack' | 'named'>): number => (r.prey?.n ?? 0) + (r.pack?.n ?? 0) + guestsIn(r).length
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
  return { id, species, name, corner: cells[cells.length >> 1]!, turn: 'south', fence: 'wire', ...(coat ? { coat } : {}), ...(genes ? { genes } : {}), ...(kin === undefined ? {} : { who: kin }), ...(zoo ? { zoo } : {}), ...(rest.lately ? { lately: rest.lately } : {}), ...theirs(rest) }
}

const withRange = (area: Area, r: Range): Area => ({ ...area, ranges: area.ranges.map((x) => (x.id === r.id ? r : x)) })
/** One of them with something about it changed. */
export function changed(area: Area, id: number, f: (who: Roamer) => Roamer): Area {
  const l = looseBy(area, id)
  return l ? withRange(area, { ...l.range, named: l.range.named!.map((n) => (n === l.who ? f(n) : n)) }) : area
}

/**
 * A range whose herd or pack is gone while somebody with a name is there yet: the first of them that eats plants is its herd now, with all of its kind, and the first that
 * hunts its pack. And a herd that is gone has nobody left to take after.
 */
export function settledRange(r: Range): Range {
  const first = <K extends PreyKind | HunterKind>(is: (s: SpeciesId) => s is K): Head<K> | null => { const who = (r.named ?? []).map((n) => n.species).find(is); return who ? { kind: who, n: ofKind(r, who) } : null }
  const { founders, ...bare } = r, prey = r.prey ?? first(grazes), pack = r.pack ?? first(isHunterKind)
  const led = (r.prey && founders) ?? r.named?.filter((n) => n.species === prey?.kind).slice(-2).map((n) => n.genes ?? {})
  // Fewer heads without a name than young ones waiting for one: the first born of those are gone with the rest.
  const now: Range = { ...bare, prey, pack, ...(led?.length ? { founders: led } : {}) }
  return now.young?.length ? { ...now, young: youngLeft(now, now.young) } : now
}
/** So many of a kind wait on a range for a name at the most; after that the first born of them is one of the herd. */
export const CALVES = 4
const youngLeft = (r: Range, all: readonly Calf[]): readonly Calf[] =>
  (['prey', 'pack'] as const).flatMap((what) => { const n = Math.min(CALVES, namelessIn(r, what)); return n > 0 ? all.filter((c) => c.species === r[what]?.kind).slice(-n) : [] }).sort((a, b) => a.key - b.key)

/** The statues of one that has no pen to keep them, cast already: they wait in that area's Garden, for nothing, as those of whoever stayed behind do (R329). */
export function withStatues(area: Area, who: Pick<Crate, 'species' | 'name' | 'coat' | 'genes' | 'had'>, casts: readonly Cast[], day: number): Area {
  const { site } = area, from = site.nextPiece ?? 1, { species, name, coat, genes } = who
  const boxes = casts.map((cast, i): FbPiece => { const { moment, ...is } = castIs(who, cast); return { id: from + i, kind: 'statue', spot: 0, turn: 'south', ink: 0, day, came: true, ...is, of: { pen: -1, species, name, ...(coat ? { coat } : {}), ...(genes ? { genes } : {}), ...(moment ? { moment } : {}) } } })
  return boxes.length ? { ...area, site: { ...site, crated: [...(site.crated ?? []), ...boxes], nextPiece: from + boxes.length } } : area
}

/** Out of its crate and onto a range of an area. The herd takes after one of its own kind, as after the one before it; one of another kind is somebody among them; and a hunter hunts. */
export function letLoose(area: Area, r: Range, crate: Crate, day: number): Area {
  const { key: _key, at: _at, raised: _raised, casts, ...animal } = crate, { species } = crate, joins = (h: Head<PreyKind | HunterKind> | null): boolean => h?.kind === species
  const named = [...(r.named ?? []), { ...animal, id: area.site.nextId }]
  const next: Range = joins(r.prey) ? { ...r, named, prey: { ...r.prey!, n: r.prey!.n + 1 }, founders: [...(r.founders ?? []), crate.genes ?? {}].slice(-2) } : { ...r, named, ...(joins(r.pack) ? { pack: { ...r.pack!, n: r.pack!.n + 1 } } : {}) }
  return withStatues(withRange({ ...area, site: { ...area.site, nextId: area.site.nextId + 1 } }, settledRange(next)), crate, casts ?? [], day)
}
/** A lot of another kind may come to a herd of which everybody has a name: then theirs is the herd, and those run along. */
export const makesRoom = (r: Range, what: 'prey' | 'pack'): Range => (r[what] && namelessIn(r, what) === 0 ? { ...(what === 'prey' ? bareOf(r) : r), [what]: null } : r)
const bareOf = ({ founders: _, ...r }: Range): Range => r
/** Off its range: the area without it, and it as it goes into a crate. The herd it leaves takes after it still, for as long as there is one. */
export function offRange(area: Area, id: number): { readonly area: Area; readonly animal: Omit<Crate, 'key' | 'at'> } | null {
  const l = looseBy(area, id)
  if (!l) return null
  const { id: _id, lately: _l, ...animal } = l.who, what = isHunterKind(l.who.species) ? 'pack' : 'prey', lives = l.range[what]
  const left = lives && lives.kind === l.who.species ? (lives.n > 1 ? { ...lives, n: lives.n - 1 } : null) : lives
  return { area: withRange(area, settledRange({ ...l.range, named: l.range.named!.filter((n) => n !== l.who), [what]: left })), animal }
}
/** Everybody with a name on one range into crates by its area's road: it is taken down, or its ground is another's. */
export function allHome(isle: Isle, area: Area, r: Range): Isle {
  let next = isle
  for (const { id: _id, lately: _l, ...animal } of r.named ?? []) next = { ...next, crates: [...next.crates, { key: next.nextCrate, ...animal, ...(area.id === 'landing' ? {} : { at: area.id }) }], nextCrate: next.nextCrate + 1 }
  return next
}
/** One of them fetched home, whoever it is: into its crate. */
export function fetchedHome(isle: Isle, area: Area, id: number): Isle | null {
  const off = offRange(areaOf(isle, area.id)!, id)
  return off && { ...withArea(isle, off.area), crates: [...isle.crates, { key: isle.nextCrate, ...off.animal, ...(area.id === 'landing' ? {} : { at: area.id }) }], nextCrate: isle.nextCrate + 1 }
}
/** Whether a herd can take after one of its kind. */
export const grazes = (species: SpeciesId): species is PreyKind => species in PREY
