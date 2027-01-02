/**
 * Small breaks on the island (R273, R450): whose unrest is at its top goes, as in the zoo (running/unrest.ts), one at a time over all the
 * areas; it is played on that area's own site, by the men of the stations that stand there. An area with none is helped by the nearest that
 * has, over the road, and that takes its time: so where a station stands matters by day.
 */
import { ISLE_ESCAPE, areaSpec, type HeartId } from '../data/areas.ts'
import { MONTH_TICKS, UNREST } from '../data/breaks.ts'
import { RUN_CLOCK } from '../data/running.ts'
import { createRng } from '../rng.ts'
import type { EscapeResult } from '../control/result.ts'
import { leadsOut } from '../control/cases.ts'
import type { Case, Fate } from '../control/state.ts'
import { startEscape } from '../control/escape.ts'
import { guardsIn } from '../control/soon.ts'
import { cellMiddle, groundOf, secondsOn, wayTo, type Ground, type Spot } from '../control/ground.ts'
import { TEAM } from '../data/control.ts'
import { buildingsOf, doorOf, penById, type FbPen } from '../frontback/park.ts'
import { breakOut, endEscape } from '../running/escapes.ts'
import { talkShare } from '../running/weight.ts'
import { STEP_TICKS, heldWith, lastStep, breakOf, caseSeed, causesOf, foretold, goingOf, holdsOf, isOwed, moment, named, namedOn, nextOf, owedOf, quieted, reckoned, saidOf, steppedOn, stirsOf, weaker, type Done, type Goes, type Herd, type Next, type Unrest } from '../running/unrest.ts'
import { canGo, goesOnTick, hasCurrent, isClosed, outOfMonth, soonerOf, stirsMost, stormsOn, withStorm, type Storm, type Storms } from '../running/storm.ts'
import { crossingsOn } from './crossings.ts'
import { withDeeds } from './deeds.ts'
import { leftEmpty } from './empty.ts'
import { gotAway } from './lost.ts'
import { huntOf } from './hunt.ts'
import { fieldOf } from './night.ts'
import { ownDayAhead, ownDayNow } from './ownDay.ts'
import { parted } from './names.ts'
import { underNet } from './reading.ts'
import type { IsleRun } from './run.ts'
import { moves, tell, walkOf } from './run.ts'
import { withArea, areaOf, isleDate, waysOn, type Area, type Isle } from './state.ts'

/** What people say of the last break, on the island as in the zoo: 1 when nobody speaks of it. */
export const talkOf = (isle: Isle, tick: number): number => talkShare(isle.talk, tick)

/** The unrest of an area's animals. */
export const unrestIn = (isle: Isle, area: HeartId): Unrest => new Map((isle.unrest ?? []).filter((u) => u.area === area).map((u) => [u.pen, u.at]))
/** Since which tick the Threat window has named each of them. */
const namedIn = (isle: Isle, area: HeartId): ReadonlyMap<number, number> => new Map((isle.unrest ?? []).flatMap((u) => (u.area === area && u.since !== undefined ? [[u.pen, u.since] as const] : [])))
/** The same with these for an area's. */
export const withUnrest = (isle: Isle, area: HeartId, unrest: Unrest, named = namedIn(isle, area)): Isle =>
  ({ ...isle, unrest: [...(isle.unrest ?? []).filter((u) => u.area !== area), ...[...unrest].flatMap(([pen, at]) => (at > 0 ? [{ area, pen, at, ...(named.has(pen) ? { since: named.get(pen)! } : {}) }] : []))] })

/** An area's animals: nothing gets out from under the cliffs' net (R275). It is asked of the ground a break is played on: a house of the heart's can shut a pen's gate off from everybody. */
function herdIn(isle: Isle, a: Area, tick: number): Herd {
  const shut = new Set(isle.shut.filter((s) => s.area === a.id && s.until > tick).map((s) => s.pen)), field = fieldOf(a)
  return { park: a.site, unrest: unrestIn(isle, a.id), named: new Map([...namedIn(isle, a.id)].map(([pen, since]) => [pen, (lastStep(tick) - since) / MONTH_TICKS])), only: false, owed: null, shut: (pen) => shut.has(pen) || underNet(a, penById(a.site, pen)!) || !leadsOut(field, pen) }
}
/**
 * All the areas'. Whoever has met none by the third month meets one, a quiet animal or a runner where there is one, so that nobody comes to
 * the great one without having sat at the screen (the coordinating session, 2026-12-27). It is chosen once (unrest.ts `owedOf`).
 */
function herdsOf(isle: Isle, tick: number): readonly { readonly area: HeartId; readonly herd: Herd }[] {
  const all = isle.areas.filter((a) => a.site.pens.length).map((a) => ({ area: a.id, herd: herdIn(isle, a, tick) }))
  if (isle.outs > 0 || tick < UNREST.islandFirst * MONTH_TICKS) return all
  const { first } = isle, owed = first ? all.flatMap(({ area, herd }) => (area === first.area && isOwed(herd, first.pen) ? [first] : []))[0]
    : all.flatMap(({ area, herd }) => { const o = owedOf(herd); return o ? [{ area, ...o }] : [] }).sort((p, q) => p.rank - q.rank)[0]
  return all.map((x) => (x.area === owed?.area ? { ...x, herd: { ...x.herd, owed: owed.pen } } : x))
}

/** Every pen of the island by its fence, the weakest first. */
export const pensByFence = (isle: Isle): readonly { readonly area: HeartId; readonly pen: number }[] => isle.areas.flatMap((a) => holdsOf({ park: a.site, unrest: unrestIn(isle, a.id) }).map((h) => ({ ...h, area: a.id }))).sort(weaker)
/** Whether a wire fence holds this one for good (running/escapes.ts); under the net nothing gets out at all. */
export function wireEnough(isle: Isle, area: HeartId, pen: number): boolean {
  const site = areaOf(isle, area)?.site
  return site !== undefined && (isle.outs > 0 || (isle.first !== undefined && !(isle.first.area === area && isle.first.pen === pen))) && stirsOf(site).find((s) => s.pen === pen)?.wireDoes === true
}

/** Months until another can go: none does so soon after the last. */
const restOf = (isle: Isle, tick: number): number => (isle.outs > 0 ? Math.max(0, UNREST.rests - (tick - isle.lastOver) / MONTH_TICKS) : 0)
/** For how many months one that goes for what it lacks would be held by what helps it (unrest.ts). */
export const heldFor = (isle: Isle, tick: number, area: HeartId, pen: number, done: Done): number => Math.max(heldWith(herdIn(isle, areaOf(isle, area)!, tick), pen, done), restOf(isle, tick))
/** The storm that is told, over its zone. */
export type StormOn = Storm & { readonly area: HeartId }
export const stormOn = (isle: Pick<Isle, 'storms'>): StormOn | undefined => { const s = isle.storms?.now; return s?.area === undefined ? undefined : { ...s, area: s.area } }
/** Whether a zone is closed for it just now. */
export const closedFor = (isle: Pick<Isle, 'storms'>, area: HeartId, tick: number): boolean => isle.storms?.now?.area === area && isClosed(isle.storms.now, tick)
/**
 * The storms, counted from the landing: the current fails in a zone with a strong fence. None is told while the great night is on its way; and one that is told before that is known has a month
 * between it and that night, which waits for it (bigOne.ts bigSettled).
 */
function stormsIn(isle: Isle, tick: number, herds: ReturnType<typeof herdsOf>): Isle {
  const { seed } = isle, kept = isle.storms ?? { n: 0, since: tick }, coming = isle.big?.came === null, herdAt = (area: HeartId | undefined): Herd | undefined => herds.find((x) => x.area === area)?.herd
  const storms = stormsOn(kept, {
    seed, tick, first: null,
    soonest: (on, told) => (coming && !told ? Infinity : outOfMonth(Math.max(on, isle.outs > 0 ? isle.lastOver + UNREST.rests * MONTH_TICKS : 0), ownDayAhead(isle)?.on ?? null)),
    pick(n) {
      const zones = herds.filter(({ herd }) => hasCurrent(herd)), at = zones.length ? zones[createRng(seed).fork(`storm:${n}:where`).int(zones.length)]! : null, pen = at && stirsMost(at.herd, false)
      return at && pen !== null ? { area: at.area, pen } : null
    },
    stands(s) { const h = herdAt(s.area); return h !== undefined && hasCurrent(h) && canGo(h, s.pen) },
  })
  return storms === isle.storms ? isle : { ...isle, storms, ...(isle.big?.came === null ? { big: { ...isle.big, on: bigAfter(isle.big.on, storms) } } : {}) }
}
/** The month, from 1, in which the great one may come at the soonest with these storms: none in the month before it. */
export const bigAfter = (on: number, storms: Storms | undefined): number => (storms?.now ? Math.max(on, Math.floor(storms.now.on / MONTH_TICKS) + 3) : on)

export interface NextOut extends Next { readonly area: HeartId }
export interface GoesOut extends Goes { readonly area: HeartId }
interface Comes { readonly tick: number; readonly next: NextOut | null; /** In how many ticks. */ readonly ticks: number; /** Whom the Threat window names (unrest.ts `comingOf`), over all the areas. */ readonly all: readonly GoesOut[]; /** Those it does not name yet, and who will go all the same if they are kept as they are. */ readonly later: readonly GoesOut[]; /** One is owed yet. */ readonly owed: boolean }
const comes = new WeakMap<Isle, Comes>()
function comesOn(isle: Isle, tick: number): Comes {
  const was = comes.get(isle)
  if (was?.tick === tick) return was
  const rest = restOf(isle, tick)
  const herds = herdsOf(isle, tick), soonest = (p: { readonly months: number; readonly near: number }, q: { readonly months: number; readonly near: number }): number => p.months - q.months || q.near - p.near
  const rested = <T extends { readonly months: number }>(g: T): T => (rest > 0 && g.months < rest ? { ...g, months: rest } : g)
  const firstOf = (all: typeof herds): NextOut | undefined => all.flatMap(({ area, herd }): NextOut[] => { const n = nextOf(herd); return n ? [{ ...n, area }] : [] }).sort(soonest)[0]
  const late = moment(isle.seed, isle.outs), since = isle.outs > 0 ? tick - isle.lastOver : null, now_ = firstOf(herds), then = now_ && reckoned(now_, late, since, tick)
  // Who it is then, and who goes with it (unrest.ts foretold); when it can be, as it stands.
  const first = now_ && { ...(firstOf(herds.map((x) => ({ ...x, herd: foretold(x.herd, then!) }))) ?? now_), months: now_.months, near: now_.near }
  const storm = stormOn(isle)
  const { next, ticks } = soonerOf(first ? rested(first) : null, storm, tick, late, since, (_, n): NextOut => ({ ...n, area: storm!.area }))
  const going = herds.flatMap(({ area, herd }) => goingOf(herd).map((g): GoesOut => ({ ...saidOf(g, next && next.area !== area ? { pens: [] } : next), area }))).sort(soonest)
  const all = withStorm(going.filter(named).map(rested), storm, tick, (g) => g.area === storm!.area && g.pen === storm!.pen, (_, g): GoesOut => ({ ...g, area: storm!.area }))
  const now: Comes = { tick, next, ticks, all, later: going.filter((g) => !all.some((a) => a.area === g.area && a.pen === g.pen)), owed: herds.some(({ herd }) => herd.owed !== null) }
  comes.set(isle, now)
  return now
}
/** Who is next on the island as it stands, where, and in how many months; null where nobody can go. */
export const nextOn = (isle: Isle, tick: number): NextOut | null => comesOn(isle, tick).next
/** Everybody the Threat window names, the soonest first. */
export const comingOn = (isle: Isle, tick: number): readonly GoesOut[] => comesOn(isle, tick).all
/** And whoever goes later than that, if they are kept as they are. */
export const laterOn = (isle: Isle, tick: number): readonly GoesOut[] => comesOn(isle, tick).later
/** The break the island would have now, by its pens, its fences and how they are fed. */
export function nextOut(isle: Isle, tick: number): { readonly area: HeartId; readonly case: Case } | null {
  const next = nextOn(isle, tick)
  return next && { area: next.area, case: { ...breakOf(areaOf(isle, next.area)!.site, next.pens, caseSeed(isle.seed, isle.outs), next.storm, causesOf(next)), ...roadFor(isle, next.area, next.pens[0]!), ...(closedFor(isle, next.area, tick) ? { empty: true as const } : {}) } }
}
/** Each step of the clock: every animal of the island grows more restless, or less. In the month of a day of his own none does. */
export function unrestOn(r: IsleRun): void {
  if (r.tick % STEP_TICKS !== 0 || ownDayNow(r.isle)) return
  const herds = herdsOf(r.isle, r.tick), owed = herds.find(({ herd }) => herd.owed !== null)
  r.isle = herds.reduce((isle, { area, herd }) => { const unrest = steppedOn(herd); return withUnrest(isle, area, unrest, namedOn({ ...herd, unrest }, namedIn(isle, area), r.tick)) }, r.isle)
  if (!r.isle.first && owed) r.isle = { ...r.isle, first: { area: owed.area, pen: owed.herd.owed! } }
  r.isle = stormsIn(r.isle, r.tick, herds)
}
/** Seconds of the clock's first speed until the next one is out, to the tick; null while it only waits for people to come to its zone. */
export function outIn(r: IsleRun): number | null {
  const { isle, tick } = r, next = nextOn(isle, tick)
  if (!next || (!next.storm && !walkOf(r, next.area)?.parties.length)) return null
  return (goesOnTick(next, stormOn(isle), moment(isle.seed, isle.outs), isle.outs > 0 ? tick - isle.lastOver : null, tick) - tick) / RUN_CLOCK.ticksASecond
}
/** Ticks until the next one goes, as the island stands; Infinity where nobody ever does. */
export function goesIn(r: Pick<IsleRun, 'isle' | 'tick' | 'escape' | 'cut'>): number {
  return r.escape || r.cut || ownDayNow(r.isle) ? Infinity : comesOn(r.isle, r.tick).ticks
}
/** The break that begins at this tick, or null; asked at every tick, answered as unrest is reckoned, and only while there are people there, or in a storm. */
export function dueOut(r: IsleRun): { readonly area: HeartId; readonly case: Case } | null {
  if (r.tick % STEP_TICKS !== 0 || goesIn(r) !== 0) return null
  const next = nextOn(r.isle, r.tick)!
  return next.storm || walkOf(r, next.area)?.parties.length ? nextOut(r.isle, r.tick) : null
}
/** Whether he is to meet a small one yet before the great one comes: none has been out on the island, and one is owed, or will be in the third month. */
export const owesOne = (isle: Isle, tick: number): boolean => isle.outs === 0 && (tick < UNREST.islandFirst * MONTH_TICKS ? isle.areas.some((a) => a.site.pens.length > 0) : comesOn(isle, tick).owed)

const mans = (isle: Isle, id: HeartId, kind: 'station' | 'control'): boolean => buildingsOf(areaOf(isle, id)!.site, kind).length > 0
/** Seconds before the men of the nearest other zone that has any are at an area's halt. */
const fromNext = (isle: Isle, area: HeartId): number => {
  const hops = Math.min(...isle.areas.filter((a) => a.id !== area && (mans(isle, a.id, 'station') || mans(isle, a.id, 'control'))).map((a) => waysOn(isle).steps(a.id, area)))
  return (Number.isFinite(hops) ? hops : 2) * ISLE_ESCAPE.roadSeconds
}
/** Seconds before men are at an area's halt, where no station of its own stands: from the nearest area that has one, or from the command center's guards. 0 where men stand in it. */
export const roadTo = (isle: Isle, area: HeartId): number => (mans(isle, area, 'station') || mans(isle, area, 'control') ? 0 : fromNext(isle, area))
/** How the truck that always comes gets into a zone that has no command center (control/escape.ts `unitsFor`): so many seconds till it is at the halt, or at the square one of his paths comes in by from the zone next door. */
export type RoadIn = Pick<Case, 'road' | 'enters'>
const roads = new WeakMap<Isle['areas'], Map<string, RoadIn>>()
/**
 * Whichever way has it at this animal sooner. It had always come by the halt: a station of the zone next door stood almost beside the pen, his path ran straight over, and "Guards in 85 s" (a player of 2026-12-31). Of 474 pens
 * on 24 islands 75 with no men of their own have some within 400 m next door.
 */
export function roadFor(isle: Isle, id: HeartId, pen: number): RoadIn {
  if (mans(isle, id, 'control')) return { road: 0 }
  let of = roads.get(isle.areas)
  if (!of) roads.set(isle.areas, (of = new Map()))
  const known = of.get(`${id}:${pen}`)
  if (known) return known
  const field = fieldOf(areaOf(isle, id)!), ground = groundOf(field), next_ = crossingsOn(isle).flatMap(({ a, b }) => (a.id === id ? [{ here: a, there: b }] : b.id === id ? [{ here: b, there: a }] : [])).filter(({ there }) => mans(isle, there.id, 'station') || mans(isle, there.id, 'control'))
  const halt: RoadIn = { road: fromNext(isle, id) }
  // One that has just been sold may still be asked for by whatever named it: the page threw in every frame (2026-12-31).
  if (!next_.length || !field.pens.some((p) => p.id === pen)) { of.set(`${id}:${pen}`, halt); return halt }
  // To where they will meet: a quiet one is found on its way to the people and one that hunts goes to them, one that runs makes for the halt.
  const e = startEscape(field, { ...breakOf(field, [pen], 0), empty: true }), b = e.beasts[0]!, out = b.wild.nature === 'grazer' ? b.at : b.wild.nature === 'runner' ? e.exit : e.crowd
  const drive = (g: Ground, from: Spot, to: Spot): number => { const way = wayTo(g, 'truck', from, to); return way.length ? secondsOn(g, 'truck', from, way, TEAM.truck) : Infinity }
  let best = halt, least = halt.road! + drive(ground, cellMiddle(doorOf(buildingsOf(field, 'visitorCenter')[0]!)), out)
  for (const { here, there } of next_) {
    const next = fieldOf(areaOf(isle, there.id)!), last = drive(ground, cellMiddle(here.cell), out)
    for (const house of [...buildingsOf(next, 'station'), ...buildingsOf(next, 'control')]) {
      const road = drive(groundOf(next), cellMiddle(doorOf(house)), cellMiddle(there.cell))
      if (road + last < least) { least = road + last; best = { road: Math.max(0.1, Math.round(road * 10) / 10), enters: here.cell } }
    }
  }
  // Near enough to be told apart only by playing both: what the day and the screen will say.
  if (best !== halt) { const seed = caseSeed(isle.seed, isle.outs), soon = (by: RoadIn): number => guardsIn(field, pen, { seed, ...by, rain: false }).seconds; if (soon(best) >= soon(halt)) best = halt }
  of.set(`${id}:${pen}`, best)
  return best
}

/** It is out: people near its pen run, and the clock has a moment left (run.ts isleRuns). */
export function isOut(r: IsleRun, area: HeartId, c: Case): boolean {
  const run = walkOf(r, area)
  if (r.escape || r.cut || !run || !breakOut(run, c)) return false
  r.escape = { area, case: c, tick: r.tick }
  r.isle = { ...r.isle, met: [...r.isle.met, c.kind], outs: r.isle.outs + 1, lastOut: { area, pen: c.pens[0]! } }
  if (c.rain && r.isle.storms?.now) r.isle = { ...r.isle, storms: { ...r.isle.storms, now: { ...r.isle.storms.now, went: true } } }
  tell(r, { kind: 'out', area, pens: c.pens })
  return true
}

/** It is over: the zoo's own account of it (running/escapes.ts endEscape) on the area's site, and the island's purse and talk. */
export function escapeOver(r: IsleRun, result: EscapeResult): boolean {
  const { escape } = r, run = escape && walkOf(r, escape.area)
  // Asked of the island as it stood: one that died has left its pen after it.
  const hunt = escape && huntOf(r.isle, escape.area, result, r.tick)
  if (!escape || !run || !endEscape(run, result, { on: escape.area, when: isleDate(r.isle, r.isle.day) })) return false
  r.escape = null
  // The site's purse is the island's: the bill is all that was in it.
  moves(r, run.park.cashM)
  // A lost one's pen stands empty until the player has somebody move in, and one that got away is out on the island (R331).
  const before = areaOf(r.isle, escape.area)!, pensOf = (fate: Fate): FbPen[] => result.animals.flatMap((a) => (a.fate === fate ? before.site.pens.filter((p) => p.id === a.pen) : []))
  const gone = pensOf('gone'), left = [...gone, ...pensOf('dead')], ids = left.map((p) => p.id)
  const brood = before.brood && { ...before.brood, courting: before.brood.courting.filter((c) => !ids.includes(c.a) && !ids.includes(c.b)) }
  const area = left.reduce((a, p) => leftEmpty(a, p, r.isle.day), { ...before, site: { ...run.park, cashM: 0 }, ...(brood ? { brood } : {}) })
  r.isle = {
    ...parted(r.isle, gotAway(withArea(r.isle, area), before, gone)), talk: run.talk, lastOver: r.tick, ended: run.ended,
    shut: [...r.isle.shut.filter((s) => s.area !== escape.area), ...[...run.shut].map(([pen, until]) => ({ area: escape.area, pen, until }))],
  }
  r.isle = r.isle.areas.reduce((isle, a) => withUnrest(isle, a.id, quieted(unrestIn(isle, a.id), a.id === escape.area ? result.animals.map((x) => x.pen) : [])), r.isle)
  run.park = area.site
  // R399: the keeper it went home behind was there.
  if (result.killed === 0) r.isle = withDeeds(r.isle, result.animals.flatMap((a) => (a.led && a.at !== undefined ? [{ what: 'home' as const, area: escape.area, day: r.isle.day, pen: a.pen, at: a.at }] : [])))
  if (hunt) r.isle = { ...r.isle, crew: { ...r.isle.crew!, hunt } }
  tell(r, { kind: 'back', area: escape.area, result })
  return true
}
