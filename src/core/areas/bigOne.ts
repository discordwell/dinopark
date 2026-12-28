/**
 * When the big one comes (R274). The rules know it days ahead and say it nowhere: once the player has built areas enough,
 * has answered letters or had guests enough and keeps animals that hunt (BIG_ONE), its day is settled, and it is the later the safer the island is (07 rule 17's form). It comes at
 * dusk, over the area where the command center stands. Nothing on the island's screens reads this but the clock.
 */
import { BIG_ONE, HEARTS, MORNING, type HeartId } from '../data/areas.ts'
import { FOR_SALE } from '../data/journey.ts'
import { WILD } from '../data/control.ts'
import { leadsOut } from '../control/cases.ts'
import type { Case } from '../control/state.ts'
import { RUN_CLOCK, RUN_ESCAPE } from '../data/running.ts'
import type { NightReport } from '../frontback/morning.ts'
import { buildingsOf, penById, penEnds, type FbPen } from '../frontback/park.ts'
import { scatter } from '../running/guests.ts'
import { createRng } from '../rng.ts'
import { DAY_TICKS, ofDay, tickAt } from '../running/clock.ts'
import { UNREST } from '../data/breaks.ts'
import { owesOne, roadTo, unrestIn, withUnrest } from './escapes.ts'
import { happenedTo, isleDay } from '../frontback/moments.ts'
import { ownDayNow } from './ownDay.ts'
import { stoneFor } from './stone.ts'
import { carersMet } from './carers.ts'
import { withCrew, type CameHome } from './crew.ts'
import { cryingOne } from './crying.ts'
import { withDeeds, type Deed } from './deeds.ts'
import { withCamps } from './campsOut.ts'
import { withLitter } from './litter.ts'
import type { LitterThing } from '../../contract/journey.ts'
import { givenMasts } from './net.ts'
import { fieldOf } from './night.ts'
import { ratingOf } from './reading.ts'
import { tell, walkOf, type IsleRun } from './run.ts'
import { namedIn, settledRange } from './roamers.ts'
import { areaOf, mostEver, withArea, inOrder, type Area, type Isle, type Range, type SmallOne } from './state.ts'

/** Things of the player's own in an area. */
export const builtIn = (a: Area): number =>
  a.site.pens.length + a.resorts.filter((r) => !r.given).length + a.ranges.filter((r) => r.prey || r.pack).length + (a.ride ? 1 : 0) + (a.sky ? a.sky.masts.length - givenMasts(a).length + a.sky.lookouts.length : 0) + a.site.buildings.filter((b) => b.kind === 'yard' || b.kind === 'station').length

/** The animals on the island that hunt: penned, and loose on the ranges. */
export const hunters = (isle: Isle): number => isle.areas.reduce((n, a) =>
  n + a.site.pens.filter((p) => { const { nature } = WILD[p.species]; return nature === 'hunter' || nature === 'tyrant' }).length + a.ranges.reduce((m, r) => m + (r.pack?.n ?? 0), 0), 0)

/** The island is what it was going to be: the night has a park to be on, and somebody to meet there. */
export function ripe(isle: Isle): boolean {
  const built = isle.areas.filter((a) => builtIn(a) >= BIG_ONE.built)
  if (isle.day + 1 >= BIG_ONE.late && hunters(isle) >= BIG_ONE.hunters && built.some((a) => a.id === chairIn(isle))) return true
  const grown = isle.letter.decided.length >= BIG_ONE.letters || (isle.day >= BIG_ONE.from && mostEver(isle) >= BIG_ONE.guests)
  return built.length >= BIG_ONE.areas && grown && (hunters(isle) >= BIG_ONE.hunters || isle.day + 1 >= BIG_ONE.late)
}

/** Days from the dawn it is ripe, more for the island's middling safety. */
export function waits(isle: Isle): number {
  const s = isle.areas.map(ratingOf).sort((a, b) => a - b)
  return BIG_ONE.wait + Math.min(BIG_ONE.most, Math.round(s[s.length >> 1]! / BIG_ONE.safety))
}

/** Each dawn: its day is settled on the first the island is ripe. */
export const bigSettled = (isle: Isle): Isle => (isle.big || !ripe(isle) ? isle : { ...isle, big: { on: isle.day + 1 + waits(isle), came: null } })

/** The area where the player's chair is: the command center's. */
export const chairIn = (isle: Isle): HeartId => inOrder(isle).find((a) => buildingsOf(a.site, 'control').length > 0)!.id

/** Whether it may come before the next dawn: its day is here, or has gone by with no calm evening. */
export const bigDue = ({ big, day }: Pick<Isle, 'big' | 'day'>): boolean => big !== undefined && big !== null && big.came === null && day + 1 >= big.on

/** The seconds of play that must have gone by since a small break. */
const CALM = 60
/** Whether it comes at this tick: on its day or the first calm evening after it, at an hour of its own. Never before he has met a small one on the island (escapes.ts owesOne). */
export function bigNow(r: IsleRun): boolean {
  const { seed } = r.isle
  if (!bigDue(r.isle) || ownDayNow(r.isle) || r.escape || r.cut || r.tick - r.isle.lastOver < CALM * RUN_CLOCK.ticksASecond || owesOne(r.isle, r.tick)) return false
  const [from, to] = BIG_ONE.hour
  return ofDay(r.tick) === tickAt(from + createRng(seed).fork('the big one').next() * (to - from))
}

/** The most animals the control screen shows out at once as it goes. */
const SEEN_OUT = 6
/** How the control screen sees it begin: every pen of the area open, what hunts first. Null with no pen to open. */
export function bigCase(isle: Isle): Case | null {
  const id = chairIn(isle), area = areaOf(isle, id)!, { site } = area, field = fieldOf(area)
  const wild = (p: FbPen): number => { const { nature } = WILD[p.species]; return nature === 'tyrant' ? 0 : nature === 'hunter' ? 1 : 2 }
  const pens = site.pens.filter((p) => penEnds(p).back >= 0 && leadsOut(field, p.id)).sort((a, b) => wild(a) - wild(b) || a.id - b.id).slice(0, SEEN_OUT).map((p) => p.id)
  return pens.length ? { kind: 'two', pens, rain: false, seed: isle.seed, road: roadTo(isle, id) } : null
}

/** It has come. It begins as any escape does: the siren, one animal out, people who run, and the clock has a moment left. */
export function bigComes(r: IsleRun): boolean {
  if (r.cut || r.escape || !r.isle.big) return false
  r.isle = { ...r.isle, big: { ...r.isle.big, came: r.isle.day + 1 } }
  r.cut = true
  const area = chairIn(r.isle), c = bigCase(r.isle), run = walkOf(r, area)
  if (c && run) {
    r.escape = { area, case: c, tick: r.tick }
    for (const id of c.pens) scatter(run, penEnds(penById(run.park, id)!).front, RUN_ESCAPE.scareCells)
    tell(r, { kind: 'out', area, pens: c.pens.slice(0, 1) })
  }
  tell(r, { kind: 'big' })
  return true
}

/** No night can be laid on the island as it stands (a fault of ours): the evening goes on, everybody is in its pen, nothing is lost, and it comes again some days on, over an island that is another by then. */
export function bigPutOff(r: IsleRun): void {
  r.cut = false
  r.escape = null
  r.isle = { ...r.isle, big: { on: r.isle.day + 1 + BIG_ONE.wait, came: null } }
}

/**
 * The morning after: the next dawn on the same island. The pens the night broke stand open until the keepers mend them, the
 * dead are named where they fell, most guests have gone home, and the letter waits.
 */
export function morningAfterBig(r: IsleRun, report: NightReport, others: readonly { readonly area: HeartId; readonly report: NightReport }[] = [], deeds: readonly Deed[] = [], crew?: CameHome, litter: readonly LitterThing[] = []): boolean {
  if (!r.cut) return false
  // The island the night was cut from.
  const before = r.isle
  // They talk of the one the siren named, not of the first pen that broke (day-3, D166: "Juniper and the hurt", when it was Basil who got out).
  const chair = chairIn(r.isle), out = (r.escape?.case ?? bigCase(r.isle))?.pens[0], leader = ((site) => [out, report.broken[0]].map((id) => site.pens.find((p) => p.id === id)).find((p) => p) ?? site.pens[0])(areaOf(r.isle, chair)!.site)
  const out_ = [report, ...others.map((o) => o.report)].flatMap((m) => m.fallen.flatMap((f) => (f.road ? [{ name: f.name, x: f.road.x, z: f.road.z }] : [])))
  let isle: Isle = out_.length ? { ...r.isle, fell: [...(r.isle.fell ?? []), ...out_] } : r.isle
  // R339: every area the night went through has a morning of its own.
  for (const m of [{ area: chair, report }, ...others]) isle = withArea(isle, wokenTo(areaOf(isle, m.area)!, m.report, isleDay(r.isle.day + 1), r.isle.day))
  // Whoever was out in it is half way to its top.
  for (const m of [{ area: chair, report }, ...others]) isle = withUnrest(isle, m.area, new Map([...unrestIn(isle, m.area), ...m.report.broken.flatMap((id): [number, number][] => { const p = penById(areaOf(isle, m.area)!.site, id); return p ? [[id, UNREST.height[p.fence] * UNREST.night]] : [] })]))
  // R431: one that stood there to be bought, and fell, is not to be bought any more: another stands in its place, as when it is sold.
  const lost = new Set([report, ...others.map((o) => o.report)].flatMap((m) => (m.dead ?? []).map((d) => d.home)))
  for (const kind of ['velociraptor', 'dilophosaurus'] as const) if (lost.has(FOR_SALE[kind])) isle = { ...isle, bred: { ...isle.bred, bought: { ...isle.bred.bought, [kind]: (isle.bred.bought[kind] ?? 0) + 1 } } }
  r.isle = {
    ...isle,
    guests: Math.round(r.isle.guests * MORNING.guests), letter: { ...r.isle.letter, by: r.isle.letter.by + MORNING.days },
    talk: { share: MORNING.talk, from: (r.isle.day + 1) * DAY_TICKS, ticks: MORNING.talkDays * DAY_TICKS, pen: leader?.id ?? -1, name: leader?.name ?? '', night: true },
    lastOver: (r.isle.day + 1) * DAY_TICKS,
  }
  // R390: the next dawn is day + 1's, and that whole day the mason waits for an answer.
  r.isle = stoneFor(r.isle, [report, ...others.map((o) => o.report)].flatMap((m) => m.fallen.map((f) => f.name)), r.isle.day + 1)
  r.isle = withCamps(withLitter(withDeeds(crew ? carersMet(withCrew(r.isle, crew)) : r.isle, deeds), litter, r.isle.day + 1), before)
  r.cut = false
  r.escape = null
  // The night the player had was this day's.
  r.tick = (r.isle.day + 1) * DAY_TICKS - 1
  return true
}

/** An area the morning after: its broken pens open, its dead named where they fell, its ranges with those the night left them. */
function wokenTo(area: Area, report: NightReport, day: string, today: number): Area {
  const { site } = area
  const homes = new Set(site.pens.map((p) => p.id))
  const broken = [...new Set([...site.broken, ...report.broken.filter((id) => homes.has(id))])].sort((a, b) => a - b)
  const room = (buildingsOf(site, 'control')[0] ?? site.buildings[0]!).id
  const fallen = [...site.fallen, ...report.fallen.filter((f) => !f.road).map((f) => ({ name: f.name, building: site.buildings.some((b) => b.id === f.building) ? f.building : room, ...(f.cut ? { cut: true as const } : {}) }))]
  // A range's dead are gone from its pack or its herd; a pen's animal is one, stunned and brought home (R141).
  const dead = (id: number): number => (report.dead ?? []).filter((d) => d.home === id).reduce((n, d) => n + d.count, 0)
  const ranges = area.ranges.map((g): Range => {
    const what = g.pack ? 'pack' : 'prey', lives = g[what], left = lives && Math.max(namedIn(g)[what], lives.n - dead(g.id) - (g.named ?? []).reduce((n, w) => n + Math.max(0, dead(w.id) - 1), 0))
    // Whoever has a name and led a pack of it is stunned and brought home like a pen's animal, and those who fell beside it are the range's (R425).
    return !lives || left === lives.n ? g : settledRange({ ...g, [what]: left ? { ...lives, n: left } : null })
  })
  // R389, 332: seen by day, and never said: whoever knows him since the night stands and looks at him; whoever he did something for is there yet.
  const knows = new Set(report.knows ?? []), did = report.did ?? [], small = did.filter((d): d is SmallOne => d !== 'lamp' && d !== 'bottle' && d !== 'grate' && d !== 'sack')
  // R390: and of one that stood before him and lives the mason can cut that night.
  const met = (report.seen ?? []).reduce((all, id) => happenedTo(all, id, { what: 'night', when: day, on: area.id }), site.pens)
  const knew = knows.size === 0 ? met : met.map((p) => (knows.has(p.id) ? { ...p, knows: true as const } : p))
  // Its card says so for some days (far-8, D270: "no card I opened knew that its animal had been out").
  const out = new Set(report.broken), dead_ = new Set((report.dead ?? []).map((d) => d.home)), had = (all: readonly number[] | undefined, id: number): boolean => all?.includes(id) === true
  const pens = knew.map((p) => { const thatNight = { day: today + 1, ...(out.has(p.id) ? { out: true as const } : {}), ...(had(report.seen, p.id) ? { met: true as const } : {}), ...(had(report.held, p.id) ? { held: true as const } : {}), ...(had(report.struck, p.id) ? { struck: true as const } : {}) }; return Object.keys(thatNight).length > 1 && !dead_.has(p.id) ? { ...p, thatNight } : p })
  // The one under the lamp is the one that lay by it in the night (R433), else the youngest there is, or the next that hatches; and whoever had a bottle from him knows him.
  const cried = cryingOne(area.brood)?.key, brood = area.brood !== undefined && cried !== undefined && did.includes('bottle') ? { ...area.brood, young: area.brood.young.map((y) => (y.key === cried ? { ...y, knows: true as const } : y)) } : area.brood
  const lamp = did.includes('lamp') && brood !== undefined ? { ...brood, lamp: cried ?? (brood.young.length > 0 ? Math.max(...brood.young.map((y) => y.key)) : brood.next) } : brood
  const loose = ranges.map((r): Range => (r.named?.length ? { ...r, named: (report.seen ?? []).reduce((all, id) => happenedTo(all, id, { what: 'night', when: day, on: area.id }), [...r.named]) } : r))
  return { ...area, ranges: loose, ...(lamp === undefined ? {} : { brood: lamp }), ...(small.length === 0 && area.small === undefined ? {} : { small: [...new Set([...(area.small ?? []), ...small])] }), site: { ...site, pens, broken, fallen } }
}
