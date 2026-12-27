/**
 * The town's last evening in time (R382): his animals go once round, the last of them stops and turns to the town, rockets go up over what
 * he pointed at, one ride goes a last time, and at the end all the rockets go up at once over the last of them. It has the last third of its month
 * (R441). All of it hangs on the clock's tick, so that a game opened again in the middle goes on there; the calendar all but stands for it
 * (`eveningPace`), one minute to two and a half of looking in all at the first speed.
 */
import { animalRoom, planScale } from '../../assets/looks/brochure/day-pen.ts'
import { FLOAT, TENT } from '../../assets/looks/brochure/lastday/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { drawnScale } from '../../core/data/genes.ts'
import { EVENING_TIMES, RUN_CLOCK } from '../../core/data/running.ts'
import { SPECIES } from '../../core/data/species.ts'
import { COASTER_RUN } from '../../core/data/coaster.ts'
import { roundOf, runFor, type TrackRun } from '../../core/frontback/coaster.ts'
import { coasterById } from '../../core/frontback/coasterRead.ts'
import { penById, type FbPark } from '../../core/frontback/park.ts'
import { MONTH_TICKS, lightAt, months, monthsAt, ofMonth } from '../../core/running/clock.ts'
import { lastDayNow } from '../../core/running/lastDay.ts'
import { lightNow } from '../../core/running/light.ts'
import type { LastDay, Run, Walks } from '../../core/running/state.ts'
import { hiddenAt, walkWay } from '../../core/running/walkWay.ts'
import { standsOpen } from './eveningCrowd.ts'
import type { Where } from './eveningMusic.ts'
import { lampsAlong, townAlong, walkLine, type Stood, type WalkLine } from './walkLine.ts'

const at = (part: 'comes' | 'goes'): readonly [number, number] => [months(EVENING_TIMES[part][0]), months(EVENING_TIMES[part][1])]
/** Ticks of its month (EVENING_TIMES): the first is fetched from its pen, all are gone from theirs, they set out, the last of them stands, the clock goes on as ever; and between which the town comes, and goes home. */
export const EVENING = {
  fetched: months(EVENING_TIMES.fetched), away: months(EVENING_TIMES.away), sets: months(EVENING_TIMES.sets), stands: months(EVENING_TIMES.stands), over: months(EVENING_TIMES.over),
  comes: at('comes'), goes: at('goes'),
} as const

/** Metres a second they go at the first speed; and the walk is no shorter or longer than so many seconds, whatever the way. */
const GOES_BY = 8, SECONDS = [45, 105] as const
/** Metres between two of them, and more before the last. */
const GAP = 13, LAST_GAP = 26
/** The tents' mouths, metres from the ends of the way; and how far before the second the last of them stops at the latest. */
export const MOUTH = 9, STOPS = 27
/** The town at the most, and metres from one lamp to the next. */
const TOWN = 2200, LAMPS = 16

export interface InLine extends Walks {
  /** How large it is drawn there, close in. */
  readonly size: number
  readonly long: number
  readonly wide: number
  readonly deck: { readonly long: number; readonly wide: number } | null
  /** Metres from its middle to its foremost, and to its hindmost. */
  readonly fore: number
  readonly aft: number
  /** Metres its middle is behind where the first of them has its nose. */
  readonly behind: number
}
export function lineUp(park: FbPark, day: Pick<LastDay, 'walk'>): readonly InLine[] {
  let behind = 0
  return day.walk.flatMap((w, i, all): InLine[] => {
    const p = penById(park, w.pen)
    if (!p) return []
    const born = p.genes ? drawnScale(p.genes) : 1, size = planScale(p.species, 0) * born, long = animalRoom(p.species)[0] * 2 * born, wide = assetSpec(SPECIES[p.species].asset).size[0] * size
    const deck = w.float ? { long: long * 0.92 + 5, wide: Math.min(12, Math.max(8.6, wide + 3)) } : null
    const fore = deck ? deck.long / 2 + FLOAT.towM : long / 2 + 9, aft = (deck?.long ?? long) / 2
    if (i > 0) behind += GAP + (i === all.length - 1 && all.length > 2 ? LAST_GAP : 0)
    behind += fore
    const at = behind
    behind += aft
    return [{ ...w, size, long, wide, deck, fore, aft, behind: at }]
  })
}

/** Its way, its people and its lamps, once a park and a day. */
export interface Laid {
  readonly park: FbPark
  readonly on: number
  readonly wish: string
  readonly line: WalkLine
  /** Metres along it where the last of them stops. */
  readonly stand: number
  /** Metres along it where the view waits for them as they go by. */
  readonly stage: number
  /** The pens it goes past. */
  readonly past: readonly number[]
  readonly town: readonly Stood[]
  readonly lamps: ReturnType<typeof lampsAlong>
}
/** The way the last of them looks once it has turned to the town: down the picture and across it, so that it is seen along its side. */
export const LOOKS_TO = Math.PI / 4 + 0.95
/** Whether something stands where the last of them has its neck and head then: nothing does, not nearer than `free` metres. (Filmed 2026-12-26: a lamp and a barrow stood in Tansy's face.) */
export function byItsHead(line: WalkLine, stand: number, p: { readonly x: number; readonly z: number }, free: number): boolean {
  const c = line.at(stand), ux = Math.sin(LOOKS_TO), uz = Math.cos(LOOKS_TO), on = Math.min(21, Math.max(0, (p.x - c.x) * ux + (p.z - c.z) * uz))
  return Math.hypot(p.x - c.x - ux * on, p.z - c.z - uz * on) < free
}
let laid: Laid | null = null
export function layOf(park: FbPark, day: Pick<LastDay, 'on' | 'past'>): Laid | null {
  if (laid && laid.on === day.on && laid.park.kind === park.kind && laid.park.pens === park.pens && laid.park.decor === park.decor && laid.wish === (day.past ?? []).join()) return laid
  const way = walkWay(park, day.past)
  if (!way) return null
  const line = walkLine(park, way), stand = standOf(park, line), town = townAlong(park, line, stand, TOWN).filter((p) => !byItsHead(line, stand, p, 3.4))
  return (laid = { park, on: day.on, wish: (day.past ?? []).join(), line, stand, stage: stageOf(park, line, stand, town), past: way.past, town, lamps: lampsAlong(park, line, LAMPS).filter((l) => !byItsHead(line, stand, l, 5)) })
}
/**
 * Whether a place of the ground is seen from where the plan is looked at (from the south-east, thirty degrees down): no house and no ride's station
 * hides it, nor the tent at the way's end.
 */
export function isSeen(park: FbPark, line: WalkLine, p: { readonly x: number; readonly z: number }): boolean {
  if (hiddenAt(park, p.x, p.z) > 0) return false
  const end = line.at(line.long - MOUTH)
  for (const across of [-9, 0, 9]) for (let d = 9; d < 30; d += 6) {
    const x = p.x + (d + across) * Math.SQRT1_2, z = p.z + (d - across) * Math.SQRT1_2
    const on = (x - end.x) * end.ux + (z - end.z) * end.uz, off = Math.abs(-(x - end.x) * end.uz + (z - end.z) * end.ux)
    if (on > -2 && on < TENT.long + 2 && off < TENT.half + 2) return false
  }
  return true
}
/** The last of them stops where it is seen and most people have room about it, on the side the plan is seen from above all, in the last part of the way. */
function standOf(park: FbPark, line: WalkLine): number {
  let best = line.long - MOUTH - STOPS, most = -Infinity
  for (let s = best, back = 0; s > line.long * 0.3; s -= 4, back++) {
    const p = line.at(s)
    let room = -back * 1.2 - (isSeen(park, line, p) ? 0 : 90)
    for (let r = 15; r <= 39; r += 6) for (let a = 0; a < 16; a++) { const x = Math.cos((a * Math.PI) / 8), z = Math.sin((a * Math.PI) / 8); if (standsOpen(park, p.x + x * r, p.z + z * r)) room += x + z > 0.2 ? 2 : 1 }
    if (room > most) { most = room; best = s }
  }
  return best
}
/**
 * The view waits for them where the way is seen for a good piece before and after, runs straight and toward whoever looks, and has people on both
 * sides; and neither so late that the first of them goes there alone for long, nor so early that the last goes on alone from there.
 */
function stageOf(park: FbPark, line: WalkLine, stand: number, town: readonly Stood[]): number {
  const latest = stand - 60
  let best = Math.max(MOUTH + 12, Math.min(stand * 0.4, latest)), most = -Infinity
  for (let s = MOUTH + 48; s <= latest; s += 6) {
    const a = line.at(s - 40), b = line.at(s + 40), n = town.reduce((k, p) => k + (Math.abs(p.s - s) < 30 ? 1 : 0), 0)
    let good = 1.5 * (a.ux * b.ux + a.uz * b.uz) + Math.min(1.5, n / 80) - Math.abs(s - 170) / 70
    for (let d = -48; d <= 48; d += 12) { const p = line.at(s + d); good += (1 - Math.abs(d) / 64) * ((isSeen(park, line, p) ? 1 : -2) + 0.5 * (p.ux + p.uz)) }
    if (good > most) { most = good; best = s }
  }
  return best
}

/** Metres the whole of it goes from the first nose out of the tent to the last one's stand. */
const goesM = ({ stand }: Pick<Laid, 'stand'>, of: readonly InLine[]): number => stand + (of.at(-1)?.behind ?? 0)
/** The fewer they are the sooner they are there: three of them had the way to themselves for a minute and a half. */
const walkSeconds = (lay: Pick<Laid, 'stand'>, of: readonly InLine[]): number => Math.min(SECONDS[1], 56 + 7 * of.length, Math.max(SECONDS[0], goesM(lay, of) / GOES_BY))
/** The share of the way done at a share of the time: slow as they set out and as the last comes to its stand. */
export function gone(t: number): number {
  const a = 0.05, b = 0.1, v = 1 / (1 - a / 2 - b / 2), u = Math.min(1, Math.max(0, t))
  return u < a ? (v * u * u) / (2 * a) : u < 1 - b ? v * (u - a / 2) : 1 - (v * (1 - u) * (1 - u)) / (2 * b)
}
/** Metres along the way where the first nose of the line is, and how far through the walk they are, 0 to 1 and on. */
export const noseAt = (lay: Pick<Laid, 'stand'>, of: readonly InLine[], t: number): { readonly nose: number; readonly u: number } => { const u = (t - EVENING.sets) / (EVENING.stands - EVENING.sets); return { nose: gone(u) * goesM(lay, of), u } }

const part = (x: number): number => Math.min(1, Math.max(0, x)), eased = (x: number): number => { const u = part(x); return u * u * (3 - 2 * u) }
/** The less of two, and `k` metres about where they are alike a bow from the one to the other. */
const less = (a: number, b: number, k: number): number => { const h = part(0.5 + (b - a) / (2 * k)); return b + (a - b) * h - k * h * (1 - h) }
/** Half the view's height in metres from which one of them is seen as large as it is, its length a third of the picture. */
export const closeOn = (w: Pick<InLine, 'long'>): number => 20 + w.long * 0.2
/**
 * What the view goes along with while they walk: a place so many metres along the way, and half its height in metres. It comes with the first of them
 * out of the tent, waits at the stage while they go by, drawing on a little, and goes with the last of them to where it stops, nearer and nearer.
 */
export function lineFocus(lay: Pick<Laid, 'stage' | 'stand'>, of: readonly InLine[], t: number): { readonly s: number; readonly half: number } {
  const { nose, u } = noseAt(lay, of, t), { stage, stand } = lay, a = of[0]!, z = of.at(-1)!, lead = part((1 - u) * 5), first = nose - a.behind + 5 * lead, last = nose - z.behind + 13 * lead
  const by = z.behind > a.behind ? part((first - stage) / (z.behind - a.behind)) : 0, waits = stage + 24 * (by - 0.5)
  const s = -less(-less(first, waits, 30), -last, 30), near = closeOn(z)
  return { s: Math.min(stand, Math.max(MOUTH + 8, s)), half: 38 - 5 * eased((s - MOUTH) / (stage - MOUTH)) - (33 - near) * eased((last - stage + 30) / Math.max(30, stand - stage)) }
}

/** What comes after the walk, in seconds from the last one's stand: it stands alone; the sky; the last ride; and all of it at once. */
export interface Finale { readonly sky: readonly [number, number] | null; readonly ride: readonly [number, number] | null; readonly all: readonly [number, number]; readonly seconds: number }
const LAP = [12, 22] as const, ALONE = 10
/** Seconds after all of it began at which the photograph is taken: the view has come back to the last of them and drawn off a little, and the sky is full. */
export const pictureAt = (day: Pick<LastDay, 'sky'>): number => (day.sky.length ? 9 : 5)
const lapOf = (run: TrackRun | null): number => (run ? Math.min(LAP[1], Math.max(LAP[0], run.ticks / RUN_CLOCK.ticksASecond)) : 15)
export function finaleOf(park: FbPark, day: Pick<LastDay, 'sky' | 'ride' | 'water'>): Finale {
  let at = ALONE
  const takes = (seconds: number): readonly [number, number] => { const from = at; at += seconds; return [from, at] }
  const coaster = day.ride === null ? undefined : coasterById(park, day.ride)
  const places = day.sky.length + (day.water?.length ?? 0)
  const sky = places ? takes(7.5 + places * 1.4) : null, ride = day.ride === null ? null : takes(lapOf(coaster ? runFor(coaster) : null) + 2), all = takes(pictureAt(day) + 3.5)
  return { sky, ride, all, seconds: at + 1.5 }
}
export type Part = 'stands' | 'sky' | 'ride' | 'all'
/** Where the evening is after the walk: seconds since the last one stood, and which part of it that is. */
export function finaleAt(park: FbPark, day: LastDay, t: number): { readonly at: number; readonly part: Part; readonly of: Finale } | null {
  if (t < EVENING.stands || t >= EVENING.over) return null
  const of = finaleOf(park, day), at = ((t - EVENING.stands) / (EVENING.over - EVENING.stands)) * of.seconds, within = (x: readonly [number, number] | null): boolean => x !== null && at >= x[0] && at < x[1]
  return { at, of, part: within(of.sky) ? 'sky' : within(of.ride) ? 'ride' : at >= of.all[0] ? 'all' : 'stands' }
}

/** There is anybody to go round: he may have sold them all since the morning. */
export const somebodyGoes = (park: FbPark, day: Pick<LastDay, 'walk'>): boolean => day.walk.some((w) => penById(park, w.pen))
/** This month's walk, when its time has come: from when they set out until the clock goes on as ever; null at any other time. */
export function eveningOf(run: Pick<Run, 'lastDay' | 'park' | 'tick' | 'stage'>): { readonly day: LastDay; readonly lay: Laid } | null {
  const day = run.stage === 'closing' ? lastDayNow(run) : null, t = ofMonth(run.tick)
  const lay = day && t >= EVENING.sets && t < EVENING.over && somebodyGoes(run.park, day) ? layOf(run.park, day) : null
  return day && lay ? { day, lay } : null
}
/** Where the evening is in seconds, for its music (eveningMusic.ts); null at any other time. */
export function whereNow(run: Run, frac: number): Where | null {
  const now = eveningOf(run)
  if (!now) return null
  const t = ofMonth(run.tick) + frac, f = finaleAt(run.park, now.day, t)
  if (!f) { const to = walkSeconds(now.lay, lineUp(run.park, now.day)); return { part: 'walk', at: ((t - EVENING.sets) / (EVENING.stands - EVENING.sets)) * to, from: 0, to } }
  const { of: { sky, ride, all }, at, part } = f, [from, to] = (part === 'sky' ? sky : part === 'ride' ? ride : part === 'all' ? all : null) ?? [0, (sky ?? ride ?? all)[0]]
  return { part, at, from, to }
}
/** Ticks a second the clock goes at the first speed while they walk and until it is over; null at any other time. */
export function eveningPace(run: Run): number | null {
  const now = eveningOf(run)
  if (!now) return null
  return ofMonth(run.tick) < EVENING.stands ? (EVENING.stands - EVENING.sets) / walkSeconds(now.lay, lineUp(run.park, now.day)) : (EVENING.over - EVENING.stands) / finaleOf(run.park, now.day).seconds
}

/**
 * The hour by whose light the evening is drawn: it is gold already as the first of them comes out, rose as the last of them stops, and what comes
 * after is dark enough for rockets and lamps, but not night. Then the night comes down in a moment. (Filmed 2026-12-26: by the clock's own light
 * the first half of the walk was as bright as noon, and the rockets opened over ground nearly as bright as they were.)
 */
export function lightHour(run: Run, frac: number): number {
  const t = ofMonth(run.tick) + frac, hour = lightNow(run, frac), day = run.stage === 'closing' ? lastDayNow(run) : null
  if (!day || t < EVENING.fetched || !somebodyGoes(run.park, day)) return hour
  const from = lightAt(EVENING.fetched, true), gold = 19.1, late = 20.3, last = 21.15
  if (t < EVENING.sets) return from + ((t - EVENING.fetched) / (EVENING.sets - EVENING.fetched)) * (gold - from)
  if (t < EVENING.stands) return gold + ((t - EVENING.sets) / (EVENING.stands - EVENING.sets)) * (late - gold)
  if (t < EVENING.over) { const f = finaleAt(run.park, day, t)!; return late + eased((f.at - 1) / (ALONE + 2)) * (last - late) }
  const down = (t - EVENING.over) / 30, now = hour < 14 ? hour + 24 : hour
  return (last + (now - last) * Math.min(1, down)) % 24
}

/** Ticks a second the trains run meanwhile: a little slower than by day. */
const TRAINS = 6.5
/** The train of a coaster that goes last: the one the view goes along with. */
export const LAST_TRAIN = 0
/** The tick the rides are to be drawn at while the calendar all but stands, `frac` of one past the run's: on from where they were, and for the last ride its last train, once from its stand to its stand. */
export function ridesTick(run: Run, frac: number): number {
  const now = eveningOf(run), t = ofMonth(run.tick) + frac
  if (!now) return run.tick + frac
  const { day, lay } = now, began = monthsAt(run.tick) * MONTH_TICKS + EVENING.sets, long = walkSeconds(lay, lineUp(run.park, day)), f = finaleAt(run.park, day, t)
  const since = f ? long + f.at : ((t - EVENING.sets) / (EVENING.stands - EVENING.sets)) * long, c = day.ride === null ? undefined : coasterById(run.park, day.ride), track = c ? runFor(c) : null
  if (!f?.of.ride || !track || f.at < f.of.ride[0]) return began + since * TRAINS
  // The next time that train stands in the station, a moment before it sets out.
  const round = roundOf(track), stands = Math.ceil((began + (long + f.of.ride[0]) * TRAINS) / round) * round
  return stands + COASTER_RUN.standTicks - 8 + Math.min(1, (f.at - f.of.ride[0]) / (f.of.ride[1] - f.of.ride[0])) * (track.ticks + 12)
}
