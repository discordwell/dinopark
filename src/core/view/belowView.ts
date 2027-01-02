/** R354: what happens in the keepers' tunnels (src/core/breach/tunnelHappens.ts), as it is seen and heard: what stands on the wall from the first, and what goes on once he has come to it. */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { HallWay, TunnelThing, ZoneRoom } from '../../contract/room.ts'
import type { EntityView, OpeningMoment, SoundCue } from '../../contract/view.ts'
import { alongTunnel, cartAt, goesOver, hisTunnelHere, inTunnel, thingsIn, type TunnelHere } from '../breach/tunnelHappens.ts'
import { nearestOnSegment, tunnelLegs } from '../breach/roomPlace.ts'
import { overOf } from '../breach/hallAt.ts'
import type { HallOver } from '../data/halls.ts'
import { LAND } from '../data/land.ts'
import { ROOM } from '../data/room.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { TICK_HZ } from '../data/scale.ts'
import { HAPPENS } from '../data/tunnelHappens.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { floorBelow } from '../land/place/below.ts'
import { entity, v3 } from './parkPlan.ts'
import { freeBay } from './roomPieces.ts'

const PIECE = { steam: 0, speaker: 1, phone: 2 } as const
/** An entity's facing that lays its local +X along `dir`. */
const spanAlong = (dir: Vec2): number => exact.atan2(-dir.z, dir.x)

/** What stands in the tunnel he is in or looks down, `floor` its floor. */
export function tunnelThings(level: Pick<BreachLevel, 'rooms' | 'animals'>, b: Pick<BreachState, 'rooms' | 'tick' | 'call'>, room: ZoneRoom, key: string, floor: number): EntityView[] {
  const hatch = b.rooms?.below?.at
  return hatch === undefined ? [] : thingsAlong(level, b, room.ways[hatch]!, thingsIn(b, hatch), key, hatch, () => floor)
}
/** The same in a straight stretch of his own (breach/hisWays.ts), which is lower than a passage: what hangs on its wall hangs so much lower. */
export function hisTunnelThings(level: BreachLevel, b: BreachState): EntityView[] {
  const here = hisTunnelHere(level, b), lower = ROOM_ART.tunnel.high - LAND.tunnel.high
  return here === null ? [] : thingsAlong(level, b, here.h, here.things, 'his', here.h.id, (p, what) => (floorBelow(level.land?.below, p.x, p.z) ?? here.floor!) - (what === 'phone' ? 0 : lower))
}
function thingsAlong(level: Pick<BreachLevel, 'rooms' | 'animals'>, b: Pick<BreachState, 'rooms' | 'tick' | 'call'>, h: HallWay, things: TunnelHere['things'], key: string, hatch: number, floorAt: (p: Vec2, what: TunnelThing['what']) => number): EntityView[] {
  return things.flatMap((t, i): EntityView[] => {
    const floor = floorAt(alongTunnel(h, t.metres).at, t.what)
    if (t.what === 'cart') {
      const { at, way } = cartAt(h, t)
      return [entity(`${key}:happens:${hatch}:${i}`, 'keeper.happens', v3(at.x, floor + 0.05, at.z), { facing: spanAlong(way), variant: 3, clip: 'on', clipTime: t.for ?? 0 })]
    }
    if (t.what === 'stands') {
      const bay = freeBay(level, h, t.metres)
      return bay === null ? [] : [entity(`${key}:stands:${hatch}:${t.piece}`, 'keeper.along', v3(bay.at.x, floor, bay.at.z), { facing: spanAlong(bay.dir) + (t.piece! % 2 === 0 ? Math.PI : 0), variant: t.piece! })]
    }
    if (t.what !== 'steam' && t.what !== 'speaker' && t.what !== 'phone') return []
    const { at, dir } = alongTunnel(h, t.metres), done = t.over !== undefined || (t.for !== null && t.for > HAPPENS.over[t.what])
    return [entity(`${key}:happens:${hatch}:${i}`, 'keeper.happens', v3(at.x, floor, at.z), { facing: spanAlong(dir) + (t.out ? 0 : Math.PI), variant: PIECE[t.what], ...(t.for === null || (done && t.what !== 'steam') ? { clip: 'idle' as const, clipTime: t.what === 'phone' && b.call?.find === -1 ? 1 : t.over !== undefined && (b.tick - t.over) / TICK_HZ < HAPPENS.glows ? 0.75 : 0 } : { clip: 'on' as const, clipTime: t.for }) })]
  })
}

/** The same of a lamp of his own tunnels. */
export function hisLampOut(level: BreachLevel, b: BreachState, lamp: Vec2): boolean {
  const here = hisTunnelHere(level, b)
  if (here === null) return false
  const [[a, c]] = tunnelLegs(here.h) as [readonly [Vec2, Vec2]], on = nearestOnSegment(lamp, a, c)
  return distance(on, lamp) < LAND.tunnel.half && outAt(b, here.things, distance(a, on), LAMPS_APART, here.metres)
}
/** From one lamp to the next in his own tunnels, about, metres. */
const LAMPS_APART = 12
/** Whether a tunnel's lamp `metres` along it from its door is out now, for the dark that comes down it. */
export function lampOut(b: Pick<BreachState, 'rooms' | 'tick' | 'player'>, way: number, metres: number, every: number, his = 0): boolean {
  return outAt(b, thingsIn(b, way), metres, every, his)
}
function outAt(b: Pick<BreachState, 'rooms' | 'tick' | 'player'>, things: TunnelHere['things'], metres: number, every: number, his: number): boolean {
  const over = goesOver(b)
  if (over !== null && Math.abs(metres - his) < HAPPENS.goes.lampMetres && HAPPENS.goes.lamps.some(([from, to]) => over >= from && over < to)) return true
  const t = things.find((x) => x.what === 'dark')
  if (t === undefined || t.for === null) return false
  const D = HAPPENS.dark, ahead = (metres - t.metres) * (t.out ? 1 : -1)
  if (ahead > D.ahead) return t.for < D.back + 1.4
  // From the farthest before him to those over and behind him, and back the other way.
  const nth = Math.max(0, (D.ahead - ahead) / every)
  return t.for > nth * D.each && t.for < D.back + Math.max(0, ahead + D.ahead) / every * 0.2
}

const OVER: Readonly<Record<HallOver, SoundCue['sound']>> = { herd: 'over.herd', mother: 'over.mother', looks: 'over.looks', pack: 'over.pack', wings: 'over.wings' }
export const overSound = (over: HallOver): SoundCue['sound'] => OVER[over]

/** What of them is heard now, each sound once (OpeningMoment). */
export function tunnelMoments(level: BreachLevel, b: BreachState, room: ZoneRoom, floor: number, still = false): OpeningMoment[] {
  const here = inTunnel(room, b.player.at)
  return here === null ? [] : momentsAlong(level, b, room, { h: room.ways[here.way]!, things: thingsIn(b, here.way), metres: here.metres, floor: undefined }, here.way, floor, still)
}
export function hisTunnelMoments(level: BreachLevel, b: BreachState, still = false): OpeningMoment[] {
  const here = hisTunnelHere(level, b)
  return here === null ? [] : momentsAlong(level, b, level.rooms![0]!, here, here.h.id, here.floor!, still)
}
function momentsAlong(level: BreachLevel, b: BreachState, room: ZoneRoom, here: TunnelHere, way: number, floor: number, still: boolean): OpeningMoment[] {
  const { h } = here, out: OpeningMoment[] = [], p = b.player.at
  here.things.forEach((t, i) => {
    if (t.for === null || (still && t.what !== 'goes' && t.what !== 'phone')) return
    const sign = t.out ? 1 : -1, since = t.for
    const place = (metres: number): Vec2 => alongTunnel(h, metres).at
    /** Once, `when` seconds after he came to it. */
    const once = (when: number, sound: SoundCue['sound'], metres: number, volume: number, high = 1.4, over?: number): void => {
      if (since < when || since >= when + 0.5) return
      const at = place(metres)
      out.push({ key: `tunnel:${way}:${i}:${sound}:${when}`, cue: { sound, at: v3(at.x, over === undefined ? floor + high : 0, at.z), volume, ...(over === undefined ? {} : { over }) } })
    }
    switch (t.what) {
      case 'over': {
        const over = overOf(level, room)
        if (over !== undefined) [16, 3, -12].forEach((ahead, k) => once(k * 2.3, OVER[over], t.metres + sign * ahead, 1, 0, ROOM.floorDepthMetres))
        return
      }
      case 'paces': {
        // A step for a step of his, a little behind him; one more when he stands; and then none, for as long as he does.
        if (since > HAPPENS.over.paces) return
        const stride = 1.75, n = Math.floor(b.player.walkedMetres / stride), off = b.player.walkedMetres - n * stride
        if (off < 0.6) { const at = place(here.metres - sign * 1.4); out.push({ key: `tunnel:paces:${n}`, cue: { sound: 'way.paces', at: v3(at.x, 0, at.z), volume: 1, over: ROOM.floorDepthMetres - 1 } }) }
        return
      }
      case 'scurry': {
        if (since > HAPPENS.over.scurry) return
        const every = 1.25, n = Math.floor(since / every), at = place(here.metres + sign * 2.6)
        if (since - n * every < 0.5) out.push({ key: `tunnel:scurry:${n}`, cue: { sound: 'way.scurry', at: v3(at.x, floor + 2.6, at.z), volume: 0.8 } })
        return
      }
      case 'dark':
        once(0, 'stir.lamp', t.metres + sign * 22, 0.9, 2.6); once(1.3, 'stir.lamp', t.metres + sign * 10, 0.9, 2.6); once(2.6, 'stir.lamp', t.metres, 0.9, 2.6)
        once(4.1, 'way.paces', t.metres + sign * 1.5, 1, 0, ROOM.floorDepthMetres - 1)
        return
      case 'knock': once(0, 'way.knock', t.metres + sign * 24, 1); once(3.6, 'way.knock', t.metres + sign * 24, 1); once(7.4, 'way.knock', t.metres - sign * 14, 1); return
      case 'goes': {
        // From where they come on to where they go: over the ground, whichever way his tunnel lies.
        const gate = level.way?.town.gate.at ?? h.at, d = Math.max(1, exact.hypot2(gate.x - p.x, gate.z - p.z)), way = { x: (gate.x - p.x) / d, z: (gate.z - p.z) / d }
        HAPPENS.goes.over.forEach(([when, ahead, who, loud], k) => { if (since >= when && since < when + 0.5) out.push({ key: `tunnel:goes:${k}`, cue: { sound: OVER[who], at: v3(p.x + way.x * ahead, 0, p.z + way.z * ahead), volume: loud, over: ROOM.floorDepthMetres } }) })
        return
      }
      case 'steam': once(0, 'way.steam', t.metres, 1, 2); return
      case 'speaker': once(0.1, 'way.speaker', t.metres, 1, 2.2); return
      case 'cart': once(0, 'way.cart', t.metres + sign * 2.5, 1, 0.4); return
      case 'phone': {
        if (t.over !== undefined) return
        const every = 2.7, n = Math.floor(since / every), at = place(t.metres)
        if (since - n * every < 0.5) out.push({ key: `tunnel:phone:${n}`, cue: { sound: 'way.phone', at: v3(at.x, floor + 1.5, at.z), volume: 1 } })
      }
    }
  })
  return out
}

