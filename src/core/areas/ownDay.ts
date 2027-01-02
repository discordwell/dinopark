/**
 * A day of his own on the island (R388; notes/design/round-15/his-day.md). Whoever has grown rich there may hold one: he names it, says for whom it is, in
 * which of his areas, who goes round and on what, past which of his things, what goes up into the sky or out on the water, and which ride runs last. Its evening is
 * the zoo's last one (running/lastDay.ts), on his island. It is asked for by nobody, stands on no list, and each costs more than the last.
 *
 * Until its month is half over it can be changed or called off, and all of it is his again; so is what was paid for whoever is gone as that begins. No
 * animal tries its fence in that month, and what ends the island's days does not begin in it.
 */
import type { SpeciesId } from '../../contract/park.ts'
import { OWN_DAY, type HeartId } from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { happenedTo } from '../frontback/moments.ts'
import { penById } from '../frontback/park.ts'
import { rideById } from '../frontback/rides.ts'
import { lightAt } from '../running/clock.ts'
import { ridesOpen, stillTime } from '../running/evening.ts'
import { walkWay } from '../running/walkWay.ts'
import { readIsle } from './reading.ts'
import { changed, livingBy, type Living } from './roamers.ts'
import { areaOf, isleDate, type Isle } from './state.ts'

/** One of his animals, by the area and the pen it lives in; one loose on a range by its number there (R425). */
export interface Lives { readonly area: HeartId; readonly pen: number }
export interface OwnDayAsked {
  readonly name: string
  /** A line of his own on the posters, or ''. */
  readonly words: string
  /** Where it is held, and whom it is for. */
  readonly area: HeartId
  readonly who: Lives
  /** Who goes round, the first first. */
  readonly walk: readonly (Lives & { readonly float: boolean })[]
  /** What of that area the way is to go past, beside what it goes past by itself: pens and rides by their number, a piece of his garden by its own below nought. */
  readonly past: readonly number[]
  /** Pens and rides with rockets over them; squares of water on which lanterns are let out. */
  readonly sky: readonly number[]
  readonly water: readonly number[]
  readonly ride: number | null
  /** In how many days from this one. */
  readonly ahead: number
}
export interface Goer extends Lives { readonly name: string; readonly species: SpeciesId; readonly float: boolean }
export interface OwnDay extends Omit<OwnDayAsked, 'ahead' | 'walk' | 'who'> {
  readonly on: number
  readonly hung: number
  readonly who: Omit<Goer, 'float'> & { readonly coat?: string }
  readonly walk: readonly Goer[]
  readonly rideName: string | null
  readonly paidM: number
  /** Everybody who was on the island at its nightfall, those who came by boat among them. */
  readonly came?: number
  /** The same once it is over; null until then. */
  readonly guests: number | null
}

const large = (s: SpeciesId): boolean => FB_SPECIES[s].side > 3
export const livesAt = (isle: Pick<Isle, 'areas'>, at: Lives): Living | undefined => { const a = areaOf(isle, at.area); return a && livingBy(a, at.pen) }

/** The one that is named and not over, today's among them. */
export const ownDayAhead = (isle: Pick<Isle, 'ownDays'>): OwnDay | null => { const d = isle.ownDays?.at(-1); return d?.guests === null ? d : null }
export const ownDayNow = (isle: Pick<Isle, 'ownDays' | 'day'>): OwnDay | null => { const d = ownDayAhead(isle); return d?.on === isle.day ? d : null }
/** How many he has held: each costs so much more than the one before. */
const heldBefore = (isle: Pick<Isle, 'ownDays'>): number => (isle.ownDays?.length ?? 0) - (ownDayAhead(isle) ? 1 : 0)
export const dearer = (isle: Pick<Isle, 'ownDays'>): number => { let by = 1; for (let k = heldBefore(isle); k > 0; k--) by *= OWN_DAY.dearer; return by }
/** $M for one of them to go round, as things stand. */
export const goesM = (isle: Pick<Isle, 'ownDays'>, s: SpeciesId, float: boolean): number => OWN_DAY.walkM[float ? 'float' : 'foot'][large(s) ? 'large' : 'usual'] * dearer(isle)
/** $M for all of it. */
export const ownDayM = (isle: Isle, d: Pick<OwnDayAsked, 'walk' | 'sky' | 'water' | 'ride'>): number =>
  d.walk.reduce((m, w) => { const p = livesAt(isle, w); return p ? m + goesM(isle, p.species, w.float) : m }, 0)
  + (OWN_DAY.postersM + d.sky.length * OWN_DAY.skyM + d.water.length * OWN_DAY.waterM + (d.ride === null ? 0 : OWN_DAY.rideM)) * dearer(isle)

/** There may be such days: he owns so many areas. Before that nothing says so. */
export const mayHaveDays = (isle: Pick<Isle, 'areas' | 'ownDays'>): boolean => isle.areas.length >= OWN_DAY.areas || (isle.ownDays?.length ?? 0) > 0
/** It can still be changed: it is not here yet, or it is not noon. */
export const ownDayOpen = (isle: Pick<Isle, 'ownDays' | 'day'>, tick: number): boolean => { const d = ownDayAhead(isle); return d !== null && (d.on > isle.day || stillTime(tick)) }
/** The hour whose light lies on the island at a tick (fractions allowed): day all year, but in the last third of a month with a day of his own. */
export const isleLight = (isle: Pick<Isle, 'ownDays' | 'day'>, tick: number): number => lightAt(tick, ownDayNow(isle) !== null)

export type OwnDayRefused = 'few' | 'held' | 'when' | 'name' | 'nobody' | 'way' | 'who' | 'ride' | 'many' | 'cash'
/** Why it cannot be so; null where it can. What an earlier plan had cost is his again first. */
export function ownDayRefused(isle: Isle, tick: number, a: OwnDayAsked): OwnDayRefused | null {
  if (!mayHaveDays(isle)) return 'few'
  const ahead = ownDayAhead(isle)
  if (ahead && !ownDayOpen(isle, tick)) return 'held'
  if (!Number.isInteger(a.ahead) || a.ahead < (ahead ? Math.min(OWN_DAY.ahead[0], Math.max(0, ahead.on - isle.day)) : OWN_DAY.ahead[0]) || a.ahead > OWN_DAY.ahead[1] || (a.ahead === 0 && !stillTime(tick))) return 'when'
  if (!a.name.trim()) return 'name'
  if (!a.walk.length) return 'nobody'
  const area = areaOf(isle, a.area)
  if (!area || !walkWay(area.site, a.past)) return 'way'
  if (a.walk.length > OWN_DAY.walkers || a.sky.length + a.water.length > OWN_DAY.places || new Set(a.walk.map((w) => `${w.area}:${w.pen}`)).size < a.walk.length || new Set(a.sky).size < a.sky.length || new Set(a.water).size < a.water.length) return 'many'
  const { site } = area, stands = (id: number): boolean => penById(site, id) !== undefined || rideById(site, id) !== undefined
  if (!livesAt(isle, a.who) || a.walk.some((w) => !livesAt(isle, w)) || a.sky.some((id) => !stands(id)) || a.water.some((c) => site.terrain[c] !== 'water')) return 'who'
  if (a.ride !== null && !ridesOpen(site).some((r) => r.id === a.ride)) return 'ride'
  return isle.cashM + (ahead?.paidM ?? 0) < ownDayM(isle, a) - 1e-9 ? 'cash' : null
}

const text = (s: string, most: number): string => s.replace(/\s+/g, ' ').trim().slice(0, most)
const goer = (isle: Isle, at: Lives, float: boolean): Goer => { const p = livesAt(isle, at)!; return { area: at.area, pen: at.pen, name: p.name, species: p.species, float } }
const others = (isle: Isle): readonly OwnDay[] => (isle.ownDays ?? []).filter((d) => d.guests !== null)

/** Named, or named anew: the island with its posters up. Its price is taken by the act (acts.ts). */
export function ownDayNamed(isle: Isle, a: OwnDayAsked): Isle {
  const was = ownDayAhead(isle), { float: _, ...who } = goer(isle, a.who, false), coat = livesAt(isle, a.who)!.coat
  const day: OwnDay = {
    name: text(a.name, OWN_DAY.nameMax), words: text(a.words, OWN_DAY.wordsMax), area: a.area, who: { ...who, ...(coat ? { coat } : {}) }, walk: a.walk.map((w) => goer(isle, w, w.float)),
    past: [...a.past], sky: [...a.sky], water: [...a.water], ride: a.ride, rideName: a.ride === null ? null : rideById(areaOf(isle, a.area)!.site, a.ride)!.name,
    on: isle.day + a.ahead, hung: was ? Math.min(was.hung, isle.day) : isle.day, paidM: ownDayM(isle, a), guests: null,
  }
  return { ...isle, ownDays: [...others(isle), day] }
}
/** Called off. */
export function ownDayOff(isle: Isle): Isle {
  const { ownDays: _, ...rest } = isle, over = others(isle)
  return over.length ? { ...rest, ownDays: over } : rest
}

/** The share more who want to come for it: from the day after its posters hang a few, and on the day itself what is on it draws. */
export function ownDayPull(isle: Pick<Isle, 'ownDays' | 'day'>): number {
  const d = ownDayAhead(isle)
  return !d || isle.day <= d.hung ? 0 : isle.day < d.on ? OWN_DAY.told : drawsOn(d)
}
/** Those of the guests here now who sleep on the island: whoever has come by boat for his day goes home at night, and no letter counts them (it had paid for itself by the letters it met; tools/play/ownDays.ts). */
export const staying = (isle: Isle): number => (ownDayNow(isle) ? Math.min(isle.guests, Math.round(readIsle(isle).guests)) : isle.guests)
/** The end of its month: how many are here for it. */
export function ownDayDusk(isle: Isle): Isle { const d = ownDayNow(isle); return d ? withDay(isle, { ...d, came: isle.guests }) : isle }
/** On the day: what is on it, by how much there is and not by what it cost him this time. */
export function drawsOn(d: Pick<OwnDay, 'walk' | 'sky' | 'water' | 'ride'>): number {
  const m = d.walk.reduce((n, w) => n + OWN_DAY.walkM[w.float ? 'float' : 'foot'][large(w.species) ? 'large' : 'usual'], 0) + d.sky.length * OWN_DAY.skyM + d.water.length * OWN_DAY.waterM + (d.ride === null ? 0 : OWN_DAY.rideM)
  return Math.min(OWN_DAY.most, OWN_DAY.told + m * OWN_DAY.perM)
}

/**
 * A month begins. The last one's is over: who was there is counted, and it has happened to all who went round. This one's is held with whoever is here, and what was paid for
 * the others comes back; with nobody left to go round, or no way to go, there is none, and all of it does. `told`: what is said of it now.
 */
export function ownDayDawn(isle: Isle): { readonly isle: Isle; readonly told: OwnDay | null; readonly backM: number } {
  const d = ownDayAhead(isle)
  if (!d || d.on > isle.day) return { isle, told: null, backM: 0 }
  if (d.on < isle.day) {
    const over = { ...d, guests: d.came ?? isle.guests }, when = isleDate(isle, d.on)
    const areas = isle.areas.map((a) => {
      const mine = d.walk.filter((w) => w.area === a.id && livingBy(a, w.pen)?.species === w.species), had = { what: 'day', when, ride: d.name, on: a.id } as const
      if (!mine.length) return a
      const next = { ...a, site: { ...a.site, pens: mine.reduce((all, w) => happenedTo(all, w.pen, had), a.site.pens) } }
      return mine.reduce((all, w) => changed(all, w.pen, (l) => happenedTo([l], l.id, had)[0]!), next)
    })
    return { isle: { ...isle, areas, guests: Math.min(isle.guests, Math.round(readIsle(isle).guests)), ownDays: [...others(isle), over] }, told: over, backM: 0 }
  }
  const site = areaOf(isle, d.area)?.site, walk = d.walk.filter((w) => livesAt(isle, w)?.species === w.species).map((w) => ({ ...w, name: livesAt(isle, w)!.name })), way = site && walk.length ? walkWay(site, d.past) : null
  if (!way) return { isle: ownDayOff(isle), told: { ...d, walk: [] }, backM: d.paidM }
  const ride = ridesOpen(site!).find((r) => r.id === d.ride) ?? null, now = { walk, sky: d.sky.filter((id) => penById(site!, id) || rideById(site!, id)), water: d.water, ride: ride?.id ?? null }
  const paidM = Math.min(d.paidM, ownDayM({ ...isle, ownDays: others(isle) }, now)), today = { ...d, ...now, rideName: ride?.name ?? null, paidM }
  return { isle: withDay(isle, today), told: today, backM: d.paidM - paidM }
}
const withDay = (isle: Isle, d: OwnDay): Isle => ({ ...isle, ownDays: [...others(isle), d] })
