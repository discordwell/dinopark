/**
 * When the big one comes (R274; notes/design/13-the-park-builder.md, "When it comes"). The rules know it a month ahead and say it nowhere: from the island's first year on, once animals
 * live in areas enough and kinds enough of them hunt (BIG_ONE), a count goes on month by month, the slower the safer he keeps the island. It comes at any moment of its month, by
 * daylight, over the area where the command center stands. Nothing on the island's screens reads this but the clock.
 */
import { BIG_ONE, HEARTS, MORNING, type HeartId } from '../data/areas.ts'
import { FOR_SALE } from '../data/journey.ts'
import { WILD } from '../data/control.ts'
import { leadsOut } from '../control/cases.ts'
import type { Case } from '../control/state.ts'
import { RUN_CLOCK, RUN_ESCAPE } from '../data/running.ts'
import type { NightReport } from '../frontback/morning.ts'
import { buildingsOf, keepersAt, penById, penEnds, type FbPen } from '../frontback/park.ts'
import { scatter } from '../running/guests.ts'
import { createRng } from '../rng.ts'
import { MONTH_TICKS, months } from '../running/clock.ts'
import { UNREST } from '../data/breaks.ts'
import { bigAfter, owesOne, roadTo, unrestIn, withUnrest } from './escapes.ts'
import { happenedTo } from '../frontback/moments.ts'
import { isleLight, ownDayNow } from './ownDay.ts'
import { stoneFor } from './stone.ts'
import { carersMet } from './carers.ts'
import { withCrew, type CameHome } from './crew.ts'
import { cryingOne } from './crying.ts'
import { withDeeds, type Deed } from './deeds.ts'
import { withCamps } from './campsOut.ts'
import { withLitter } from './litter.ts'
import type { LitterThing } from '../../contract/journey.ts'
import { fieldOf } from './night.ts'
import { ratingOf } from './reading.ts'
import { tell, walkOf, type IsleRun } from './run.ts'
import type { SpeciesId } from '../../contract/park.ts'
import { livingIn, namedIn, settledRange } from './roamers.ts'
import { areaOf, inOrder, isleDate, withArea, type Area, type Isle, type Range, type SmallOne } from './state.ts'

/** Animals of the player's live in it: in pens, on a range or under a net. */
const lived = (a: Area): boolean => a.site.pens.length > 0 || a.ranges.some((r) => (r.prey?.n ?? 0) + (r.pack?.n ?? 0) + (r.named?.length ?? 0) > 0) || (a.sky?.flyers.length ?? 0) > 0

/** The kinds on the island that hunt: penned, and loose on the ranges. */
export function huntersOn(isle: Pick<Isle, 'areas'>): ReadonlySet<SpeciesId> {
  const all = isle.areas.flatMap((a) => [...livingIn(a).map((p) => p.species), ...a.ranges.flatMap((r) => (r.pack && r.pack.n > 0 ? [r.pack.kind] : []))])
  return new Set(all.filter((s) => { const { nature } = WILD[s]; return nature === 'hunter' || nature === 'tyrant' }))
}

/** The island is what it was going to be: the night has a park to be on, and somebody to meet there. */
export const ripe = (isle: Isle): boolean => isle.day + 1 >= BIG_ONE.from && isle.areas.filter(lived).length >= BIG_ONE.areas && huntersOn(isle).size >= BIG_ONE.kinds

/** How much nearer a month brings it: the less, the safer he keeps the island, by the middle one of the areas animals live in. A resort on a square of its own has nothing to keep safe. */
export function nearer(isle: Pick<Isle, 'areas'>): number {
  const all = isle.areas.filter(lived).map(ratingOf).sort((a, b) => a - b), rating = all[all.length >> 1]!, { aMonth, safe } = BIG_ONE
  return rating < safe[0] ? aMonth.careless : rating < safe[1] ? aMonth.usual : aMonth.safe
}

/**
 * As a month begins: the count nobody is told of goes on, and once it is full the night comes in the month after, so that there is a month to lay it in. While it waits for the small one he is
 * owed it is put off by a month each time: else it came in the very moment in which he had fenced whoever was to go (seen 2026-12-29).
 */
export function bigSettled(isle: Isle): Isle {
  if (isle.big && bigDue(isle) && owesOne(isle, isle.day * MONTH_TICKS)) return { ...isle, big: { ...isle.big, on: isle.day + 2 } }
  if (isle.big || !ripe(isle)) return isle
  const nears = (isle.nears ?? 0) + nearer(isle)
  return nears >= BIG_ONE.count ? { ...isle, nears, big: { on: bigAfter(isle.day + 2, isle.storms), came: null } } : { ...isle, nears }
}

/** The area where the player's chair is: the command center's. */
export const chairIn = (isle: Isle): HeartId => inOrder(isle).find((a) => buildingsOf(a.site, 'control').length > 0)!.id

/** Whether it may come this month: its own is here, or has gone by with no calm moment. */
export const bigDue = ({ big, day }: Pick<Isle, 'big' | 'day'>): boolean => big !== undefined && big !== null && big.came === null && day + 1 >= big.on
/** It comes this month or the next: what it needs is worked out from now on. */
export const bigSoon = ({ big, day }: Pick<Isle, 'big' | 'day'>): boolean => bigDue({ big, day: day + 1 })

/** The seconds of play that must have gone by since a small break. */
const CALM = 60
/** The tick of its month it comes at, where nothing holds it up. */
const momentOf = ({ seed, big }: Isle): number => { const [from, to] = BIG_ONE.moment; return months(big!.on - 1 + from + createRng(seed).fork('the big one').next() * (to - from)) }
/** Whether nothing holds it up now: nothing else is out, he has no evening on, and he has met a small one on the island (escapes.ts owesOne). */
const mayCome = (r: IsleRun): boolean => bigDue(r.isle) && !ownDayNow(r.isle) && !r.escape && !r.cut && r.tick - r.isle.lastOver >= CALM * RUN_CLOCK.ticksASecond
/** Whether it comes at this tick: at a moment of its month that is its own, or as soon after that as it may. */
export const bigNow = (r: IsleRun): boolean => mayCome(r) && r.tick >= momentOf(r.isle) && !owesOne(r.isle, r.tick)
/** Whether it comes within so many seconds, as a small one is told beforehand: for what of the control screen is worked out ahead, and for nothing that is seen. */
export const bigNear = (r: IsleRun, seconds: number): boolean => mayCome(r) && r.tick >= momentOf(r.isle) - seconds * RUN_CLOCK.ticksASecond && !owesOne(r.isle, r.tick)

/** The most animals the control screen shows out at once as it goes. */
const SEEN_OUT = 6
/** How the control screen sees it begin: every pen of the area open, what hunts first. Null with no pen to open. */
export function bigCase(isle: Isle): Case | null {
  const id = chairIn(isle), area = areaOf(isle, id)!, { site } = area, field = fieldOf(area)
  const wild = (p: FbPen): number => { const { nature } = WILD[p.species]; return nature === 'tyrant' ? 0 : nature === 'hunter' ? 1 : 2 }
  const pens = site.pens.filter((p) => keepersAt(p) >= 0 && leadsOut(field, p.id)).sort((a, b) => wild(a) - wild(b) || a.id - b.id).slice(0, SEEN_OUT).map((p) => p.id)
  return pens.length ? { kind: 'two', pens, rain: false, seed: isle.seed, road: roadTo(isle, id) } : null
}

/** The hour whose light lies on the island, `frac` of a tick on: the day's, that of an evening he has called, or, as the night comes, all of an evening's in a few seconds. */
export function lightOn(r: Pick<IsleRun, 'isle' | 'tick' | 'cut' | 'escape'>, frac = 0): number {
  if (!r.cut) return isleLight(r.isle, r.tick + frac)
  const { ticks, hours: [from, to] } = BIG_ONE.goes
  return from + (to - from) * (r.escape ? Math.min(1, (r.tick + frac - r.escape.tick) / ticks) : 1)
}

/** It has come. It begins as any escape does: the siren, one animal out, people who run, and the clock has a moment left, in which the daylight goes. */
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

/** No night can be laid on the island as it stands (a fault of ours): the evening goes on, everybody is in its pen, nothing is lost, and it comes again in the month after, over an island that is another by then. */
export function bigPutOff(r: IsleRun): void {
  r.cut = false
  r.escape = null
  r.isle = { ...r.isle, big: { on: r.isle.day + 2, came: null } }
}

/**
 * The morning after: the next month on the same island, for the night is the last of its own. The pens it broke stand open until the keepers mend them, the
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
  for (const m of [{ area: chair, report }, ...others]) isle = withArea(isle, wokenTo(areaOf(isle, m.area)!, m.report, isleDate(r.isle, r.isle.day), r.isle.day))
  // Whoever was out in it is half way to its top.
  for (const m of [{ area: chair, report }, ...others]) isle = withUnrest(isle, m.area, new Map([...unrestIn(isle, m.area), ...m.report.broken.flatMap((id): [number, number][] => { const p = penById(areaOf(isle, m.area)!.site, id); return p ? [[id, UNREST.height[p.fence] * UNREST.night]] : [] })]))
  // R431: one that stood there to be bought, and fell, is not to be bought any more: another stands in its place, as when it is sold.
  const lost = new Set([report, ...others.map((o) => o.report)].flatMap((m) => (m.dead ?? []).map((d) => d.home)))
  for (const kind of ['velociraptor', 'dilophosaurus'] as const) if (lost.has(FOR_SALE[kind])) isle = { ...isle, bred: { ...isle.bred, bought: { ...isle.bred.bought, [kind]: (isle.bred.bought[kind] ?? 0) + 1 } } }
  r.isle = {
    ...isle,
    guests: Math.round(r.isle.guests * MORNING.guests), letter: { ...r.isle.letter, by: r.isle.letter.by + MORNING.days },
    talk: { share: MORNING.talk, from: (r.isle.day + 1) * MONTH_TICKS, ticks: MORNING.talkDays * MONTH_TICKS, pen: leader?.id ?? -1, name: leader?.name ?? '', night: true },
    lastOver: (r.isle.day + 1) * MONTH_TICKS,
  }
  // R390: the next dawn is day + 1's, and that whole day the mason waits for an answer.
  r.isle = stoneFor(r.isle, [report, ...others.map((o) => o.report)].flatMap((m) => m.fallen.map((f) => f.name)), r.isle.day + 1)
  r.isle = withCamps(withLitter(withDeeds(crew ? carersMet(withCrew(r.isle, crew)) : r.isle, deeds), litter, r.isle.day + 1), before)
  r.cut = false
  r.escape = null
  // The night was this month's last: nobody is on his feet any more.
  for (const { run } of r.walks.values()) { run.parties = []; run.keepers = []; run.owed = 0 }
  r.tick = (r.isle.day + 1) * MONTH_TICKS - 1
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
