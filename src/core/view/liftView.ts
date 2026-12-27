/**
 * R402: the high land's own way to its hall in the night's frame (data/chair.ts, breach/chair.ts): what is worked in its cabin and the head it wears, hung from the cable as the cabin itself is (cableView.ts); the lamp in it; and
 * under the ground the shaft, the cabin in it, and the grate that goes down before it. What stands still of the line is the scene's (src/game/scene/cableway.ts).
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CableNight } from '../../contract/ownPark.ts'
import type { EntityView, LampView, OpeningMoment, SoundCue } from '../../contract/view.ts'
import { intoCabin, outOfCabin, swayOf, type Pose } from '../breach/cabin.ts'
import { deckGate } from '../breach/deckGate.ts'
import { cabinNow } from '../breach/cableways.ts'
import { isLift, type LiftLine } from '../breach/chair.ts'
import { depthUnder } from '../breach/roomPlace.ts'
import { overTheGround } from '../breach/aloft.ts'
import { CHAIR, CHAIR_HANDS as HANDS, LIFT, SKY, UNDER } from '../data/chair.ts'
import { CABIN_KINDS, LINE_INKS } from '../data/gondola.ts'
import { WARNING } from '../data/look.ts'
import { CABIN, CABLE } from '../data/ownNight.ts'
import { OWN_SOUND } from '../data/ownSound.ts'
import { ROOM } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { distance } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { COMFORT } from './comfort.ts'
import { entity, v3 } from './parkPlan.ts'

/** From here on a cabin's variant is that of the one that goes to the hall: its lamp hangs before him (looks/brochure/gondola/night.ts). */
export const LIFT_CABIN = 256
/** The brake's lever: how far it leans back while it holds and forward when it is off, radians; its axle under the hand; the crank's turns to the whole of its winding. */
const BRAKE = { on: -0.42, off: 0.5, axle: 0.6 } as const, CRANK_TURNS = 5
/** The head it wears: before its front, so large, and so low that he looks out over it (seen on the page: a frill stood in the middle of everything). */
const HEAD = { out: 0.3, low: -0.75, scale: 0.66 } as const

export interface LiftNow { readonly line: number; readonly c: LiftLine; readonly n: CableNight }
/** The line of this night that is the high land's way, and how it is with it now. */
export function liftNow(level: Pick<BreachLevel, 'own'>, b: Pick<BreachState, 'cables'>): LiftNow | null {
  const line = level.own?.lines?.findIndex(isLift) ?? -1
  return line < 0 || b.cables === undefined ? null : { line, c: level.own!.lines![line] as LiftLine, n: b.cables[line]! }
}
/** What its cabin does to the eye, and since when. */
export const liftClip = (n: CableNight): { readonly clip: 'on' | 'open' | 'dead' | 'hold'; readonly since: boolean } => {
  switch (n.chair!.does) {
    case 'stands': case 'there': return { clip: 'open', since: true }
    case 'hangs': case 'held': return { clip: 'hold', since: true }
    case 'goes': return { clip: 'on', since: false }
    default: return { clip: 'dead', since: false }
  }
}

/** A place of its frame as it hangs now, leaning with it. */
function hung(pose: Pose, sway: { readonly across: number; readonly along: number }, x: number, y: number, z: number) {
  // About the grip over it: across, what is over the floor goes one way; along, the other.
  const down = CABLE.hangM - y, p = outOfCabin(pose, { x: x + exact.sin(sway.across) * down, z: z - exact.sin(sway.along) * down })
  return v3(p.x, pose.y + y, p.z)
}

/** What of it moves: its fittings, the lever and the crank as his hand has them, the head on its front. */
export function liftEntities(level: BreachLevel, b: BreachState, heads: number): EntityView[] {
  const now = liftNow(level, b)
  if (now === null) return []
  const { c, n, line } = now, x = n.chair!, pose = cabinNow(c, n, n.cabin), { clip, since } = liftClip(n), clipTime = since ? ((b.tick as number) - (x.since as number)) / TICK_HZ : b.tick / TICK_HZ, sway = swayOf(clip, clipTime)
  const pull = x.does === 'stands' ? Math.min(1, (x.pull ?? 0) / CHAIR.pull) : x.does === 'goes' ? 1 : 0, out = [
    entity(`own:works:${line}`, 'line.works', v3(pose.x, pose.y, pose.z), { facing: pose.facing, variant: x.lit ? 1 : 0, clip, clipTime }),
    entity(`own:brakeLever:${line}`, 'line.handle', hung(pose, sway, HANDS.brake.x, HANDS.brake.y - BRAKE.axle, HANDS.brake.z), { facing: pose.facing, variant: 0, clip: 'hold', clipTime: BRAKE.on + (BRAKE.off - BRAKE.on) * pull }),
    entity(`own:crank:${line}`, 'line.handle', hung(pose, sway, HANDS.crank.x, HANDS.crank.y, HANDS.crank.z), { facing: pose.facing + Math.PI, variant: 1, clip: 'hold', clipTime: (x.wound ?? 0) * CRANK_TURNS * 2 * Math.PI }),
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
  const at = intoCabin(pose, a.at), me = intoCabin(pose, b.player.at), side = at.x >= 0 ? 1 : -1, up = Math.min(1, from / CLAWS.up) - Math.max(0, (from - CLAWS.up - CLAWS.stays * 0.6) / (CLAWS.stays * 0.4))
  const p = hung(pose, sway, side * (CABIN.half.x - CABIN.wall / 2), CABIN.side + 0.05 - (1 - up) * 0.7, Math.max(-0.9, Math.min(0.9, me.z)))
  return [entity(`own:claws:${now.line}`, 'line.claws', p, { facing: pose.facing - side * (Math.PI / 2), variant: u.kind === 'velociraptor' ? 0 : u.kind === 'dilophosaurus' ? 1 : 2 })]
}
const CLAWS = { up: 0.22, stays: 0.75 } as const

/** What is under it as it warns and rears: its head up at him, in its warning, for as long as that lasts. */
export function underSeen(level: BreachLevel, b: BreachState, all: EntityView[]): EntityView[] {
  const now = liftNow(level, b), u = now?.n.chair!.under
  if (now === null || u === undefined || (u.does !== 'warns' && u.does !== 'strikes')) return all
  const at = cabinNow(now.c, now.n, now.n.cabin), key = `actor:${u.actor}`
  return all.map((e) => (e.key !== key ? e : { ...e, facing: exact.atan2(at.x - e.at.x, at.z - e.at.z), clip: 'warn', clipTime: (b.tick - u.since) / TICK_HZ }))
}

/** The lamp in it, over the ground and under it. */
export function liftLamp(level: BreachLevel, b: BreachState): LampView[] {
  const now = liftNow(level, b)
  if (now === null || !now.n.chair!.lit) return []
  const { c, n, line } = now, { clip, since } = liftClip(n), pose = cabinNow(c, n, n.cabin), at = hung(pose, swayOf(clip, since ? ((b.tick as number) - (n.chair!.since as number)) / TICK_HZ : b.tick / TICK_HZ), HANDS.lamp.x, HANDS.lamp.y, HANDS.lamp.z)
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
  const high = b.player.underground !== null || !mine ? 0 : Math.max(0, Math.min(1, (at.y - groundAt(level, at) - 4) / 8))
  if (high > 0.2) beat(S.train.wind.every, 'wind', () => ({ sound: 'train.wind', at: null, volume: 0.35 + 0.65 * high }))
  return out
}
/** So far off it is heard, metres. */
const HEARD = 60

/** How bright the sky stands over the high land now, 0 to 1: a flicker, and then a full second of it (SKY.beats). */
export function skyLit(level: BreachLevel, b: BreachState): number {
  const sky = liftNow(level, b)?.n.chair!.sky
  if (sky === undefined || b.player.underground !== null) return 0
  const t = (b.tick - sky) / TICK_HZ
  return COMFORT.flash * SKY.beats.reduce((most, [at, how, holds, gone]) => Math.max(most, t < at || t >= at + gone ? 0 : t <= at + holds ? how : how * (1 - (t - at - holds) / (gone - holds))), 0)
}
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
  const pose = cabinNow(c, n, n.cabin), { clip, since } = liftClip(n), { ink } = c.line
  return [well, entity(`own:cabin:${line}:${n.cabin}`, 'line.cabin', v3(pose.x, pose.y, pose.z), { facing: pose.facing, clip, clipTime: since ? ((b.tick as number) - (x.since as number)) / TICK_HZ : b.tick / TICK_HZ, variant: LIFT_CABIN + CABIN_KINDS.indexOf(c.line.cabin) * 64 + LINE_INKS.indexOf(ink.cabins) * 8 + LINE_INKS.indexOf(ink.lamps) }), ...liftEntities(level, b, heads)]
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
