/**
 * The evening of the town's last day in time (R382): his animals go once round, the last of them stops and turns to the town, rockets go up over what
 * he pointed at, one ride goes a last time, and at the end all the rockets go up at once over the last of them. All of it hangs on the clock's tick,
 * so that a game opened again in the middle goes on there; the clock goes slower for it (`eveningPace`), a minute and a half to two and a half of
 * looking in all at the first speed.
 */
import { animalRoom, planScale } from '../../assets/looks/brochure/day-pen.ts'
import { FLOAT, TENT } from '../../assets/looks/brochure/lastday/index.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { drawnScale } from '../../core/data/genes.ts'
import { LAST_DAY, RUN_CLOCK } from '../../core/data/running.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { SPECIES } from '../../core/data/species.ts'
import { lastOut, runFor, type TrackRun } from '../../core/frontback/coaster.ts'
import { coasterById } from '../../core/frontback/coasterRead.ts'
import { KIND, cellOf, penById, type FbPark } from '../../core/frontback/park.ts'
import { DAY_TICKS, OPEN_TICKS, RIDES_TILL, daysAt, hourAt, ofDay, rideTickOf, tickAt } from '../../core/running/clock.ts'
import { lastDayNow } from '../../core/running/lastDay.ts'
import type { LastDay, Run, Walks } from '../../core/running/state.ts'
import { walkWay } from '../../core/running/walkWay.ts'
import { standsOpen } from './eveningCrowd.ts'
import { lampsAlong, townAlong, walkLine, type Stood, type WalkLine } from './walkLine.ts'

const nightTick = (hour: number): number => OPEN_TICKS + ((hour - RUN_CLOCK.night) / (24 - RUN_CLOCK.night + RUN_CLOCK.dawn)) * RUN_CLOCK.nightTicks
/** Ticks of its day: the first is fetched from its pen, all are gone from theirs, they set out, the last of them stands, the clock goes on as ever; and between which the town comes, and goes home. */
export const EVENING = {
  fetched: tickAt(LAST_DAY.fetched[0]), away: tickAt(LAST_DAY.fetched[1]), sets: tickAt(LAST_DAY.setsOut), stands: tickAt(LAST_DAY.stands), over: Math.round(nightTick(24)),
  comes: [tickAt(16.6), tickAt(18.1)], goes: [nightTick(25.6), nightTick(28.6)],
} as const

/** Metres a second they go at the first speed; and the walk is no shorter or longer than so many seconds, whatever the way. */
const GOES_BY = 10.5, SECONDS = [45, 95] as const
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
  readonly line: WalkLine
  /** Metres along it where the last of them stops. */
  readonly stand: number
  /** The pens it goes past. */
  readonly past: readonly number[]
  readonly town: readonly Stood[]
  readonly lamps: ReturnType<typeof lampsAlong>
}
let laid: Laid | null = null
export function layOf(park: FbPark, day: Pick<LastDay, 'on'>): Laid | null {
  if (laid && laid.on === day.on && laid.park.kind === park.kind && laid.park.pens === park.pens && laid.park.decor === park.decor) return laid
  const way = walkWay(park)
  if (!way) return null
  const line = walkLine(park, way), stand = standOf(park, line)
  return (laid = { park, on: day.on, line, stand, past: way.past, town: townAlong(park, line, stand, TOWN), lamps: lampsAlong(park, line, LAMPS) })
}
/**
 * Whether a place of the ground is seen from where the plan is looked at (from the south-east, thirty degrees down): what is so high hides the ground
 * for near twice its height behind it, a house or a ride's station some forty metres, and the tent at the way's end no less.
 */
export function isSeen(park: FbPark, line: WalkLine, p: { readonly x: number; readonly z: number }): boolean {
  const end = line.at(line.long - MOUTH)
  for (const across of [-9, 0, 9]) for (let d = 9; d <= 42; d += 6) {
    const x = p.x + (d + across) * Math.SQRT1_2, z = p.z + (d - across) * Math.SQRT1_2, c = cellOf(Math.floor(x / CELL_WORLD_METRES), Math.floor(z / CELL_WORLD_METRES))
    if (c >= 0 && park.kind[c] === KIND.building) return false
    const on = (x - end.x) * end.ux + (z - end.z) * end.uz, off = Math.abs(-(x - end.x) * end.uz + (z - end.z) * end.ux)
    if (d < 30 && on > -2 && on < TENT.long + 2 && off < TENT.half + 2) return false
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

/** Metres the whole of it goes from the first nose out of the tent to the last one's stand. */
const goesM = ({ stand }: Pick<Laid, 'stand'>, of: readonly InLine[]): number => stand + (of.at(-1)?.behind ?? 0)
const walkSeconds = (lay: Pick<Laid, 'stand'>, of: readonly InLine[]): number => Math.min(SECONDS[1], Math.max(SECONDS[0], goesM(lay, of) / GOES_BY))
/** The share of the way done at a share of the time: slow as they set out and as the last comes to its stand. */
export function gone(t: number): number {
  const a = 0.05, b = 0.1, v = 1 / (1 - a / 2 - b / 2), u = Math.min(1, Math.max(0, t))
  return u < a ? (v * u * u) / (2 * a) : u < 1 - b ? v * (u - a / 2) : 1 - (v * (1 - u) * (1 - u)) / (2 * b)
}
/** Metres along the way where the first nose of the line is, and how far through the walk they are, 0 to 1 and on. */
export const noseAt = (lay: Laid, of: readonly InLine[], t: number): { readonly nose: number; readonly u: number } => { const u = (t - EVENING.sets) / (EVENING.stands - EVENING.sets); return { nose: gone(u) * goesM(lay, of), u } }

/** What comes after the walk, in seconds from the last one's stand: it stands alone; the sky; the last ride; and all of it at once. */
export interface Finale { readonly sky: readonly [number, number] | null; readonly ride: readonly [number, number] | null; readonly all: readonly [number, number]; readonly seconds: number }
const LAP = [12, 22] as const, ALONE = 6.5
const lapOf = (run: TrackRun | null): number => (run ? Math.min(LAP[1], Math.max(LAP[0], run.ticks / RUN_CLOCK.ticksASecond)) : 15)
export function finaleOf(park: FbPark, day: Pick<LastDay, 'sky' | 'ride'>): Finale {
  let at = ALONE
  const takes = (seconds: number): readonly [number, number] => { const from = at; at += seconds; return [from, at] }
  const coaster = day.ride === null ? undefined : coasterById(park, day.ride)
  const sky = day.sky.length ? takes(6 + day.sky.length * 1.4) : null, ride = day.ride === null ? null : takes(lapOf(coaster ? runFor(coaster) : null) + 2), all = takes(day.sky.length ? 9 : 5)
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
/** Today's walk, when it has its hour: from when they set out until the clock goes on as ever; null at any other time. */
export function eveningOf(run: Pick<Run, 'lastDay' | 'park' | 'tick' | 'stage'>): { readonly day: LastDay; readonly lay: Laid } | null {
  const day = run.stage === 'closing' ? lastDayNow(run) : null, t = ofDay(run.tick)
  const lay = day && t >= EVENING.sets && t < EVENING.over && somebodyGoes(run.park, day) ? layOf(run.park, day) : null
  return day && lay ? { day, lay } : null
}
/** Ticks a second the clock goes at the first speed while they walk and until it is over; null at any other time. */
export function eveningPace(run: Run): number | null {
  const now = eveningOf(run)
  if (!now) return null
  return ofDay(run.tick) < EVENING.stands ? (EVENING.stands - EVENING.sets) / walkSeconds(now.lay, lineUp(run.park, now.day)) : (EVENING.over - EVENING.stands) / finaleOf(run.park, now.day).seconds
}

/**
 * The hour by whose light the evening is drawn: the walk goes from gold to rose, and what comes after stays in the last violet of it, for his
 * animals have colours of their own and by night there are none. Then the night comes down in a moment.
 */
export function lightHour(run: Run, frac: number): number {
  const t = ofDay(run.tick) + frac, hour = hourAt(run.tick + frac), day = run.stage === 'closing' ? lastDayNow(run) : null
  if (!day || t < EVENING.sets || !somebodyGoes(run.park, day)) return hour
  const { setsOut } = LAST_DAY, late = 20.35, last = 20.75
  if (t < EVENING.stands) return setsOut + ((t - EVENING.sets) / (EVENING.stands - EVENING.sets)) * (late - setsOut)
  if (t < EVENING.over) return late + ((t - EVENING.stands) / (EVENING.over - EVENING.stands)) * (last - late)
  const down = (t - EVENING.over) / 16, now = hour < 12 ? hour + 24 : hour
  return (last + (now - last) * Math.min(1, down)) % 24
}

/** Ticks a second the trains run meanwhile: a little slower than by day, so that a day of theirs is enough for the whole evening. */
const TRAINS = 6.5, FROM = 60
/** The tick the rides are to be drawn at while the clock goes slow, `frac` of one past the run's: by day's own timetable, and for the last ride its very last train, from its stand to its stand. */
export function ridesTick(run: Run, frac: number): number {
  const now = eveningOf(run), t = ofDay(run.tick) + frac
  if (!now) return run.tick + frac
  const { day, lay } = now, dawn = daysAt(run.tick) * DAY_TICKS - rideTickOf(0), long = walkSeconds(lay, lineUp(run.park, day)), f = finaleAt(run.park, day, t)
  const since = f ? long + f.at : ((t - EVENING.sets) / (EVENING.stands - EVENING.sets)) * long, c = day.ride === null ? undefined : coasterById(run.park, day.ride), track = c ? runFor(c) : null
  if (f?.of.ride && c && track && f.at >= f.of.ride[0]) return dawn + Math.min(RIDES_TILL + 12, lastOut(track, c.trains) - 8 + ((f.at - f.of.ride[0]) * (track.ticks + 12)) / (f.of.ride[1] - f.of.ride[0]))
  return dawn + Math.min(RIDES_TILL - 40, FROM + since * TRAINS)
}
