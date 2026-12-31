/** R384: the keepers' trolley and its rails as they are seen and heard (src/core/breach/trolley.ts). */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { TrolleyNight, HallWay, ZoneRoom } from '../../contract/room.ts'
import type { EntityView, FirstPersonView, OpeningMoment, SoundCue, Vec3 } from '../../contract/view.ts'
import { cornerOf, railAt, railed, railSpan, ridden, trolleyOf } from '../breach/rails.ts'
import { depthUnder, wayOf, zoneBelow } from '../breach/roomPlace.ts'
import { ofFull } from '../breach/trolley.ts'
import { alongTunnel } from '../breach/tunnelHappens.ts'
import { ROOM } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { numberOf, TROLLEY as T, TROLLEY_BODY as BODY } from '../data/trolley.ts'
import * as exact from '../geom/exactMath.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { entity, v3 } from './parkPlan.ts'

const FLOOR_Y = -ROOM.floorDepthMetres
/** The pieces of keeper.rails. */
const PIECE = { straight: 0, bend: 1, stop: 2, sacks: 3, counts: 4 } as const
/** The trolley's lantern (keeper.handcar): turned low as it stands, out, and burning up before him who rides. */
export const LANTERN = { low: 0, out: 1, bright: 2 } as const
const spanAlong = (dir: Vec2): number => exact.atan2(-dir.z, dir.x)
const back = (d: Vec2): Vec2 => ({ x: -d.x, z: -d.z })
const ago = (b: Pick<BreachState, 'tick'>, t: number): number => (b.tick - t) / TICK_HZ

/** The rails of a tunnel, whole, laid as its bays are. */
export function railPieces(room: ZoneRoom, h: HallWay, key: string): EntityView[] {
  if (!railed(room, h)) return []
  const out: EntityView[] = [], c = cornerOf(h), ends = railSpan(h)
  const lay = (name: string, p: Vec2, dir: Vec2, variant: number, length: number | null = null): void => void out.push(entity(`${key}:rails:${name}`, 'keeper.rails', v3(p.x, FLOOR_Y, p.z), { facing: spanAlong(dir), variant, ...(length === null ? {} : { length }) }))
  const runs: readonly (readonly [number, number])[] = c === null ? [ends] : [[ends[0], c.metres - c.radius], [c.metres + c.radius, ends[1]]]
  runs.forEach(([from, to], k) => {
    const n = Math.max(1, Math.round((to - from) / 4)), bay = (to - from) / n
    if (bay > 0.2) for (let i = 0; i < n; i++) { const { at, dir } = railAt(h, from + (i + 0.5) * bay); lay(`${k}:${i}`, at, dir, PIECE.straight, bay) }
  })
  if (c !== null) {
    // Where the two lines of rails would cross; and the quarter turn laid with its one arm back the way they come and its other the way they go.
    const s = (d: Vec2): Vec2 => ({ x: d.z, z: -d.x }), [a, b] = [s(c.into), s(c.out)], q = { x: c.at.x + (a.x + b.x) * T.off, z: c.at.z + (a.z + b.z) * T.off }
    lay('bend', q, c.out.x * -c.into.z + c.out.z * c.into.x > 0 ? c.into : back(c.out), PIECE.bend)
  }
  for (const [name, m, way] of [['door', ends[0], -1], ['ladder', ends[1], 1]] as const) { const { at, dir } = railAt(h, m); lay(`stop:${name}`, at, way > 0 ? dir : back(dir), PIECE.stop) }
  // On the wall he goes by closest, each with its face to whoever comes on.
  for (const [name, end, way] of [['door', ends[0], -1], ['ladder', ends[1], 1]] as const) T.counts.forEach((before, i) => {
    const m = end - way * before
    if ((m - ends[way > 0 ? 0 : 1]) * way < 12 || (c !== null && Math.abs(m - c.metres) < c.radius + 1)) return
    const { at, dir } = alongTunnel(h, m)
    lay(`counts:${name}:${i}`, at, way > 0 ? dir : back(dir), PIECE.counts + (T.counts.length - 1 - i) + (way > 0 ? 0 : T.counts.length))
  })
  return out
}

/** Whether what happens on this ride has his lantern and the lamps about him out, and how long that has been. */
const darkFor = (b: Pick<BreachState, 'tick'>, t: TrolleyNight | undefined): number | null => (t?.happens?.what !== 'dark' || t.happens.since === undefined || ago(b, t.happens.since) > T.happens.dark.seconds ? null : ago(b, t.happens.since))

/** Whether a tunnel's lamp `metres` along it is out by the dark that comes at him as he rides: from the farthest before him to those behind him, and all of them back at once. */
export function rodeDark(b: Pick<BreachState, 'rooms' | 'tick'>, metres: number): boolean {
  const t = b.rooms?.trolleys?.find((x) => darkFor(b, x) !== null), D = T.happens.dark, since = darkFor(b, t)
  if (t === undefined || since === null) return false
  const ahead = (metres - t.happens!.metres) * t.way, far = 2 * D.ahead
  return ahead > far ? false : since > Math.max(0, (far - Math.max(-D.ahead, ahead)) / 8) * D.each
}
/** Whether a lamp jumps out at one of the treads that come over him. */
export function rodeHeavy(b: Pick<BreachState, 'rooms' | 'tick'>, metres: number): boolean {
  const H = T.happens.heavy
  return b.rooms?.trolleys?.some((t) => {
    if (t.happens?.what !== 'heavy' || t.happens.since === undefined) return false
    const since = ago(b, t.happens.since)
    return H.treads.some((at, k) => since >= at && since < at + H.jumps * (0.6 + 0.4 * exact.sin(metres)) && Math.abs(metres - treadAt(t, at, k)) < H.reach)
  }) === true
}
/** Where the k-th of them falls, metres along the tunnel: it comes toward him, over him and on. */
const treadAt = (t: TrolleyNight, at: number, k: number): number => t.happens!.metres + t.way * (T.pace.middle.meets * 0.9 * at + T.happens.heavy.ahead - T.happens.heavy.nears * k)
/** His own lantern goes with the last of them, and is back a moment before they are. */
const lantern = (b: BreachState, t: TrolleyNight): number => {
  const dark = darkFor(b, t), D = T.happens.dark
  if (dark !== null && dark > D.seconds - D.black - 1.1 && dark < D.seconds - 0.5) return LANTERN.out
  return b.rooms?.ride?.pen === t.pen || t.pace > 0 ? LANTERN.bright : LANTERN.low
}

/** Three small ones that run before the lantern down the rails, and are gone to the side one after another. */
function smallOnes(b: BreachState, h: HallWay, t: TrolleyNight, key: string): EntityView[] {
  const S = T.happens.small, w = t.happens
  if (w?.what !== 'small' || w.since === undefined) return []
  const since = ago(b, w.since)
  if (since > S.seconds) return []
  return [0, 1, 2].flatMap((i): EntityView[] => {
    // Out of the wall by him, down the middle, and by a drain into the wall again.
    const from = i * 0.22, gone = S.seconds - 0.5 - i * 0.7
    if (since < from || since > gone + 0.5) return []
    const comes = Math.min(1, (since - from) / 0.5), goes = Math.max(0, (since - gone) / 0.5), wall = 1.15 * Math.max(1 - comes, goes)
    const m = t.metres + t.way * (S.lead * (0.55 + 0.45 * comes) + i * S.apart + 0.35 * exact.sin(since * 3 + i * 2)), { at, dir } = railAt(h, m)
    const side = -S.aside - wall + 0.16 * i, f = { x: dir.x * t.way, z: dir.z * t.way }
    return [entity(`${key}:small:${i}`, 'animal.compy', v3(at.x - f.z * side, FLOOR_Y, at.z + f.x * side), { facing: exact.atan2(f.x, f.z), scale: S.scale, clip: 'run', clipTime: since + i * 0.13 })]
  })
}

/** 587: what is painted on its ends. */
const itsNumber = (room: ZoneRoom, t: TrolleyNight): number => numberOf(room.hall!, Math.max(0, room.ways.filter((h) => railed(room, h)).findIndex((h) => h.id === t.pen)))

/** What stands on the rails of the tunnel he is in or looks down. */
export function trolleyThings(b: BreachState, room: ZoneRoom, key: string): EntityView[] {
  const hatch = b.rooms?.below?.at, h = hatch === undefined ? undefined : room.ways[hatch], t = h === undefined ? undefined : trolleyOf(b, h.id)
  if (h === undefined || t === undefined) return []
  const { at, dir } = railAt(h, t.metres), way = { x: dir.x * t.way, z: dir.z * t.way }, swings = t.swings === undefined ? 1 : Math.min(1, ago(b, t.swings) / T.swingSeconds)
  const out = [entity(`${key}:trolley`, 'keeper.handcar', v3(at.x, FLOOR_Y, at.z), { facing: spanAlong(way), variant: lantern(b, t) + 10 * itsNumber(room, t), ...(swings < 1 ? { clip: 'hold' as const, clipTime: swings } : { clip: 'on' as const, clipTime: t.rolled }) })]
  const w = t.happens
  if (w?.what === 'sacks') {
    // Run down or pushed they lie by the open side, off the rails.
    const lies = railAt(h, w.metres), aside = w.over === undefined ? 0 : 0.86 * Math.min(1, ago(b, w.over) / 0.35)
    out.push(entity(`${key}:sacks`, 'keeper.rails', v3(lies.at.x - lies.dir.z * aside, FLOOR_Y, lies.at.z + lies.dir.x * aside), { facing: spanAlong(lies.dir) + 0.9 * aside, variant: PIECE.sacks }))
  }
  // On the wall as on foot (belowView.ts): the pipe that bursts, and the telephone, by the side the rails leave open.
  if (w?.what === 'steam' || (w?.what === 'phone' && w.since === undefined)) {
    const { at: p, dir: d } = alongTunnel(h, w.metres), since = w.since === undefined ? null : ago(b, w.since), on = since !== null && (w.what === 'steam' || w.over === undefined)
    out.push(entity(`${key}:rides:${w.what}`, 'keeper.happens', v3(p.x, FLOOR_Y, p.z), { facing: spanAlong(d), variant: w.what === 'steam' ? 0 : 2, ...(on ? { clip: 'on' as const, clipTime: since } : { clip: 'idle' as const, clipTime: 0 }) }))
  }
  return [...out, ...smallOnes(b, h, t, key)]
}

/** The key of the one he rides, as it is drawn: between two ticks it goes with his eye (FirstPersonView.rides). */
export function ridesOn(level: BreachLevel, b: BreachState): FirstPersonView['rides'] {
  const t = ridden(b), room = t === undefined ? undefined : zoneBelow(level, b.player)
  return t === undefined || room === undefined || t.pace === 0 ? undefined : { entities: level.rooms!.map((_, z) => `room${z}:trolley`), lamps: 'lamp:trolley' }
}

/** Where his two hands are on its bar. */
export function barHands(level: BreachLevel, b: BreachState): { readonly left: Vec3; readonly right: Vec3; readonly share: number; readonly key: false; readonly half: number } | null {
  const t = ridden(b), room = zoneBelow(level, b.player)
  if (t === undefined || room === undefined) return null
  const h = wayOf(level, t.pen)!.at, { at, dir } = railAt(h, t.metres + t.way * BODY.bar.x), f = { x: dir.x * t.way, z: dir.z * t.way }, y = FLOOR_Y - depthUnder(level, room) + BODY.bar.y
  // To the right as he goes.
  const on = (side: number): Vec3 => v3(at.x - f.z * side, y, at.z + f.x * side)
  return { left: on(-0.24), right: on(0.24), share: Math.max(0, Math.min(1, (ago(b, b.rooms!.ride!.since) + 0.1) / T.onSeconds)), key: false, half: 0.046 }
}

/** His eye on the board: as much higher as the board is, and what the joints of the rails give it. */
export function rideEye(level: BreachLevel, b: BreachState, eye: Vec3): Vec3 {
  const t = ridden(b)
  if (t === undefined) return eye
  const { dir } = railAt(wayOf(level, t.pen)!.at, t.metres + t.way * BODY.board.x), L = T.lean
  const on = Math.max(0, Math.min(1, ago(b, b.rooms!.ride!.since) / T.onSeconds)), joint = exact.sin(Math.PI * 2 * (t.rolled / 6)), hard = t.pace / T.pace.middle.meets
  return { x: eye.x - dir.x * t.way * L.back * on, z: eye.z - dir.z * t.way * L.back * on, y: eye.y + (BODY.board.y - L.down) * on + 0.012 * hard * Math.max(0, joint) + (t.shrieks === true ? 0.006 * exact.sin((b.tick as number) * 2.3) : 0) }
}

/** Whether its keys are still to be told him: once in a night, from his standing on the board on. */
export const asksPush = (b: BreachState): boolean => b.rooms?.ride !== undefined && b.rooms.below?.pushes !== true && ago(b, b.rooms.ride.since) > T.onSeconds

const v = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)
/** What goes on sounding of it, wherever it rolls: its wheels, the joints; and what happens on the ride. */
export function trolleyMoments(level: BreachLevel, b: BreachState, room: ZoneRoom, seconds: number): OpeningMoment[] {
  const out: OpeningMoment[] = []
  for (const t of b.rooms?.trolleys ?? []) {
    const h = room.ways.find((x) => x.id === t.pen)
    if (h === undefined) continue
    const at = railAt(h, t.metres).at, say = (key: string, sound: SoundCue['sound'], p: Vec3, volume: number, more: Partial<SoundCue> = {}): void => void out.push({ key: `trolley:${t.pen}:${key}`, cue: { sound, at: p, volume, ...more } })
    if (t.pace > 0.3) {
      const hard = ofFull(t.pace), every = 0.5, n = Math.floor(seconds / every)
      if (seconds - n * every < 0.25) say(`rolls:${n}`, 'trolley.rolls', v(at, FLOOR_Y + 0.3), 0.35 + 0.75 * hard, { count: 1 + Math.round(4 * hard) })
      const joint = Math.floor(t.rolled / 6)
      if (t.rolled - joint * 6 < Math.max(0.35, t.pace * 0.2)) say(`joint:${joint}`, 'trolley.joint', v(at, FLOOR_Y + 0.2), 0.4 + 0.6 * hard, { count: 1 + Math.round(4 * hard) })
      if (t.shrieks === true) { const k = Math.floor(seconds / 0.4); if (seconds - k * 0.4 < 0.2) say(`shrieks:${k}`, 'trolley.shrieks', v(at, FLOOR_Y + 0.3), 0.5 + 0.6 * hard) }
    }
    const w = t.happens
    if (w?.since === undefined) continue
    const since = ago(b, w.since), once = (when: number, name: string, sound: SoundCue['sound'], metres: number, volume: number, y: number, more: Partial<SoundCue> = {}): void => { if (since >= when && since < when + 0.5) say(name, sound, v(railAt(h, metres).at, y), volume, more) }
    const over = { over: ROOM.floorDepthMetres } as const
    if (w.what === 'dark') {
      ;[0, 0.45, 0.9, 1.3].forEach((when, k) => once(when, `dark:${k}`, 'stir.lamp', t.metres + t.way * (30 - 9 * k), 0.9, FLOOR_Y + 2.6))
      once(T.happens.dark.seconds - 0.4, 'dark:back', 'hall.lit', t.metres, 0.7, FLOOR_Y + 2.4)
    } else if (w.what === 'ahead') {
      // Behind him, over him, before him: faster than he is.
      for (let k = 0; k < 9; k++) once(k * 0.42, `ahead:${k}`, 'over.pack', t.metres + t.way * (-15 + k * 5.2), 0.75 + 0.35 * (1 - Math.abs(k - 3) / 6), 0, over)
    } else if (w.what === 'steam') once(0, 'steam', 'way.steam', w.metres, 1, FLOOR_Y + 2)
    else if (w.what === 'heavy') T.happens.heavy.treads.forEach((when, k) => once(when, `heavy:${k}`, 'felt.tread', treadAt(t, when, k), 1.15, 0, over))
    // The telephone is the tunnel's from its first ring (belowView.ts).
    else if (w.what === 'small') { for (let k = 0; k < 6; k++) once(k * 1, `small:${k}`, 'way.scurry', t.metres + t.way * T.happens.small.lead, 0.9, FLOOR_Y + 0.1) }
  }
  return out
}
