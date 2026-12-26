/** R389: what is seen and heard of the one thing of an area he can do for an animal unasked (breach/unasked.ts, data/unasked.ts), as he does it and afterwards. */
import type { BreachState } from '../../contract/breach.ts'
import type { Unasked, UnaskedNight } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, OpeningMoment, SoundCue, Vec3 } from '../../contract/view.ts'
import type { WorldReach } from '../../contract/ownHands.ts'
import { ahead } from '../breach/unaskedAt.ts'
import { depthUnder } from '../breach/roomPlace.ts'
import { UNASKED as U } from '../data/unasked.ts'
import { TICK_HZ } from '../data/scale.ts'
import { add, distance, scale } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { entity, v3 } from './parkPlan.ts'
import { FLOOR_Y } from './roomPieces.ts'

/** World y of the floor it stands on, as the frame's things below ground are given: a zone that lies deeper is put down there with all that is in it. */
const floorOf = (level: BreachLevel, u: Unasked): number => (u.zone === undefined ? groundAt(level, u.at) : FLOOR_Y)
const since = (b: Pick<BreachState, 'tick'>, n: UnaskedNight): number | null => (n.done === undefined ? null : (b.tick - n.done) / TICK_HZ)

/** Where his hand has it, and how far it is. */
export function unaskedReach(level: BreachLevel, b: BreachState): WorldReach {
  const u = level.unasked!, share = b.unasked?.share ?? 0, y = floorOf(level, u) - (u.zone === undefined ? 0 : depthUnder(level, level.rooms![u.zone]!)) + u.high, done = b.useHeld ? share : null
  if (u.what === 'sling') {
    // Round with the winch's handle, a turn for each tenth of it.
    const a = -2 * Math.PI * 9 * share, right = { x: ahead(u.facing).z, z: -ahead(u.facing).x }
    return { grip: 'wheel', at: v3(u.at.x + right.x * 0.16 * Math.sin(a), y + 0.16 * Math.cos(a), u.at.z + right.z * 0.16 * Math.sin(a)), done, strain: b.useHeld ? 0.35 : 0 }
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

const smooth = (x: number): number => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }

/** What of it stands by itself: the hollow with its board, and who comes out of it. */
export function unaskedEntities(level: BreachLevel, b: BreachState): EntityView[] {
  const u = level.unasked
  if (u === undefined || u.what === 'sling' || distance(u.at, b.player.at) > 60) return []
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
    const leaps = smooth((t - H.down) / 0.45), up = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - H.down) / 0.45))) * 0.22, from = -0.22 + 0.2 * smooth((t - H.looks) / 0.5), at = add(back, scale(out, from + (H.hand.out + H.foot - from) * leaps))
    return [...all, entity('unasked:chick', 'animal.gallimimus', v3(at.x, foot + (H.hand.high - 0.33) * (1 - leaps) + up, at.z), { facing: u.facing + (leaps > 0 ? 0 : 0.7 * Math.sin((t - H.looks) * 3.1)), scale: U.chick.scale, clip: 'idle', clipTime: seconds })]
  }
  return []
}

/** What is heard of it. `within`: he is near enough to. */
export function unaskedMoments(level: BreachLevel, b: BreachState): OpeningMoment[] {
  const u = level.unasked
  if (u === undefined || distance(u.at, b.player.at) > 60) return []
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
    else every('sleeps', S.lain, 5, 'animal.sleep', it, 0.5)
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
    if (n.small !== undefined && (distance(n.small.at, b.player.at) > U.chick.lost || b.rooms?.move?.kind === 'up')) every('calls', U.hollow.goes, U.chick.calls, 'hall.peep', it, 1)
    else every('talks', U.hollow.goes + 2, 9, 'hall.peep', it, 0.35)
  }
  return out
}
