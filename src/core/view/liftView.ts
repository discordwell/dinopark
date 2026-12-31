/**
 * R402: the high land's own way to its hall in the night's frame (data/chair.ts, breach/chair.ts): what is worked in its cabin and the head it wears, hung from the cable as the cabin itself is (cableView.ts); the lamp in it; and
 * under the ground the shaft, the cabin in it, and the grate that goes down before it. What stands still of the line is the scene's (src/game/scene/cableway.ts).
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CableNight, ChairNight, UnderChair } from '../../contract/ownPark.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { EntityView, Glint, LampView, OpeningMoment, SoundCue, Vec3 } from '../../contract/view.ts'
import { intoCabin, outOfCabin, type Pose } from '../breach/cabin.ts'
import { deckGate } from '../breach/deckGate.ts'
import { cabinNow } from '../breach/cableways.ts'
import { isLift, type LiftLine } from '../breach/chair.ts'
import { depthUnder } from '../breach/roomPlace.ts'
import { overTheGround, underGround } from '../breach/aloft.ts'
import { CHAIR, CHAIR_HANDS as HANDS, LIFT, SKY, UNDER } from '../data/chair.ts'
import { CABIN_KINDS, LINE_INKS } from '../data/gondola.ts'
import { WARNING } from '../data/look.ts'
import { CABIN, CABLE } from '../data/ownNight.ts'
import { OWN_SOUND } from '../data/ownSound.ts'
import { ROOM } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { swayOf } from '../geom/sway.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { COMFORT } from './comfort.ts'
import { entity, v3 } from './parkPlan.ts'

/** From here on a cabin's variant is that of the one that goes to the hall: its lamp hangs before him (looks/brochure/gondola/night.ts). */
export const LIFT_CABIN = 256
/** The brake's lever: how far it leans back while it holds and forward when it is off, radians (farther and its grip is in the boards of the front); its axle under the hand; the crank's turns to the whole of its winding. */
const BRAKE = { on: -0.42, off: 0.13, axle: 0.6 } as const, CRANK_TURNS = 5
/** The crank's arm folded down, radians of its turn. */
const FOLDED = Math.PI / 2
/** The head it wears: before its front, so large, and so low that he looks out over it (seen on the page: a frill stood in the middle of everything). */
const HEAD = { out: 0.3, low: -0.75, scale: 0.66 } as const

export interface LiftNow { readonly line: number; readonly c: LiftLine; readonly n: CableNight }
/** The line of this night that is the high land's way, and how it is with it now. */
export function liftNow(level: Pick<BreachLevel, 'own'>, b: Pick<BreachState, 'cables'>): LiftNow | null {
  const line = level.own?.lines?.findIndex(isLift) ?? -1
  return line < 0 || b.cables === undefined ? null : { line, c: level.own!.lines![line] as LiftLine, n: b.cables[line]! }
}
/** What its cabin does to the eye, and since when. */
export const liftClip = (n: CableNight): { readonly clip: 'on' | 'open' | 'board' | 'dead' | 'hold'; readonly since: boolean } => {
  switch (n.chair!.does) {
    // 629: he has just got in, and it swings under him.
    case 'stands': return { clip: n.chair!.aboard === undefined ? 'open' : 'board', since: true }
    case 'there': return { clip: 'open', since: true }
    case 'hangs': case 'held': return { clip: 'hold', since: true }
    case 'goes': return { clip: 'on', since: false }
    default: return { clip: 'dead', since: false }
  }
}

/** What stands under it leans on it, so many seconds after it came: a claw or a horn drawn along the boards under his feet, and the cabin swings a little; nothing comes of it. */
const LEANS = { at: [8.5, 19], /** Where in its swing that leaves it (breach/cabin.ts `swayOf`): at rest, and going over by two thirds of a stop's. */ clock: 5.61 } as const
/** The last thing that set it swinging as it hangs: ticks, and where in the swing it began. */
function pushed(x: ChairNight, tick: number): { readonly tick: number; readonly clock: number; readonly hard: number } | null {
  const u = x.under, ways = u === undefined || x.does !== 'hangs' ? [] : [
    ...(u.struck === undefined ? [] : [{ tick: u.struck as number, clock: 0, hard: 1 }]),
    ...(u.came === undefined ? [] : LEANS.at.map((s) => ({ tick: (u.came as number) + Math.round(s * TICK_HZ), clock: LEANS.clock, hard: 0.2 }))),
  ].filter((w) => w.tick <= tick)
  return ways.sort((a, z) => z.tick - a.tick)[0] ?? null
}
/** The clock its cabin swings by, seconds. */
export function liftClock(n: CableNight, tick: number): number {
  if (!liftClip(n).since) return tick / TICK_HZ
  const x = n.chair!, by = pushed(x, tick)
  if (x.does === 'stands' && x.aboard !== undefined) return x.aboard
  return by === null ? (tick - (x.since as number)) / TICK_HZ : by.clock + (tick - by.tick) / TICK_HZ
}
/** What a knock from below does to his look, radians up and down: it goes through his feet, and is over in half a second. */
export function liftJolt(level: BreachLevel, b: BreachState): number {
  const by = b.player.up?.on !== 'cabin' ? null : pushed(liftNow(level, b)?.n.chair ?? ({} as ChairNight), b.tick), t = by === null ? 1 : (b.tick - by.tick) / TICK_HZ, left = Math.max(0, 1 - t / JOLT.seconds)
  return left === 0 ? 0 : COMFORT.shake * by!.hard * JOLT.much * left * left * exact.cos(t * JOLT.often)
}
const JOLT = { much: 0.075, seconds: 0.55, often: 34 } as const

/** A place of its frame as it hangs now, leaning with it. */
function hung(pose: Pose, sway: { readonly across: number; readonly along: number }, x: number, y: number, z: number) {
  // About the grip over it: across, what is over the floor goes one way; along, the other.
  const down = CABLE.hangM - y, p = outOfCabin(pose, { x: x + exact.sin(sway.across) * down, z: z - exact.sin(sway.along) * down })
  return v3(p.x, pose.y + y, p.z)
}

/** How far the strap is off the crank and its arm up: not till it hangs; from then on it is. */
const freed = (x: ChairNight, tick: number, from: number, over: number): number => { const hangs = x.does === 'hangs' ? (tick - (x.since as number)) / TICK_HZ : x.wound !== undefined ? Infinity : 0, t = Math.max(0, Math.min(1, (hangs - from) / over)); return t * t * (3 - 2 * t) }
/** How the crank and the brake's lever stand turned, radians about their axles. */
const crankTurn = (x: ChairNight, tick: number): number => FOLDED * (1 - freed(x, tick, CHAIR.strap, 0.5)) + (x.wound ?? 0) * CRANK_TURNS * 2 * Math.PI
const brakeTurn = (x: ChairNight): number => BRAKE.on + (BRAKE.off - BRAKE.on) * (x.does === 'stands' ? Math.min(1, (x.pull ?? 0) / CHAIR.pull) : x.does === 'goes' ? 1 : 0)
/** How far out from its axle the crank's grip is, and how far that stands in to him; and where on the brake's lever its grip is: up it, and off its line (assets/looks/brochure/lift/seam.ts). */
const GRIPS = { crank: 0.3, in: 0.15, brake: { up: 0.5876, off: 0.052 } } as const

/**
 * Where the grip of its crank or its brake is drawn now, and the line it lies along, a unit long. The coordinating session, 2026-12-27: his hand holds what it works: it had turned in the air over the crank's axle while the crank
 * went round beside it, and pulled a hand's breadth off the lever.
 */
export function liftGrip(level: BreachLevel, b: BreachState, part: 'crank' | 'brake'): { readonly at: Vec3; readonly line: Vec3 } | null {
  const now = liftNow(level, b), x = now?.n.chair
  if (now === null || x === undefined) return null
  const { c, n } = now, pose = cabinNow(c, n, n.cabin), sway = swayOf(liftClip(n).clip, liftClock(n, b.tick)), hand = HANDS[part]
  const crank = part === 'crank', turn = crank ? crankTurn(x, b.tick) : brakeTurn(x), foot = hung(pose, sway, hand.x, hand.y - (crank ? 0 : BRAKE.axle), hand.z), f = pose.facing + (crank ? Math.PI : 0), [s, k] = [exact.sin(f), exact.cos(f)]
  // In the handle's own frame, as the picture turns it (assets/looks/brochure/lift/index.ts).
  const [px, py, pz] = crank ? [GRIPS.crank * exact.cos(turn), -GRIPS.crank * exact.sin(turn), -GRIPS.in] : [0, GRIPS.brake.up * exact.cos(turn) - GRIPS.brake.off * exact.sin(turn), GRIPS.brake.up * exact.sin(turn) + GRIPS.brake.off * exact.cos(turn)]
  return { at: v3(foot.x + px * k + pz * s, foot.y + py, foot.z - px * s + pz * k), line: crank ? v3(s, 0, k) : v3(k, 0, -s) }
}

/** What of it moves: its fittings, the lever and the crank as his hand has them, the head on its front. */
export function liftEntities(level: BreachLevel, b: BreachState, heads: number): EntityView[] {
  const now = liftNow(level, b)
  if (now === null) return []
  const { c, n, line } = now, x = n.chair!, pose = cabinNow(c, n, n.cabin), { clip } = liftClip(n), clipTime = liftClock(n, b.tick), sway = swayOf(clip, clipTime)
  const strap = freed(x, b.tick, CHAIR.strap - 0.4, 0.4), out = [
    entity(`own:works:${line}`, 'line.works', v3(pose.x, pose.y, pose.z), { facing: pose.facing, variant: x.lit ? 1 : 0, clip, clipTime }),
    entity(`own:brakeLever:${line}`, 'line.handle', hung(pose, sway, HANDS.brake.x, HANDS.brake.y - BRAKE.axle, HANDS.brake.z), { facing: pose.facing, variant: 0, clip: 'hold', clipTime: brakeTurn(x) }),
    entity(`own:crank:${line}`, 'line.handle', hung(pose, sway, HANDS.crank.x, HANDS.crank.y, HANDS.crank.z), { facing: pose.facing + Math.PI, variant: 1, clip: 'hold', clipTime: crankTurn(x, b.tick) }),
    // 629 (playtest day-6: the crank "looks like the thing to use and gives no sign that it is not its turn"): till it hangs its arm is folded down and strapped; then the strap falls open and it comes up.
    entity(`own:strap:${line}`, 'line.handle', hung(pose, sway, HANDS.crank.x, HANDS.crank.y, HANDS.crank.z), { facing: pose.facing + Math.PI, variant: 2, clip: 'hold', clipTime: strap }),
  ]
  out.push(...claws(b, now, pose, sway))
  if (c.lift.head !== undefined) out.push(entity(`own:liftHead:${line}`, 'coaster.head', hung(pose, sway, 0, HEAD.low, CABIN.half.z + HEAD.out), { facing: pose.facing, scale: HEAD.scale, clip: null, variant: heads }))
  return out
}

/** The gate at the head of the stair to its first station, its leaf along the rail or across the way (breach/deckGate.ts). */
export function deckGateEntity(level: BreachLevel, b: BreachState): EntityView[] {
  const g = deckGate(level)
  if (g === null || b.cables === undefined || distance(g.at, b.player.at) > 75) return []
  const n = b.cables[g.line]!.chair!.gate, t = n === undefined ? 1 : Math.min(1, ((b.tick as number) - (n.since as number)) / TICK_HZ / GATE.seconds), shut = n === undefined ? 0 : n.shut ? t : 1 - t
  // Hung at one side of the way; its own +X goes over to the other, and open it lies back along the deck.
  const over = { x: g.out.z, z: -g.out.x }, at = { x: g.at.x - over.x * g.half, z: g.at.z - over.z * g.half }
  return [entity(`own:deckGate:${g.line}`, 'line.gate', v3(at.x, g.at.y, at.z), { facing: exact.atan2(-over.z, over.x), clip: 'hold', clipTime: (1 - shut) * GATE.opens })]
}
const GATE = { seconds: 0.35, opens: 1.5 } as const

/** What has come up out of the dark over the edge of the cabin: its claws on the side it stands at, for as long as a blow lasts. */
function claws(b: BreachState, now: LiftNow, pose: Pose, sway: { readonly across: number; readonly along: number }): EntityView[] {
  const u = now.n.chair!.under, a = u === undefined ? undefined : b.actors.find((x) => x.id === u.actor)
  if (u === undefined || a === undefined) return []
  const from = u.does === 'strikes' ? (b.tick - u.since) / TICK_HZ - (UNDER.draws - CLAWS.up) : u.struck === undefined ? Infinity : (b.tick - u.struck) / TICK_HZ + CLAWS.up
  if (from < 0 || from > CLAWS.up + CLAWS.stays) return []
  const up = Math.min(1, from / CLAWS.up) - Math.max(0, (from - CLAWS.up - CLAWS.stays * 0.6) / (CLAWS.stays * 0.4)), g = gripOf(u.grip), p = hung(pose, sway, g.x, CABIN.side + 0.05 - (1 - up) * 0.7, g.z)
  return [entity(`own:claws:${now.line}`, 'line.claws', p, { facing: pose.facing + g.in, variant: STRIKES_WITH[u.kind as SpeciesId] ?? 0 })]
}
/** What each of them strikes with (`line.claws`): its claws, its horn and beak, its tail, its jaws. Till 2026-12-28 a stegosaurus had a triceratops' beak. */
const STRIKES_WITH: Readonly<Partial<Record<SpeciesId, number>>> = { velociraptor: 0, dilophosaurus: 1, triceratops: 2, stegosaurus: 3, tyrannosaurus: 4, diplodocus: 5 }
const CLAWS = { up: 0.22, stays: 0.75, /** One of a pair comes up with them: so long, seconds, and so far out from the edge and under it, metres. */ leaps: 0.4, out: 0.75, under: 1.5 } as const
/** Where on the edge it has hold (UnderChair.grip), which way out is from there, and which way in faces, all in the cabin's own frame. */
function gripOf(grip: Vec2 = { x: 0, z: -CABIN.half.z }): { readonly x: number; readonly z: number; readonly out: Vec2; readonly in: number } {
  const end = Math.abs(grip.z) > CABIN.half.z - 0.2, out = end ? { x: 0, z: Math.sign(grip.z) } : { x: Math.sign(grip.x), z: 0 }
  return { ...grip, out, in: exact.atan2(-out.x, -out.z) }
}

/** What is under it as it warns and rears: its head up at him, in its warning, for as long as that lasts. */
export function underSeen(level: BreachLevel, b: BreachState, all: EntityView[]): EntityView[] {
  const now = liftNow(level, b), u = now?.n.chair!.under
  if (now === null || u === undefined) return all
  // One of a pair comes up to the edge with its claws, and is down again when they let go.
  const struck = u.struck === undefined ? Infinity : (b.tick - u.struck) / TICK_HZ, into = u.does === 'strikes' ? (b.tick - u.since) / TICK_HZ - (UNDER.draws - CLAWS.leaps) : -1
  const share = u.pen !== undefined ? 0 : into >= 0 ? Math.min(1, into / CLAWS.leaps) : struck < CLAWS.stays ? 1 : Math.max(0, 1 - (struck - CLAWS.stays) / CLAWS.leaps)
  if (u.does !== 'warns' && u.does !== 'strikes' && share <= 0) return all
  const at = cabinNow(now.c, now.n, now.n.cabin), key = `actor:${u.actor}`
  return all.map((e) => {
    if (e.key !== key) return e
    const facing = exact.atan2(at.x - e.at.x, at.z - e.at.z)
    if (share <= 0) return tailed(e, facing, u, b) ?? { ...e, facing, clip: 'warn', clipTime: (b.tick - u.since) / TICK_HZ }
    const g = gripOf(u.grip), to = outOfCabin(at, { x: g.x + g.out.x * CLAWS.out, z: g.z + g.out.z * CLAWS.out }), s = share * share * (3 - 2 * share), y = Math.max(e.at.y, at.y + CABIN.side - CLAWS.under)
    return { ...e, at: v3(e.at.x + (to.x - e.at.x) * s, e.at.y + (y - e.at.y) * s, e.at.z + (to.z - e.at.z) * s), facing: exact.atan2(at.x - to.x, at.z - to.z), clip: 'leap', clipTime: 0.3 + 0.2 * share }
  })
}

/** One that strikes with its tail: as it rears it swings round, and back when the blow is over. Null: not that, or not now. */
function tailed(e: EntityView, facing: number, u: UnderChair, b: BreachState): EntityView | null {
  const into = u.does === 'strikes' ? (b.tick - u.since) / TICK_HZ : u.struck === undefined ? Infinity : UNDER.draws + (b.tick - u.struck) / TICK_HZ, back = into - UNDER.draws - CLAWS.stays
  if (back >= SWINGS) return null
  const round = Math.max(0, Math.min(1, back > 0 ? 1 - back / SWINGS : (into - UNDER.draws + SWINGS) / SWINGS))
  // Its own swing turns its body a quarter round and runs from its end to its beginning (looks/brochure/herbivores.ts).
  if (u.kind === 'stegosaurus') return { ...e, facing, clip: 'attack', clipTime: SWINGS * (1 - round) }
  return u.kind === 'diplodocus' ? { ...e, facing: facing + Math.PI * round * round * (3 - 2 * round), clip: 'walk', clipTime: b.tick / TICK_HZ } : null
}
/** Seconds a large one takes to swing its tail round. */
const SWINGS = 0.6

/** Its eyes, up at him while it knows of him; they go out as it loses him, before it goes. In place of whatever `all` has for it. */
export function underEyes(level: BreachLevel, b: BreachState, all: Glint[]): Glint[] {
  const u = liftNow(level, b)?.n.chair!.under
  if (u === undefined || u.does === 'comes' || u.does === 'gone' || b.player.up?.on !== 'cabin') return all
  const key = `actor:${u.actor}`, rest = all.filter((g) => g.key !== key)
  return u.does === 'looks' && u.knows < EYES_OUT ? rest : [...rest, { key, kind: u.does === 'looks' ? 'look' : 'marked' }]
}
/** Knowing less than this of him it looks elsewhere. */
const EYES_OUT = 0.12

/** The half minute it stands under him: its breath, quick as it knows him and long as it loses him, and twice something of it along the boards. */
function underMoments(level: BreachLevel, b: BreachState, n: CableNight, low: number): OpeningMoment[] {
  const u = n.chair!.under, a = u === undefined ? undefined : b.actors.find((x) => x.id === u.actor), out: OpeningMoment[] = []
  if (u === undefined || a === undefined || u.came === undefined || (u.does !== 'looks' && u.does !== 'warns')) return out
  const at = v3(a.at.x, Math.min(low - 0.4, groundAt(level, a.at) + BREATHES.high), a.at.z), came = (b.tick - u.came) / TICK_HZ
  // As it comes there it has breathed already (cableView.ts, `looks`); as it warns it growls.
  const every = u.knows < 0.25 ? BREATHES.every.calm : u.knows < 0.5 ? BREATHES.every.looks : BREATHES.every.sure, k = Math.floor(came / every)
  if (u.does === 'looks' && k > 0 && came - k * every < WARNING.momentWindow) out.push({ key: `lift:breath:${u.came}:${every}:${k}`, cue: { sound: 'animal.breath', at, volume: 0.65 + 0.5 * u.knows, by: u.kind } })
  for (const s of LEANS.at) if (came >= s && came - s < WARNING.momentWindow) out.push({ key: `lift:leans:${u.came}:${s}`, cue: { sound: 'lift.leans', at: v3(b.player.at.x, low, b.player.at.z), volume: 1, by: u.kind } })
  return out
}
/** Seconds from one breath to the next, and how high its head is, metres. */
const BREATHES = { every: { calm: 4.1, looks: 2.9, sure: 1.7 }, high: 1.6 } as const

/** The lamp in it, over the ground and under it. */
export function liftLamp(level: BreachLevel, b: BreachState): LampView[] {
  const now = liftNow(level, b)
  if (now === null || !now.n.chair!.lit) return []
  const { c, n, line } = now, { clip } = liftClip(n), pose = cabinNow(c, n, n.cabin), at = hung(pose, swayOf(clip, liftClock(n, b.tick)), HANDS.lamp.x, HANDS.lamp.y, HANDS.lamp.z)
  return [{ key: `lamp:own:cabin:${line}`, at: v3(at.x, pose.y, at.z), lightY: at.y, colour: 0xffd7a0, on: true, light: { power: 5, pool: 'torch' } }]
}

/** What goes on sounding of it, each grain once (OpeningMoment), over the ground and under it: its little wheels on the cable by how fast it runs, the wind up there, the chain it is let down by. */
export function liftMoments(level: BreachLevel, b: BreachState, seconds: number): OpeningMoment[] {
  const now = liftNow(level, b)
  if (now === null) return []
  const { c, n } = now, x = n.chair!, at = cabinNow(c, n, n.cabin), out: OpeningMoment[] = [], S = OWN_SOUND, mine = b.player.up?.on === 'cabin' && b.player.up.line === now.line
  if (x.does === 'gone' || distance(at, b.player.at) > HEARD) return []
  const beat = (every: number, key: string, cue: () => SoundCue): void => { const k = Math.floor(seconds / every); if (seconds - k * every < WARNING.momentWindow) out.push({ key: `lift:${key}:${k}`, cue: cue() }) }
  const over = v3(at.x, at.y + CABLE.hangM, at.z)
  if (n.speed > 0.3 && (x.does === 'goes' || x.does === 'held')) beat(S.lift.runs.every, 'runs', () => ({ sound: 'lift.runs', at: over, volume: mine ? 0.8 : 1, count: 1 + 4 * Math.min(1, n.speed / (c.lift.pace * CHAIR.slope.down)) }))
  if (x.does === 'lowers' || x.does === 'rises') beat(S.lift.lowers.every, 'lowers', () => ({ sound: 'lift.lowers', at: over, volume: 0.8 }))
  out.push(...underMoments(level, b, n, at.y))
  const high = b.player.underground !== null || !mine ? 0 : Math.max(0, Math.min(1, (at.y - groundAt(level, at) - 4) / 8))
  if (high > 0.2) beat(S.train.wind.every, 'wind', () => ({ sound: 'train.wind', at: null, volume: 0.35 + 0.65 * high }))
  return out
}
/** So far off it is heard, metres. */
const HEARD = 60

/** How bright the sky stands over the high land now, 0 to 1: a flicker, and then a full second of it (SKY.beats). */
export function skyLit(level: BreachLevel, b: BreachState): number {
  const sky = liftNow(level, b)?.n.chair!.sky
  return sky === undefined || underGround(level, b.player) ? 0 : boltAt((b.tick - sky) / TICK_HZ)
}
/** How bright one stroke of lightning stands, `t` seconds after it began. */
export const boltAt = (t: number, beats: typeof SKY.beats = SKY.beats): number => COMFORT.flash * beats.reduce((most, [at, how, holds, gone]) => Math.max(most, t < at || t >= at + gone ? 0 : t <= at + holds ? how : how * (1 - (t - at - holds) / (gone - holds))), 0)
/** How far he sees from the cabin (FirstPersonView.over): the haze goes back with his height, and by lightning the whole of the area is there. Null: he is not in it. */
export function liftSees(level: BreachLevel, b: BreachState): number | null {
  const now = liftNow(level, b), { up } = b.player
  if (now === null || up?.on !== 'cabin' || up.line !== now.line || b.player.underground !== null) return null
  const S = SKY.up, high = Math.max(0, Math.min(1, (up.at.y - groundAt(level, up.at) - S.from) / (S.to - S.from))), hazy = Math.min(1, Math.max(0, (overTheGround(level, b.player) - 2.4) / 4.6)), over = hazy + (S.over - 1) * high
  return over + (SKY.over - over) * skyLit(level, b)
}
/** Whether he is up so high in it that every lamp of the area that burns is a point of light to him. */
export const liftHigh = (level: BreachLevel, b: BreachState): boolean => (liftSees(level, b) ?? 0) > 1.25

/** The one lamp on the house over the shaft, which burns all night. */
export function shaftLamp(level: BreachLevel, b: BreachState): LampView | null {
  const now = liftNow(level, b)
  if (now === null) return null
  const { shaft: s } = now.c.lift, { x, y, z } = LIFT.shaft.lamp, [sin, cos] = [exact.sin(s.facing), exact.cos(s.facing)], at = { x: s.at.x + x * cos + z * sin, z: s.at.z - x * sin + z * cos }
  return { key: 'lamp:own:shaft', at: v3(at.x, s.y, at.z), lightY: s.y + y, colour: 0xffd7a0, on: true, light: { power: 5, pool: 'sodium' } }
}

/** Under the ground: the shaft over the hall, always; and the cabin with what is in it while it is down there. */
export function liftBelow(level: BreachLevel, b: BreachState, heads: number): EntityView[] {
  const now = liftNow(level, b)
  if (now === null) return []
  const { c, n, line } = now, { shaft } = c.lift, x = n.chair!, opens = -ROOM.floorDepthMetres - depthUnder(level, level.rooms![0]!) + LIFT.opens, long = shaft.y - opens
  const well = entity('lift:well', 'line.well', v3(shaft.at.x, shaft.y, shaft.at.z), { facing: shaft.facing, variant: Math.max(1, Math.round(long * 100)) })
  if (x.does !== 'lowers' && x.does !== 'there' && x.does !== 'rises') return [well]
  const pose = cabinNow(c, n, n.cabin), { clip } = liftClip(n), { ink } = c.line
  return [well, entity(`own:cabin:${line}:${n.cabin}`, 'line.cabin', v3(pose.x, pose.y, pose.z), { facing: pose.facing, clip, clipTime: liftClock(n, b.tick), variant: LIFT_CABIN + CABIN_KINDS.indexOf(c.line.cabin) * 64 + LINE_INKS.indexOf(ink.cabins) * 8 + LINE_INKS.indexOf(ink.lamps) }), ...liftEntities(level, b, heads)]
}

/** How far the grate over the hall's shaft stands open for it, seconds of its going down (looks/brochure/assets/prop.unasked.ts); null: it is shut, or as he has let it out himself. */
export function grateDown(level: BreachLevel, b: BreachState): number | null {
  const now = liftNow(level, b), x = now?.n.chair
  if (x === undefined || (x.does !== 'lowers' && x.does !== 'there' && x.does !== 'rises')) return null
  // Down before the cabin is at it, and up again behind it.
  const over = now!.c.lift.shaft.floor - x.drop - (-ROOM.floorDepthMetres - depthUnder(level, level.rooms![0]!) + LIFT.opens)
  return x.does === 'there' ? OPEN : Math.max(0, Math.min(OPEN, x.does === 'lowers' ? OPEN - (over - 1) * 0.6 : OPEN - (over + CABIN.roof) * 0.9))
}
/** Seconds after which its leaves hang straight down, and before anything comes to it. */
const OPEN = 1.4
