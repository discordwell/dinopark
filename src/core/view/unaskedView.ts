/** R389: what is seen and heard of the one thing of an area he can do for an animal unasked (breach/unasked.ts, data/unasked.ts), as he does it and afterwards. */
import type { BreachState } from '../../contract/breach.ts'
import type { Unasked, UnaskedNight } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import type { EntityView, OpeningMoment, SoundCue, Vec3 } from '../../contract/view.ts'
import type { WorldReach } from '../../contract/ownHands.ts'
import { manNear } from '../breach/hits.ts'
import { pipeIn } from '../breach/knocker.ts'
import { ahead } from '../breach/unaskedAt.ts'
import { depthUnder, zoneBelow } from '../breach/roomPlace.ts'
import { heldFor, nothingAtAll } from '../breach/silences.ts'
import { STIRS } from '../data/silences.ts'
import { grateDown } from './liftView.ts'
import { CALL as C, KNOCKER as K, UNASKED as U } from '../data/unasked.ts'
import { TICK_HZ } from '../data/scale.ts'
import { alongTunnel } from '../breach/tunnelHappens.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { groundAt } from '../ground/world.ts'
import { inATunnel } from '../breach/aloft.ts'
import { floorBelow } from '../land/place/below.ts'
import { entity, v3 } from './parkPlan.ts'
import { FLOOR_Y } from './roomPieces.ts'

/** World y of the floor of a zone's rooms: one that lies deeper than the rest is drawn there, and what stands in it gives that height itself (landView.ts OWN_HEIGHT). */
const floorUnder = (level: BreachLevel, room: ZoneRoom): number => FLOOR_Y - depthUnder(level, room)
/** World y of what it stands on. */
const floorOf = (level: BreachLevel, u: Unasked): number => (u.zone === undefined ? groundAt(level, u.at) : floorUnder(level, level.rooms![u.zone]!))
const since = (b: Pick<BreachState, 'tick'>, n: UnaskedNight): number | null => (n.done === undefined ? null : (b.tick - n.done) / TICK_HZ)

/** Where his hand has it, and how far it is. */
export function unaskedReach(level: BreachLevel, b: BreachState): WorldReach {
  const u = level.unasked!, share = b.unasked?.share ?? 0, y = floorOf(level, u) + u.high, done = b.useHeld ? share : null
  if (u.what === 'sling') {
    // Round with the winch's handle, a turn for each tenth of it.
    const a = 2 * Math.PI * 9 * share, way = ahead(u.facing), right = { x: ahead(u.facing).z, z: -ahead(u.facing).x }
    return { grip: 'crank', across: v3(way.x, 0, way.z), half: 0.0225, at: v3(u.at.x + right.x * 0.16 * exact.sin(a), y + 0.16 * exact.cos(a), u.at.z + right.z * 0.16 * exact.sin(a)), done, strain: b.useHeld ? 0.35 : 0 }
  }
  return { grip: 'lever', at: v3(u.at.x, y, u.at.z), done, strain: b.useHeld ? 0.8 : 0 }
}

/** The bay's patient as he lets it down, and after (keeper.bay's clips `hold` and `on`); null: it is not the landing's room, or he has not touched it. */
export function slingNow(level: Pick<BreachLevel, 'unasked'>, b: Pick<BreachState, 'unasked' | 'tick'>, zone: number): Pick<EntityView, 'clip' | 'clipTime'> | null {
  const u = level.unasked, n = b.unasked
  if (u?.what !== 'sling' || u.zone !== zone || n === undefined || (n.share === 0 && n.done === undefined)) return null
  const t = since(b, n)
  return t === null ? { clip: 'hold', clipTime: n.share } : { clip: 'on', clipTime: t }
}

/** Where his hand goes on the pipe, in the world. */
export const pipeHand = (level: BreachLevel, b: BreachState, at: Vec3): Vec3 => v3(at.x, floorUnder(level, zoneBelow(level, b.player)!) + at.y, at.z)
/** The floor a pipe stands on: of his own tunnel, or of the hall he is in or its passage. */
const floorOfPipe = (level: BreachLevel, b: BreachState, p: NonNullable<ReturnType<typeof pipeIn>>): number => p.floor ?? floorUnder(level, zoneBelow(level, b.player)!)
/** R389, 357: the pipe in the tunnel he is in, from the first; and what comes out of it once he has knocked. */
export function pipeEntities(level: BreachLevel, b: BreachState): EntityView[] {
  const p = pipeIn(level, b), man = b.pipe === undefined ? manNear(level, b) : b.pipe.away === true ? undefined : (b.pipe.by ?? undefined)
  // His lamp is by it from the last of the knocks on in a tunnel, where he was behind him; in a hall, from the first.
  const lamp = p !== null && man !== undefined && (p.hall || (p.since !== null && p.since >= K.lamp))
  return p === null ? [] : [entity('unasked:pipe', 'prop.unasked', v3(p.at.x, floorOfPipe(level, b, p), p.at.z), { facing: exact.atan2(p.front.x, p.front.z), variant: lamp ? 5 : 4, clip: 'hold', clipTime: 0 })]
}
export function pipeMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  const k = b.pipe, p = pipeIn(level, b)
  if (p === null) return []
  // A hall's: the three knocks themselves.
  if (k === undefined) return !p.hall || p.since === null ? [] : [0, 3.6, 7.4].flatMap((when, i) => (p.since! >= when && p.since! < when + 0.4 ? [{ key: `unasked:pipe:knocks:${i}`, cue: { sound: 'way.knock' as const, at: v3(p.at.x, floorOfPipe(level, b, p) + K.high, p.at.z), volume: 1 } }] : []))
  if (k.away === true || distance(p.at, b.player.at) > 20) return []
  const t = (b.tick - k.at) / TICK_HZ, at = v3(p.at.x, floorOfPipe(level, b, p) + K.high, p.at.z), out: OpeningMoment[] = []
  const once = (name: string, when: number, sound: SoundCue['sound'], volume: number): void => { if (t >= when && t < when + 0.4) out.push({ key: `unasked:pipe:${name}`, cue: { sound, at, volume } }) }
  once('he', 0.05, 'way.knock', 0.8)
  // 646: nobody of his is left to say who it is, and one knock comes back, late, and no more.
  if (k.by === null) once('late', K.late, 'way.tap', 0.7)
  else once('answers', K.answers, 'way.knock', 0.9)
  return out
}

/** R389, 392, 625: what he hears with the piece of a telephone at his ear (breach/phone.ts); the man's own line is the rules' (`manHeard`), and where there is none the breath is in his ear, and nowhere in the tunnel. */
export function callMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  const c = b.call
  if (c === undefined || distance(c.place, b.player.at) > C.away) return []
  const t = (b.tick - c.at) / TICK_HZ, foot = b.player.underground === null ? (inATunnel(level, b.player) ? floorBelow(level.land?.below, c.place.x, c.place.z) : undefined) ?? groundAt(level, c.place) : floorUnder(level, zoneBelow(level, b.player)!), at = v3(c.place.x, foot + 1.45, c.place.z), out: OpeningMoment[] = []
  const once = (name: string, when: number, sound: SoundCue['sound'], volume: number, from: SoundCue['at'] = at): void => { if (t >= when && t < when + 0.4) out.push({ key: `unasked:call:${name}`, cue: { sound, at: from, volume } }) }
  once('lifted', 0, 'lamp.on', 0.8)
  if (c.who !== null) {
    once('hum', C.hum, 'still.telephone', 0.4)
    once('down', C.ends, 'station.dead', 0.5)
    return out
  }
  const N = C.nobody, purrs = Math.max(0, Math.floor((t - N.purrs) / N.every))
  once('breathes', N.breathes, 'way.breath', 1, null)
  once('clicks', N.clicks, 'station.dead', 0.5)
  once(`purrs:${purrs}`, N.purrs + purrs * N.every, 'still.telephone', 0.4)
  return out
}

const smooth = (x: number): number => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }

/** Where the one from under the net is, `t` seconds after it was freed: on its feet, then up over his head, once round over the gorge and out; null: gone. */
function flight(u: Unasked, t: number | null): { readonly at: { readonly x: number; readonly z: number }; readonly up: number; readonly facing: number } | null {
  const N = U.net, front = ahead(u.facing), foot = add(u.at, scale(front, -N.hand.out)), s = t === null ? 0 : t - N.leaps
  if (s <= 0) return { at: foot, up: 0, facing: u.facing }
  if (t! > N.gone) return null
  // Forward over him first, and into the round from there.
  const on = Math.min(s, 1.6), ahead_ = add(foot, scale(front, 1.2 * on * on + 1.4 * on)), a = Math.max(0, s - 1.6) * N.turns, round = Math.min(a, 2 * Math.PI), left = { x: front.z, z: -front.x }
  const p = add(ahead_, add(scale(front, N.round * exact.sin(round)), scale(left, N.round * (1 - exact.cos(round))))), away = Math.max(0, a - 2 * Math.PI) / N.turns
  return { at: add(p, scale(front, away * 11)), up: N.climbs * s, facing: u.facing + round }
}

/** The one out of the sack: down on the floor, its look at him, off to the mouth of the tunnel that is farthest from him as it goes, there a look back, and away down it; null: not out yet, or gone. */
function sackRuns(level: BreachLevel, u: Unasked, b: BreachState, t: number | null): { readonly at: Vec2; readonly up: number; readonly facing: number; readonly runs: boolean } | null {
  const S = U.sack
  if (t === null || t < S.drops) return null
  const from = add(u.at, scale(ahead(u.facing), 0.25)), to = (p: Vec2, q: Vec2): number => exact.atan2(q.x - p.x, q.z - p.z), room = level.rooms![u.zone!]!
  if (t < S.runs) return { at: from, up: 0.9 * (1 - smooth((t - S.drops) / 0.4)), facing: t < S.looks ? u.facing : to(from, b.player.at), runs: false }
  const mouths = room.ways.map((h) => ({ h, at: alongTunnel(h, 0).at })), way = mouths.reduce((x, y) => (distance(y.at, from) > distance(x.at, from) ? y : x)), long = distance(from, way.at), there = long / S.pace, s = t - S.runs
  if (s < there) return { at: add(from, scale({ x: way.at.x - from.x, z: way.at.z - from.z }, s / there)), up: 0, facing: to(from, way.at), runs: true }
  if (s < there + S.back) return { at: way.at, up: 0, facing: to(way.at, b.player.at), runs: false }
  const in_ = (s - there - S.back) * S.pace
  if (in_ > S.in) return null
  const on = alongTunnel(way.h, in_)
  return { at: on.at, up: 0, facing: exact.atan2(on.dir.x, on.dir.z), runs: true }
}

/**
 * Whether he is too far off for anything of it to be seen or heard: from where it was, and from whoever goes with him since. (2026-12-27, playtest far-9, 5000 to 5028: sixty metres from its tree the chick at his heel was
 * drawn no more. He went back for it with the lamp: "nothing, no peep. It hurt". It stood a step and a half from him.)
 */
const tooFar = (u: Unasked, b: BreachState): boolean => distance(u.at, b.player.at) > 60 && (b.unasked?.small === undefined || distance(b.unasked.small.at, b.player.at) > 60)

/** What of it stands by itself: the hollow with its board, and who comes out of it. */
/**
 * 584 (playtest far-11, 2026-12-27, of the young plated one between the benches: "it SLEPT THROUGH a hand siren at 12 m: that I do not believe"): as the terminal of its hall goes dumb, whoever lies there is up out of its sleep
 * and looks about for what has stopped, and lies down again, as the one in the first hall's slings does (data/silences.ts STIRS). Seconds since it is up; null: it lies. No harm in it.
 */
function wakened(b: BreachState, u: Unasked): number | null {
  const n = u.zone === undefined ? undefined : b.rooms?.zones[u.zone], note = n === undefined ? null : heldFor(n, b.tick)
  return note === null || note < STIRS.up[0] || note > STIRS.down[1] ? null : note - STIRS.up[0]
}

export function unaskedEntities(level: BreachLevel, b: BreachState): EntityView[] {
  const u = level.unasked
  if (u === undefined || u.what === 'sling' || tooFar(u, b)) return []
  const n: UnaskedNight = b.unasked ?? { share: 0 }, t = since(b, n), foot = floorOf(level, u), seconds = b.tick / TICK_HZ
  if (u.what === 'hollow') {
    const out = ahead(u.facing), back = add(u.at, scale(out, -U.hollow.hand.out)), H = U.hollow
    const all = [entity('unasked:hollow', 'prop.unasked', v3(back.x, foot, back.z), { facing: u.facing, variant: 0, ...(t === null ? { clip: 'hold' as const, clipTime: n.share } : { clip: 'on' as const, clipTime: t }) })]
    if (t === null || t < H.looks) return all
    const it = n.small
    if (it !== undefined) {
      const clip = it.walks ? ('run' as const) : ('idle' as const)
      return [...all, entity('unasked:chick', 'animal.gallimimus', v3(it.at.x, foot, it.at.z), { facing: it.facing, scale: U.chick.scale, clip, clipTime: seconds * (it.walks ? 1.7 : 1) })]
    }
    // It looks out, this way and that; and down it comes, in one leap that is too big for it.
    const leaps = smooth((t - H.down) / 0.45), up = exact.sin(Math.PI * Math.min(1, Math.max(0, (t - H.down) / 0.45))) * 0.22, from = -0.22 + 0.2 * smooth((t - H.looks) / 0.5), at = add(back, scale(out, from + (H.hand.out + H.foot - from) * leaps))
    return [...all, entity('unasked:chick', 'animal.gallimimus', v3(at.x, foot + (H.hand.high - 0.33) * (1 - leaps) + up, at.z), { facing: u.facing + (leaps > 0 ? 0 : 0.7 * exact.sin((t - H.looks) * 3.1)), scale: U.chick.scale, clip: 'idle', clipTime: seconds })]
  }
  const front = ahead(u.facing), done = t === null ? { clip: 'hold' as const, clipTime: n.share } : { clip: 'on' as const, clipTime: t }
  if (u.what === 'coat') {
    const C = U.coat, at = add(u.at, scale(front, -C.hand.out)), side = { x: front.z, z: -front.x }, cold = t === null ? 1 : 1 - smooth(t / C.still)
    // It shivers in fits; warm, it lifts its head and looks, and puts it down.
    const fit = 0.35 + 0.65 * Math.max(0, exact.sin(seconds * 1.1)), off = C.shivers * cold * fit * exact.sin(seconds * C.hz * 2 * Math.PI), p = add(at, scale(side, off)), looks = t !== null && t > C.looks && t < C.down, up = wakened(b, u)
    return [
      entity('unasked:coat', 'prop.unasked', v3(at.x, foot, at.z), { facing: u.facing, variant: 6, ...done }),
      entity('unasked:cold', 'animal.stegosaurus', v3(p.x, foot, p.z), { facing: u.facing + Math.PI / 2 + (up === null ? 0 : 0.35 * exact.sin(up * 1.3)), scale: C.scale, clip: looks || up !== null ? 'idle' : 'stunned', clipTime: looks ? t : (up ?? 60) }),
    ]
  }
  if (u.what === 'grate') {
    // R402: before the cabin that comes down the shaft its leaves go down by themselves, and up again behind it.
    const at = add(u.at, scale(front, -U.grate.hand.out)), lets = t === null ? grateDown(level, b) : null
    return [entity('unasked:grate', 'prop.unasked', v3(at.x, foot, at.z), { facing: u.facing, variant: 7, ...(lets === null ? done : { clip: 'on' as const, clipTime: lets }) })]
  }
  if (u.what === 'sack') {
    const S = U.sack, at = add(u.at, scale(front, -S.hand.out)), k = seconds % S.stirs, stirs = t === null ? 0.5 * Math.max(0, 1 - k) * exact.sin(k * 31) : 0
    const it = sackRuns(level, u, b, t)
    return [entity('unasked:sack', 'prop.unasked', v3(at.x, foot, at.z), { facing: u.facing + stirs, variant: 8, ...done }), ...(it === null ? [] : [entity('unasked:thief', 'animal.compy', v3(it.at.x, foot + it.up, it.at.z), { facing: it.facing, scale: S.scale, clip: it.runs ? 'run' : 'idle', clipTime: seconds })])]
  }
  if (u.what === 'net') {
    const at = add(u.at, scale(front, -U.net.hand.out))
    const net = entity('unasked:net', 'prop.unasked', v3(at.x, foot, at.z), { facing: u.facing, variant: 1, ...(t === null ? { clip: 'hold' as const, clipTime: n.share } : { clip: 'on' as const, clipTime: t }) })
    const its = flight(u, t)
    return its === null ? [net] : [net, entity('unasked:flyer', 'prop.unasked', v3(its.at.x, foot + its.up, its.at.z), { facing: its.facing, variant: 2, ...(t === null ? { clip: 'hold' as const, clipTime: seconds } : { clip: 'on' as const, clipTime: t }) })]
  }
  if (u.what === 'crate') {
    const C = U.crate, at = add(u.at, scale(front, -C.hand.out)), it = n.small
    // Something moves in it now and then, and it stirs.
    const crate = entity('unasked:crate', 'prop.unasked', v3(at.x, foot, at.z), { facing: u.facing, variant: 3, ...(t === null ? { clip: 'hold' as const, clipTime: n.share } : { clip: 'on' as const, clipTime: t }) })
    if (t === null || t < C.steps || it?.gone !== undefined) return [crate]
    if (it !== undefined) return [crate, entity('unasked:runner', 'animal.gallimimus', v3(it.at.x, groundAt(level, it.at), it.at.z), { facing: it.facing, scale: C.scale, clip: it.walks ? 'run' : 'idle', clipTime: seconds })]
    // Out of its door, a step at a time, and there it stands and looks at him.
    const out = smooth((t - C.steps) / 1.7), p = add(at, scale(front, C.hand.out * out + 0.1)), you = b.player.at, turns = smooth((t - C.steps - 1.7) / 0.6), to = exact.atan2(you.x - p.x, you.z - p.z), off = exact.atan2(exact.sin(to - u.facing), exact.cos(to - u.facing))
    return [crate, entity('unasked:runner', 'animal.gallimimus', v3(p.x, groundAt(level, p) + 0.12 * (1 - out), p.z), { facing: u.facing + off * turns, scale: C.scale, clip: out < 1 ? 'walk' : 'idle', clipTime: seconds })]
  }
  return []
}

/** What is heard of it. `within`: he is near enough to. */
export function unaskedMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  const u = level.unasked
  if (u === undefined || tooFar(u, b)) return []
  if (u.zone !== undefined && b.player.underground === null) return []
  const n: UnaskedNight = b.unasked ?? { share: 0 }, t = since(b, n), foot = floorOf(level, u), out: OpeningMoment[] = [], hand = v3(u.at.x, foot + u.high, u.at.z)
  const say = (name: string, sound: SoundCue['sound'], at: Vec3, volume: number, more: Partial<SoundCue> = {}): void => void out.push({ key: `unasked:${name}`, cue: { sound, at, volume, ...more } })
  /** Once, as its second comes. */
  const once = (name: string, at: number, sound: SoundCue['sound'], where: Vec3, volume: number, more: Partial<SoundCue> = {}): void => { if (t !== null && t >= at && t < at + 0.4) say(name, sound, where, volume, more) }
  const every = (name: string, from: number, period: number, sound: SoundCue['sound'], where: Vec3, volume: number, more: Partial<SoundCue> = {}): void => { if (t !== null && t >= from) { const k = Math.floor((t - from) / period); if (t - from - k * period < 0.4) say(`${name}:${k}`, sound, where, volume, more) } }
  if (u.what === 'sling') {
    const S = U.sling, back = add(u.at, scale(ahead(u.facing), -2)), it = v3(back.x + ahead(u.facing).z * 2.4, foot + 1, back.z - ahead(u.facing).x * 2.4), young = { by: 'triceratops', cents: 700 } as const
    if (t === null) { const k = Math.floor(n.share * 12); if (n.share > 0) say(`winch:${k}`, 'hatch.ratchet', hand, 0.8); return out }
    once('down', 0.05, 'hall.give', it, 0.7)
    once('sighs', S.wakes, 'animal.breath', it, 0.8, young)
    for (const [i, s] of [3.3, 4.1, 4.9, 5.7].entries()) once(`foot:${i}`, s, 'animal.step', it, 0.35, young)
    once('there', S.there, 'animal.snort', it, 0.8, young)
    if (t < S.lies) every('breath', S.there + 4, 6.5, 'animal.breath', it, 0.5, young)
    else every('sleeps', S.lain, 5, 'animal.sleep', it, 0.5, young)
    return out
  }
  if (u.what === 'hollow') {
    // Three small knocks, a rest, and again; nearer to it they stop for a little, as who knocks listens.
    if (t === null) {
      const seconds = b.tick / TICK_HZ, k = Math.floor(seconds / 5.6)
      if (n.share === 0 && seconds - k * 5.6 < 0.4) say(`taps:${k}`, 'hall.tap', hand, 1.1)
      if (n.share > 0) say(`pulls:${Math.floor(n.share * 3)}`, 'hall.give', hand, 0.8)
      return out
    }
    once('off', 0, 'crank.torn', hand, 0.6)
    const it = n.small === undefined ? hand : v3(n.small.at.x, foot + 0.4, n.small.at.z)
    once('peeps', U.hollow.looks + 0.3, 'hall.peep', it, 0.7)
    // Left behind, or at the foot of the ladder he goes up, it calls for him.
    // In the silence after the wires it is silent as everything is.
    if (nothingAtAll(level, b)) return out
    if (n.small !== undefined && (distance(n.small.at, b.player.at) > U.chick.lost || b.rooms?.move?.kind === 'up')) every('calls', U.hollow.goes, U.chick.calls, 'hall.peep', it, 1)
    else every('talks', U.hollow.goes + 2, 9, 'hall.peep', it, 0.35)
  }
  const seconds = b.tick / TICK_HZ, now = (name: string, period: number, sound: SoundCue['sound'], volume: number, more: Partial<SoundCue> = {}): void => { const k = Math.floor(seconds / period); if (seconds - k * period < 0.4) say(`${name}:${k}`, sound, hand, volume, more) }
  if (u.what === 'coat') {
    const C = U.coat, low = v3(hand.x, foot + 0.3, hand.z), young = { by: 'stegosaurus', cents: 800 } as const, up = wakened(b, u)
    if (up !== null && up < 0.4) say('wakes', 'animal.snort', low, 0.7, young)
    if (up !== null && up > STIRS.down[0] - STIRS.up[0] && up < STIRS.down[0] - STIRS.up[0] + 0.4) say('sinks', 'animal.breath', low, 0.6, young)
    if (t === null) { if (n.share === 0) now('shivers', 3.7, 'animal.breath', 0.5, young); else say(`cloth:${Math.floor(n.share * 3)}`, 'aid.wind', hand, 0.35); return out }
    once('sighs', C.still, 'animal.breath', low, 0.8, young)
    once('looks', C.looks + 0.6, 'animal.snort', low, 0.45, young)
    every('sleeps', C.down + 2, 5.5, 'animal.sleep', low, 0.45, young)
  }
  if (u.what === 'grate') {
    const G = U.grate, front = ahead(u.facing), mid = add(u.at, scale(front, -G.hand.out)), head = v3(mid.x, foot + 1.3, mid.z), over = v3(mid.x, foot + 7.4, mid.z), big = { by: 'diplodocus' } as const
    if (t === null) { if (n.share > 0) say(`chain:${Math.floor(n.share * 14)}`, 'hatch.ratchet', over, 0.7); return out }
    once('falls', 0.1, 'gate.falls', over, 0.6)
    once('over', G.over, 'animal.step', over, 1, big)
    once('leans', G.over + 1.3, 'animal.step', over, 1, big)
    once('smells', G.there - 0.6, 'animal.sniff', head, 0.9, big)
    if (t < G.goes && !(t > G.looks && t < G.drinks)) every('drinks', G.there + 0.6, 2.3, 'still.tap', head, 0.9)
    once('sees', G.looks + 1, 'animal.breath', head, 1, big)
    once('goes', G.goes + 0.6, 'animal.breath', over, 0.8, big)
    once('away', G.gone, 'animal.step', over, 1, big)
  }
  if (u.what === 'sack') {
    const S = U.sack, its = sackRuns(level, u, b, t), it = its === null ? hand : v3(its.at.x, foot + 0.3, its.at.z), thief = { by: 'compy' } as const
    if (t === null) { if (n.share === 0) now('stirs', S.stirs, 'hall.hooks', 0.6); else say(`knot:${Math.floor(n.share * 4)}`, 'hall.give', hand, 0.5); return out }
    once('drops', S.drops + 0.35, 'animal.step', it, 0.4, thief)
    if (its !== null) { once('scolds', S.looks + 0.5, 'animal.call', it, 0.8, thief); once('scolds2', S.looks + 1.4, 'animal.call', it, 0.8, thief); if (its.runs) every('feet', S.runs, 1.1, 'way.scurry', it, 0.7) }
  }
  if (u.what === 'net') {
    const its = flight(u, t), it = its === null ? null : v3(its.at.x, foot + its.up + 1, its.at.z)
    // A wing that cannot open beats on the stones, heard over the floor of the gorge before it is seen.
    if (t === null) { if (n.share === 0) now('beats', 7.3, 'hall.wing', 1); else say(`cords:${Math.floor(n.share * 7)}`, 'hall.give', hand, 0.6); return out }
    if (it === null) return out
    once('shakes', 0.2, 'hall.wing', it, 0.9)
    once('leaps', U.net.leaps, 'over.wings', it, 1)
    once('cries', U.net.leaps + 2.4, 'over.answer', it, 1)
    if (t < U.net.gone) every('wings', U.net.leaps + 0.6, 1.7, 'hall.wing', it, 0.8)
  }
  if (u.what === 'crate') {
    const it = n.small === undefined ? hand : v3(n.small.at.x, foot + 0.8, n.small.at.z), young = { by: 'gallimimus', cents: 500 } as const
    if (t === null) { if (n.share === 0) now('scratches', 4.7, 'gate.claws', 0.5); else say(`bar:${Math.floor(n.share * 3)}`, 'hall.give', hand, 0.8); return out }
    once('falls', 0.1, 'gate.falls', hand, 0.6)
    once('chirps', U.crate.steps + 2.2, 'animal.call', it, 0.6, young)
    // Where it waits it looks back at him, and says so once in a while.
    if (n.small !== undefined && n.small.gone === undefined && !n.small.walks) every('waits', U.crate.goes, 4.3, 'animal.call', it, 0.4, young)
    if (n.small?.gone !== undefined && b.tick - n.small.gone < 0.4 * TICK_HZ) say('far', 'animal.call', it, 0.8, young)
  }
  return out
}
