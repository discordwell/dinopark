/**
 * The front seat of his own coaster by night (R438; src/core/breach/seat.ts) in the night's frame: how his eye goes with the car, his two hands on the bar over his knees, the sky before the largest fall and the second in which nothing is
 * heard at its head. No tricks with the picture but what the front seat by day does (game/areas/rideSeat.ts): he goes with the car's nose and half of its lean, his head his own.
 */
import type { Actor, BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CoasterNight, CoasterWay } from '../../contract/ownPark.ts'
import type { EntityView, FirstPersonView, LampView, OpeningMoment, SeatPose, Vec3 } from '../../contract/view.ts'
import { SKY } from '../data/chair.ts'
import { WARNING } from '../data/look.ts'
import { SEAT_NIGHT as S } from '../data/seat.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance } from '../geom/vec2.ts'
import { barAt, barDown, carPose, hidesInSeat, inCar, ridesIt, seatOf, type CarPose } from '../breach/seat.ts'
import { ALONGSIDE, GLASS_NIGHT, GLASS_STANDS } from '../data/ownNight.ts'
import { alongGlass } from '../breach/tunnels.ts'
import { coastersOf, trainFronts } from '../breach/train.ts'
import { COMFORT } from './comfort.ts'
import { boltAt } from './liftView.ts'
import { v3 } from './parkPlan.ts'

type V = readonly [number, number, number]
const aboutY = (a: number, [x, y, z]: V): V => [exact.cos(a) * x + exact.sin(a) * z, y, exact.cos(a) * z - exact.sin(a) * x]
const aboutX = (a: number, [x, y, z]: V): V => [x, exact.cos(a) * y - exact.sin(a) * z, exact.sin(a) * y + exact.cos(a) * z]
const aboutZ = (a: number, [x, y, z]: V): V => [exact.cos(a) * x - exact.sin(a) * y, exact.sin(a) * x + exact.cos(a) * y, z]
/** Where one looks who sits in what stands so and has his head turned `yaw` and `pitch` in it. */
export function looksFrom(seat: SeatPose, yaw: number, pitch: number): SeatPose {
  const to = (v: V): V => aboutY(seat.yaw, aboutX(seat.pitch, aboutZ(seat.roll, aboutY(yaw, aboutX(pitch, v)))))
  const ahead = to([0, 0, -1]), right = to([1, 0, 0]), up = to([0, 1, 0])
  return { yaw: exact.atan2(-ahead[0], -ahead[2]), pitch: exact.asin(Math.max(-1, Math.min(1, ahead[1]))), roll: exact.atan2(right[1], up[1]) }
}

const poseOf = (car: CarPose): SeatPose => ({ yaw: exact.atan2(-car.way.x, -car.way.z), pitch: car.climbs, roll: -car.lean * S.eye.rolls * COMFORT.shake })
const turned = (from: number, to: number): number => exact.atan2(exact.sin(to - from), exact.cos(to - from))
const share = (x: number): number => Math.max(0, Math.min(1, x))

interface Seated { readonly c: CoasterWay; readonly n: CoasterNight; readonly coaster: number; readonly car: CarPose; /** Where that was a tick ago. */ readonly was: CarPose; readonly v: number }
function seated(level: BreachLevel, b: BreachState): Seated | null {
  const up = seatOf(b)
  if (up === null) return null
  const c = coastersOf(level)[up.coaster]!, n = b.coasters![up.coaster]!, at = (tick: number): number => trainFronts(c, n, tick)[n.first]!, [now, then] = [at(b.tick), n.phase === 'runs' && b.tick > n.since ? at((b.tick as number) - 1) : at(b.tick)]
  return { c, n, coaster: up.coaster, car: carPose(c, now), was: carPose(c, then), v: (now - then) * TICK_HZ }
}

/** The jolts of it, radians: the bar shut over his knees, the brake letting go, the platform. */
function jolt(b: BreachState, n: CoasterNight): number {
  const up = seatOf(b)!, since = (t: number, after = 0): number => ((b.tick as number) - t) / TICK_HZ - after
  const of = (t: number, hard: number): number => (t < 0 || t > 0.5 ? 0 : hard * (1 - t / 0.5) * (1 - t / 0.5) * exact.cos(t * 30))
  return COMFORT.shake * ((up.does === 'barred' ? of(since(up.since as number, S.bar), -0.022) : 0) + (n.phase === 'runs' ? of(since(n.since as number), 0.016) : 0) + (n.phase === 'fills' ? of(since(n.since as number), -0.03) : 0))
}

/** His eye in the car, and where he looks; null: he sits in none. */
export function seatCamera(level: BreachLevel, b: BreachState, eye: Vec3): { readonly at: Vec3; readonly yaw: number; readonly pitch: number; readonly roll: number; readonly seat: NonNullable<NonNullable<FirstPersonView['rides']>['seat']> } | null {
  const s = seated(level, b)
  if (s === null) return null
  const base = poseOf(s.car), was = poseOf(s.was), t = (b.tick as number) / TICK_HZ, hard = share(s.v / S.rattle.v), calm = COMFORT.shake
  // The rattle of the rails, by the square of how fast it goes.
  const shakes = S.rattle.m * calm * hard * hard, nods = S.rattle.turn * calm * hard * exact.sin(t * 61) + jolt(b, s.n)
  const pose = { ...base, pitch: base.pitch + nods }, look = looksFrom(pose, b.player.yaw - base.yaw, b.player.pitch)
  return {
    at: v3(eye.x, eye.y + shakes * (exact.sin(t * 71) + 0.6 * exact.sin(t * 113 + 1)), eye.z), ...look,
    seat: { pose, turned: { yaw: turned(was.yaw, base.yaw), pitch: base.pitch - was.pitch, roll: base.roll - was.roll }, rose: s.car.at.y - s.was.at.y },
  }
}

/** The keys of what goes with his eye between two ticks: his car and the train behind it, and its lamps. */
export function ridesSeat(level: BreachLevel, b: BreachState): { readonly entities: readonly string[]; readonly lamps: string } | null {
  const s = seated(level, b)
  if (s === null) return null
  const key = `${s.coaster}:${s.n.first}`
  return { entities: [`own:head:${key}`, ...Array.from({ length: s.c.of.cars }, (_, j) => `own:car:${key}:${j}`)], lamps: `lamp:own:train:${s.coaster}:` }
}

/** Where his two hands are on the bar, coming to it as it comes down. */
export function seatHands(level: BreachLevel, b: BreachState): { readonly left: Vec3; readonly right: Vec3; readonly share: number; readonly key: false; readonly half: number } | null {
  const s = seated(level, b), up = seatOf(b)
  if (s === null || up === null || up.does === 'open' || up.does === 'out') return null
  const down = barDown(b, s.coaster), on = (side: number): Vec3 => { const p = barAt(s.car, down, side); return v3(p.x, p.y, p.z) }
  return { left: on(-S.barAt.hand), right: on(S.barAt.hand), share: up.does === 'in' ? 0 : down, key: false, half: 0.0375 }
}

/** How bright the sky stands over what he is about to go down into, 0 to 1. */
export function seatSky(b: BreachState): number {
  const up = seatOf(b), sky = up === null ? undefined : b.coasters![up.coaster]!.sky
  return sky === undefined ? 0 : boltAt((b.tick - sky) / TICK_HZ)
}
/** How far he sees over the mist from up there by it (FirstPersonView.over), from what he does without. */
export const seatSees = (b: BreachState, over: number): number => over + (SKY.over - over) * seatSky(b)

/** What springs at his car from beneath, as it is seen: up beside the bow on its own side, its jaws shut on nothing, and down again behind him. In place of what `all` has for it. */
export function springsSeen(level: BreachLevel, b: BreachState, all: EntityView[]): EntityView[] {
  const s = ridesIt(b) ? seated(level, b) : null, by = s?.n.springs
  if (s === null || by === undefined) return all
  const t = ((b.tick as number) - (by.at as number)) / TICK_HZ, key = `actor:${by.actor}`
  if (t >= SPRINGS.seconds) return all
  return all.map((e) => {
    if (e.key !== key) return e
    // Which side of the car it came from, kept from its own place as it runs on below.
    const { at, way } = s.car, off = (e.at.x - at.x) * -way.z + (e.at.z - at.z) * way.x, side = off >= 0 ? 1 : -1, k = t / SPRINGS.seconds, up = 4 * k * (1 - k), near = Math.min(1, up * 1.15)
    // It is before the bow as it leaves the ground, beside him at its highest, and behind as it falls.
    const to = inCar(s.car, side * SPRINGS.aside, 0, SPRINGS.ahead * (1 - 1.6 * k)), y = at.y - SPRINGS.under
    return { ...e, at: v3(e.at.x + (to.x - e.at.x) * near, e.at.y + (Math.max(e.at.y, y) - e.at.y) * up, e.at.z + (to.z - e.at.z) * near), facing: exact.atan2(at.x + way.x - to.x, at.z + way.z - to.z), clip: 'leap', clipTime: 0.15 + 0.6 * k }
  })
}
/** And the large one at the glass of its pen as his car goes by it: its head comes at the pane beside him, and is drawn back. */
export function bitesSeen(level: BreachLevel, b: BreachState, all: EntityView[]): EntityView[] {
  const s = ridesIt(b) ? seated(level, b) : null, by = s?.n.bites, t = by === undefined ? Infinity : ((b.tick as number) - (by.at as number)) / TICK_HZ
  if (s === null || by === undefined || t >= BITES.seconds) return all
  const key = by.by === null ? 'headline' : `actor:${by.by}`, lands = ALONGSIDE.his.bites.seconds, g = level.own!.glass![by.glass]!
  const kind = by.by === null ? (level.bigOne?.species ?? level.headline.species) : b.actors[by.by]!.kind, stands = (GLASS_NIGHT.stands as Partial<Record<string, number>>)[kind] ?? BITES.stands
  // It draws back first, and as the pane goes it stands where its jaws are at it, and not through it; then it goes back to its own place.
  const there = t < lands ? t / lands : Math.max(0, Math.min(1, (BITES.seconds - t) / (BITES.seconds - lands - BITES.holds))), draws = t < lands ? BITES.draws * exact.sin((Math.PI * t) / lands) : 0
  return all.map((e) => {
    if (e.key !== key) return e
    const to = { x: s.car.at.x - e.at.x, z: s.car.at.z - e.at.z }, far = Math.max(1e-6, exact.hypot2(to.x, to.z)), off = Math.max(1e-6, Math.abs(alongGlass(g, { x: e.at.x, z: e.at.z }).off))
    const on = far * (1 - (GLASS_STANDS.half + (stands - BITES.leans) * (e.scale ?? 1)) / off) * there - draws
    return { ...e, at: v3(e.at.x + (to.x / far) * on, e.at.y, e.at.z + (to.z / far) * on), facing: exact.atan2(to.x, to.z), clip: 'attack', clipTime: 0.25 + t }
  })
}
/** How long it is at it, and how long of that it stays with its head at the pane, as he goes by; metres it draws back before; how much nearer the glass it is with its head thrown at it than where it stands to strike at one who walks there (GLASS_NIGHT.stands); and that for one with no place of its own. */
const BITES = { seconds: 1.6, holds: 0.6, draws: 0.4, leans: 1.1, stands: 4 } as const
/**
 * The lamp at the foot of the glass where that is struck: it burns up once, a third of a second, and what is over it is lit from beneath, teeth, eye and wet pane; then it is dark again. His tunnels have one at every fourth rib of each
 * side (assets/looks/brochure/tunnel/a.ts footlight), dead tonight but for their glasses; it is the one nearest the pane.
 */
export function footLamp(level: BreachLevel, b: BreachState): LampView | null {
  const up = seatOf(b), by = up === null ? undefined : b.coasters![up.coaster]!.bites, t = by === undefined ? Infinity : ((b.tick as number) - (by.at as number)) / TICK_HZ - FOOT_LAMP.after
  if (by === undefined || t < 0 || t > FOOT_LAMP.seconds) return null
  const g = level.own!.glass![by.glass]!, side = by.pane % 2 === 0 ? 1 : -1, i = by.pane >> 1, r = g.ribs[i]!, q = g.ribs[Math.min(g.ribs.length - 1, i + 1)]!, off = side * FOOT_LAMP.off
  const at = { x: (r.at.x + q.at.x) / 2 + r.right.x * off, z: (r.at.z + q.at.z) / 2 + r.right.z * off }, k = t / FOOT_LAMP.seconds
  // Up at once, a flutter, and out.
  const power = FOOT_LAMP.power * (k < 0.12 ? k / 0.12 : k > 0.42 && k < 0.5 ? 0.45 : k > 0.86 ? (1 - k) / 0.14 : 1)
  return { key: 'lamp:own:foot', at: v3(at.x, r.y, at.z), lightY: r.y + FOOT_LAMP.high, colour: 0xffb866, on: true, light: { power, pool: 'hall' } }
}
/** Seconds after she has begun, and how long: it catches as her head comes, and goes out as her jaws are at the glass (ALONGSIDE.his.bites.seconds) and it is all cracks; how far off the middle of the glass and how high over its floor, metres. */
const FOOT_LAMP = { after: ALONGSIDE.his.bites.seconds - 0.3, seconds: 0.36, off: GLASS_STANDS.half + 0.2, high: 0.4, power: 38 } as const
/** Whether an animal of the night stands or runs in what light his train throws before it. */
export function inTheTrainsLamps(b: BreachState, a: Actor): boolean {
  const up = seatOf(b)
  if (up === null || !ridesIt(b) || a.mode === 'dead' || a.pack === null) return false
  const x = a.at.x - b.player.at.x, z = a.at.z - b.player.at.z, on = x * exact.sin(up.facing) + z * exact.cos(up.facing), off = exact.hypot2(x, z)
  return off < TRAIN_LAMPS.metres && on > off * TRAIN_LAMPS.wide
}
const TRAIN_LAMPS = { metres: 120, wide: 0.35 } as const
/** The pair that has come up to the platform to look for him (alongside.ts `looks`): since when the first of it stands by the front car, and whether he is still not found. Null: nobody does. */
function lookers(b: BreachState): { readonly pack: number; readonly lead: number; readonly t: number } | null {
  if (!hidesInSeat(b)) return null
  const m = b.prowl?.find((x) => x.visits?.far === true && x.visits.until !== undefined && x.knows === 'unaware'), lead = b.actors.find((a) => a.pack === m?.pack && a.mode !== 'dead')
  return m === undefined || lead === undefined || distance(lead.at, b.player.at) > LOOKS.near ? null : { pack: m.pack as number, lead: lead.id as number, t: ALONGSIDE.his.looks.stands - ((m.visits!.until as number) - (b.tick as number)) / TICK_HZ }
}
/** How it looks for him: along the cars with its nose down, twice in over the low gate right before him, and away. In place of what `all` has for the two. */
export function lookedFor(level: BreachLevel, b: BreachState, all: EntityView[]): EntityView[] {
  const l = lookers(b), s = l === null ? null : seated(level, b)
  if (l === null || s === null) return all
  return all.map((e) => {
    const a = e.key.startsWith('actor:') ? b.actors[Number(e.key.slice(6))] : undefined
    if (a === undefined || (a.pack as number | null) !== l.pack || a.mode === 'dead') return e
    const first = (a.id as number) === l.lead, nose = first ? Math.max(0, ...LOOKS.noses.map(([from, to]) => (l.t < from || l.t > to ? 0 : Math.min(1, (l.t - from) / 0.7, (to - l.t) / 0.5)))) : 0
    // The one goes from car to car with its nose; the other looks down the stair, and at the cars, and down the stair.
    const m = (first ? -3.4 + 2.2 * exact.sin(l.t * 0.8) : -7 + 2 * exact.sin(l.t * 0.55)) * (1 - nose), to = inCar(s.car, 0, 0.8, m), back = { x: s.c.station.stair.head.x, z: s.c.station.stair.head.z }, at = !first && l.t % 9 > 5.5 ? back : to
    const by = nose * LOOKS.in, gap = Math.max(1e-6, distance(e.at, s.car.at))
    return { ...e, at: v3(e.at.x + ((s.car.at.x - e.at.x) / gap) * by, e.at.y, e.at.z + ((s.car.at.z - e.at.z) / gap) * by), facing: exact.atan2(at.x - e.at.x, at.z - e.at.z), clip: first ? 'sniff' : 'listen', clipTime: l.t }
  })
}
/** What is heard of it: its nose along the cars, and its breath, close. */
function lookMoments(b: BreachState): OpeningMoment[] {
  const l = lookers(b), a = l === null ? undefined : b.actors.find((x) => (x.id as number) === l.lead)
  if (l === null || a === undefined) return []
  const at = v3(a.at.x, (a.feet ?? 0) + 1.1, a.at.z), out: OpeningMoment[] = []
  for (const t of LOOKS.sniffs) if (l.t >= t && l.t < t + WARNING.momentWindow) out.push({ key: `own:sniffs:${b.coasters!.findIndex((n) => n.his === true)}:${t}`, cue: { sound: 'animal.sniff', at, volume: 0.9, by: a.kind } })
  for (const [from] of LOOKS.noses) if (l.t >= from + 0.8 && l.t < from + 0.8 + WARNING.momentWindow) out.push({ key: `own:breath:${from}`, cue: { sound: 'animal.breath', at: v3((a.at.x + b.player.at.x) / 2, (a.feet ?? 0) + 1.2, (a.at.z + b.player.at.z) / 2), volume: 1, by: a.kind } })
  return out
}
const LOOKS = { near: 6, sniffs: [0.6, 2.3, 7.2, 12.9], noses: [[3.4, 6.2], [9.2, 12.4]], in: 0.95 } as const

/** Its eyes: those of the big one that has come back for his train are on him, and mostly they are all he has of it. */
export const bigWatches = (b: BreachState): boolean => ridesIt(b) && b.headline.hunt?.leg === 'train' && distance(b.headline.at, b.player.at) < BIG_EYES
const BIG_EYES = 55
/** Seconds it is off the ground; at its highest so far beside the middle of the car and its feet so far under the rails, metres; and how far before the car it is as it leaves the ground. */
const SPRINGS = { seconds: 0.95, aside: 1.95, under: 0.5, ahead: 5 } as const

/** Seconds of his ride until its front car is so far along the rails. */
const secondsTo = (c: CoasterWay, m: number): number => (c.ride.find((p) => p.m >= m) ?? c.ride.at(-1)!).t
/** At the head of the largest fall: the second in which nothing is heard, and then all of its weight. */
export function seatMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  if (seatOf(b) !== null && !ridesIt(b)) return lookMoments(b)
  const s = ridesIt(b) ? seated(level, b) : null
  if (s === null || s.n.phase !== 'runs' || s.c.falls.metres < S.sky.falls) return []
  const t = ((b.tick as number) - (s.n.since as number)) / TICK_HZ - secondsTo(s.c, s.c.falls.m), at = v3(s.car.at.x, s.car.at.y, s.car.at.z), out: OpeningMoment[] = []
  const say = (sound: 'train.still' | 'train.down', after: number, volume: number): void => { if (t >= after && t < after + WARNING.momentWindow) out.push({ key: `own:${sound}:${s.n.since}`, cue: { sound, at: sound === 'train.still' ? null : at, volume } }) }
  say('train.still', -S.still.fades, 1)
  say('train.down', S.still.seconds - 0.1, share(s.c.falls.metres / 14))
  return out
}
