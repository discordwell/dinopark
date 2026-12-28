/**
 * What happened on the island with him in it, and who was there (R399). day-4 set five warm lamps round the pen of a young one: "Because of the lamp I lit that night. Nobody asked,
 * nobody will ever see why." What he makes of what has happened to him somebody sees who was there: a man who came out of that night alive, the head nurse, the keeper with the
 * bucket. Each kind of it once in a game, some days later, and only what is true: where nothing true can be said nobody says anything. It is counted nowhere, it pays nothing, and
 * nobody ever tells him that somebody came. Functions of the island alone; the words are view/deedWords.ts, how they stand there game/areas/whoWasThere.ts.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { DEEDS, SETS, type HeartId } from '../data/areas.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import type { SceneryKind } from '../data/scenery.ts'
import { readCoasters } from '../frontback/coasterRead.ts'
import { sideOf, xOf, yOf, W, H, type FbPen, type FbPiece } from '../frontback/park.ts'
import { middleOf } from '../frontback/pieces.ts'
import { hypot2 } from '../geom/exactMath.ts'
import { kinOf } from './bred.ts'
import { lent } from './site.ts'
import type { Area, Isle } from './state.ts'

/** Written down as it happens; `day`: isle.day of it, a night's the day it came out of. */
export type Deed = { readonly area: HeartId; readonly day: number } & (
  /** He lit the lamp over the cold nest in the hatchery's hall; `young`: what lay by it. */
  | { readonly what: 'lamp'; readonly young: SpeciesId }
  /** One of his own stood before him in the dark, his gun was loaded, and he fired no round in that area; `by`: a man who was with him and lives. */
  | { readonly what: 'held'; readonly who: number; readonly by: string }
  /** The squares of the area he went over that night, on his feet and above ground. */
  | { readonly what: 'way'; readonly cells: readonly number[]; readonly by: string }
  /** A man fell in his place; metres of the area. `by`: another, who lives. */
  | { readonly what: 'fell'; readonly name: string; readonly x: number; readonly z: number; readonly by: string }
  /** One got out by day, hurt nobody, and went home behind a keeper's feed; the farthest square it came to. */
  | { readonly what: 'home'; readonly pen: number; readonly at: number }
  /** He had hunters after him, and they came after him into the pen of one of his (LedInto): the head keeper says in the morning how it is. */
  | { readonly what: 'led'; readonly pen: number; readonly slept: boolean; readonly hatch: boolean }
  /** R434, 650: he met the one of his that somebody had ridden away on, with nobody on it; the head groom says in the morning that it is home. */
  | { readonly what: 'rode'; readonly pen: number }
  /** R433: he gave a bottle to the young one that cried in the hatchery's hall: the head nurse has one sentence for it in the morning. `who`: its number, where it is one of the player's own yard. */
  | { readonly what: 'bottle'; readonly young: SpeciesId; readonly who?: number }
  /** R435: he took the large hunter that was out the dinner nobody had brought her: her keeper has one sentence for it in the morning. */
  | { readonly what: 'dinner'; readonly pen: number }
  /** R438: he rode one of his own coasters round in the dark; `by`: a man who was in that night with him and lives, and has one sentence for it in the morning. */
  | { readonly what: 'train'; readonly coaster: number; readonly by: string }
  /** One came out of its shell; `hour`: of that day. */
  | { readonly what: 'hatched'; readonly who: number; readonly hour: number }
)
export type DeedKind = Deed['what']

/** Somebody who was there, at something of his that shows it. `at`: the thing, metres of its area; `since`: isle.day of the last of it set down. */
export interface SeenWhy { readonly deed: Exclude<Deed, { readonly what: 'led' | 'rode' | 'bottle' | 'dinner' | 'train' }>; readonly area: HeartId; readonly at: { readonly x: number; readonly z: number }; readonly since: number; /** The animal it is about, by the name it has now. */ readonly name?: string }

/** With these written down as well; what is too long past to be shown in anything he makes is dropped. */
export const withDeeds = (isle: Isle, more: readonly Deed[]): Isle => {
  const seen = isle.seenWhy ?? [], deeds = [...(isle.deeds ?? []), ...more].filter((d) => !seen.includes(d.what) && isle.day - d.day <= DEEDS.days[d.what] + DEEDS.keeps)
  return deeds.length || isle.deeds?.length ? { ...isle, deeds } : isle
}

type Seen = Pick<SeenWhy, 'at' | 'since' | 'name'>
const boxOff = (pen: FbPen, p: { readonly x: number; readonly z: number }): number => {
  const x0 = xOf(pen.corner) * M, z0 = yOf(pen.corner) * M, s = sideOf(pen) * M
  return hypot2(Math.max(x0 - p.x, 0, p.x - x0 - s), Math.max(z0 - p.z, 0, p.z - z0 - s))
}
/** Set down after it, and while it was fresh. */
const after = (d: Deed, day: number): boolean => day > d.day && day <= d.day + DEEDS.days[d.what]
const isIt = (area: Area, p: FbPiece, pen: FbPen): boolean => p.of !== undefined && p.of.species === pen.species && (p.of.pen === pen.id || p.of.name === pen.name)
/**
 * The longest stretch of a ride, square by square, that goes where he went and in the order he went there, one way or the other: beside it by a square at the most. By the ground
 * alone nearly every ride was "the way we came": a night's walk goes near half of an area.
 */
export function alongWay(ride: readonly number[], his: readonly number[]): readonly number[] {
  const at = new Map<number, number[]>()
  his.forEach((c, i) => { for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) { const u = xOf(c) + x, v = yOf(c) + y; if (u >= 0 && v >= 0 && u < W && v < H) { const q = v * W + u; at.set(q, [...(at.get(q) ?? []), i]) } } })
  let best: readonly number[] = []
  for (const way of [1, -1]) for (let from = 0; from < ride.length; from++) for (const begins of at.get(ride[from]!) ?? []) {
    let now = begins, n = 1
    for (; from + n < ride.length; n++) {
      const next = (at.get(ride[from + n]!) ?? []).filter((i) => (i - now) * way >= 0 && (i - now) * way <= DEEDS.way.step)
      if (!next.length) break
      now = way > 0 ? Math.min(...next) : Math.max(...next)
    }
    // As far on in his night as on the ride: not twenty squares of track over two of his.
    if (n > best.length && Math.abs(now - begins) >= n * DEEDS.way.goes) best = ride.slice(from, from + n)
  }
  return best
}
/** What somebody puts where a man lies: not a hedge, a wall or a stall. */
const FOR_HIM: ReadonlySet<SceneryKind> = new Set(['flowers', 'bench', 'lamp', 'statue', 'stone', 'fountain', 'trees'])

/** What in an area shows this, or null. */
function shows(isle: Isle, area: Area, d: SeenWhy['deed']): Seen | null {
  const decor = area.site.decor ?? [], piece = (p: FbPiece, name?: string): Seen => ({ at: middleOf(p), since: p.day, ...(name === undefined ? {} : { name }) })
  switch (d.what) {
    case 'lamp': {
      // Lamps round one that came out of its shell here about that night, and of the kind that lay there. Not those the television people asked for.
      for (const pen of area.site.pens) {
        const kin = kinOf(isle.bred, pen.who)
        if (!kin?.of || pen.species !== d.young || Math.abs(kin.born - (d.day + 1)) > DEEDS.bornWithin || isle.parties?.some((p) => p.said === 'great:television' && p.who[0] === pen.who) || (isle.party?.said === 'great:television' && isle.party.who[0] === pen.who)) continue
        const lamps = decor.filter((p) => p.kind === 'lamp' && after(d, p.day) && boxOff(pen, middleOf(p)) <= SETS.byPenM)
        if (lamps.length >= DEEDS.lamps) return { at: middleOf(lamps[0]!), since: Math.max(...lamps.map((p) => p.day)), name: pen.name }
      }
      return null
    }
    case 'held': {
      for (const pen of area.site.pens) if (pen.who === d.who) {
        const p = decor.find((q) => q.kind === 'statue' && isIt(area, q, pen) && after(d, q.day) && (q.of!.moment?.what === 'night' || q.plate !== undefined))
        if (p) return piece(p, pen.name)
      }
      return null
    }
    case 'way': {
      if (area.id !== d.area || !area.site.coasters?.length) return null
      const site = lent(area, isle.day)
      for (const c of area.site.coasters) if (c.open !== undefined && after(d, c.open)) {
        const over = [...new Set((readCoasters(site).get(c.id)?.run.points ?? []).map((p) => Math.floor(p.y) * W + Math.floor(p.x)))], on = alongWay(over, d.cells)
        if (on.length >= DEEDS.way.squares && on.length >= over.length * DEEDS.way.share) { const q = on[on.length >> 1]!; return { at: { x: (xOf(q) + 0.5) * M, z: (yOf(q) + 0.5) * M }, since: c.open, name: c.name } }
      }
      return null
    }
    case 'fell': {
      if (area.id !== d.area) return null
      const p = decor.find((q) => FOR_HIM.has(q.kind) && after(d, q.day) && hypot2(middleOf(q).x - d.x, middleOf(q).z - d.z) <= DEEDS.fellM)
      return p ? piece(p) : null
    }
    case 'home': {
      const pen = area.id === d.area ? area.site.pens.find((p) => p.id === d.pen) : undefined, x = (xOf(d.at) + 0.5) * M, z = (yOf(d.at) + 0.5) * M
      const p = pen && decor.find((q) => q.kind === 'statue' && isIt(area, q, pen) && after(d, q.day) && hypot2(middleOf(q).x - x, middleOf(q).z - z) <= DEEDS.spotM)
      return p ? piece(p, pen!.name) : null
    }
    case 'hatched': {
      for (const pen of area.site.pens) if (pen.who === d.who) {
        const p = decor.find((q) => after(d, q.day) && ((q.kind === 'statue' && isIt(area, q, pen) && q.of!.moment?.what === 'hatched') || (q.plate !== undefined && q.of === undefined && boxOff(pen, middleOf(q)) <= SETS.byPenM)))
        if (p) return piece(p, pen.name)
      }
      return null
    }
  }
}

/** The pen he led hunters into in the night just past, and the name of whoever lives there; null where there was none, or it has gone since. */
export function ledLastNight(isle: Isle): { readonly deed: Extract<Deed, { readonly what: 'led' }>; readonly name: string } | null {
  const deed = isle.deeds?.find((d) => d.what === 'led' && isle.day - d.day <= DEEDS.days.led), name = deed?.what === 'led' ? isle.areas.find((a) => a.id === deed.area)?.site.pens.find((p) => p.id === deed.pen)?.name : undefined
  return deed?.what === 'led' && name !== undefined ? { deed, name } : null
}
/** R438: the coaster he rode in the night just past, and who heard it go; null where he rode none, or it has gone since. */
export function trainLastNight(isle: Isle): Extract<Deed, { readonly what: 'train' }> | null {
  const deed = isle.deeds?.find((d) => d.what === 'train' && isle.day - d.day <= DEEDS.days.train)
  return deed?.what === 'train' && isle.areas.find((a) => a.id === deed.area)?.site.coasters?.some((c) => c.id === deed.coaster) ? deed : null
}
/** The one that somebody rode away on in the night just past, and that he met; null where there was none, or it has gone since. */
export function rodeHome(isle: Isle): { readonly area: HeartId; readonly pen: number; readonly name: string } | null {
  const d = isle.deeds?.find((x) => x.what === 'rode' && isle.day - x.day <= DEEDS.days.rode)
  const p = d?.what === 'rode' ? isle.areas.find((a) => a.id === d.area)?.site.pens.find((q) => q.id === d.pen) : undefined
  return d === undefined || p === undefined ? null : { area: d.area, pen: p.id, name: p.name }
}
/** R435: whom he took her dinner to in the night just past, her pen and who looks after her (his number among the six; null: nobody in particular); null where there was none, or she is there no more. */
export function dinedLastNight(isle: Isle): { readonly area: HeartId; readonly pen: number; readonly carer: number | null } | null {
  const deed = isle.deeds?.find((d) => d.what === 'dinner' && isle.day - d.day <= DEEDS.days.dinner), pen = deed?.what === 'dinner' ? isle.areas.find((a) => a.id === deed.area)?.site.pens.find((p) => p.id === deed.pen) : undefined
  return deed === undefined || pen === undefined ? null : { area: deed.area, pen: pen.id, carer: pen.carer ?? null }
}
/** R433: the bottle he gave in the night just past, and where the young one is that had it: its place in the yard; null: it was nobody's of his, or is there no more. Null for no bottle. */
export function fedLastNight(isle: Isle): { readonly area: HeartId; readonly young: number | null } | null {
  const deed = isle.deeds?.find((d) => d.what === 'bottle' && isle.day - d.day <= DEEDS.days.bottle)
  return deed?.what === 'bottle' ? { area: deed.area, young: (deed.who === undefined ? undefined : isle.areas.find((a) => a.id === deed.area)?.brood?.young.find((y) => y.who === deed.who))?.key ?? null } : null
}
/** Who stands in an area today at something of his, because he was there; null for nobody. Some days after it was set, and none on the day itself. */
export function whoWasThere(isle: Isle, area: Area): SeenWhy | null {
  for (const d of isle.deeds ?? []) {
    // Into whose pen he led them, who came home with a saddle on, that he was at the bottles, that she had her dinner, and that his coaster went, is said in the morning, and not at anything he makes.
    if (d.what === 'led' || d.what === 'rode' || d.what === 'bottle' || d.what === 'dinner' || d.what === 'train' || isle.seenWhy?.includes(d.what)) continue
    const s = shows(isle, area, d)
    if (s && isle.day >= s.since + 1 + ((isle.seed + d.day) % DEEDS.waits)) return { deed: d, area: area.id, ...s }
  }
  return null
}
/** He has said it, and nobody says it again. */
export const saidWhy = (isle: Isle, what: DeedKind): Isle | null => (isle.seenWhy?.includes(what) || !isle.deeds?.some((d) => d.what === what) ? null : { ...isle, seenWhy: [...(isle.seenWhy ?? []), what], deeds: isle.deeds.filter((d) => d.what !== what) })
