/**
 * 545 (playtest far-11, 2026-12-27, who mends lifts: "STEEL DOOR WITH HAND WHEEL: opens BY ITSELF as I walk up, wheel not turned by anybody, gun in my hand. Did NOT believe it"): the doors below are worked by his
 * hand, and walking on is all he does for it.
 */
import { describe, expect, it } from 'vitest'
import type { GameEvent } from '../../contract/game.ts'
import type { PenId } from '../../contract/ids.ts'
import type { RoomHatch, RoomLevel } from '../../contract/room.ts'
import { PLAYER } from '../data/breach.ts'
import { ROOM_ART } from '../data/roomArt.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { add, distance, dot, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { oneNight } from '../testing/oneNight.ts'
import { barredBy, doorsLeft, doorsMoved, type DoorsNow } from './roomDoors.ts'
import { tunnelLegs, walkBelow } from './roomPlace.ts'

const W = ROOM_ART.door.plate
const room: RoomLevel = oneNight('compact').level.rooms![0]!
const onIsland: RoomLevel = { ...room, hall: 'stables' }
/** Out of a door's mouth into the room, a metre long. */
const outOf = (h: RoomHatch): Vec2 => { const [mouth, on] = tunnelLegs(h)[0]!; return scale(sub(mouth, on), 1 / distance(mouth, on)) }

/** One who is below, his doors with him: as acts/breach.ts and rooms.ts have it a tick. */
interface Below { readonly at: Vec2; readonly now?: DoorsNow; readonly left?: readonly number[] | undefined; readonly events: readonly GameEvent[]; readonly seconds: number }
const by = (h: RoomHatch, metres: number, left?: readonly number[]): Below => ({ at: add(h.mouth, scale(outOf(h), metres)), left, events: [], seconds: 0 })
function walks(of: RoomLevel, w: Below, goes: Vec2 | null, seconds: number, { runs = false, bolted, swung, until }: { readonly runs?: boolean; readonly bolted?: PenId; readonly swung?: PenId; readonly until?: (w: Below) => boolean } = {}): Below {
  for (let t = 0; t < seconds && until?.(w) !== true; t += TICK_SECONDS) {
    const events: GameEvent[] = [], left = doorsLeft(of, w.left, bolted, w.now)
    const at = goes === null ? w.at : walkBelow(of, w.at, scale(goes, (runs ? PLAYER.sprint : PLAYER.walk) * TICK_SECONDS), barredBy(of, w.now, bolted, w.left))
    w = { at, now: doorsMoved(of, w.now, at, TICK_SECONDS, events, { ...(goes === null ? {} : { goes }), runs, bolted, swung, left }), left, events: [...w.events, ...events], seconds: w.seconds + TICK_SECONDS }
  }
  return w
}
const beyond = (h: RoomHatch, w: Below): number => -dot(sub(w.at, h.mouth), outOf(h))
const opened = (h: number, w: Below): readonly boolean[] => w.events.flatMap((e) => (e.kind === 'roomDoor' && e.hatch === h ? [e.opens] : []))

describe('a steel door below ground', () => {
  it('is pushed open by him who walks at it, and he is through in under two seconds, in little over one at a run', () => {
    for (const [i, h] of room.hatches.entries()) for (const from of [4, -4]) for (const runs of [false, true]) {
      const goes = scale(outOf(h), -Math.sign(from)), past = (w: Below): boolean => (from > 0 ? beyond(h, w) > 1.2 : beyond(h, w) < -0.4)
      const w = walks(room, by(h, from), goes, 6, { runs, until: past }), free = walks(room, { ...by(h, from), now: { doors: room.hatches.map(() => 1), plates: room.hatches.map(() => 1) } }, goes, 6, { runs, until: past })
      expect(past(w), `door ${i} from ${from}`).toBe(true)
      expect(opened(i, w)).toEqual([true])
      // The plate first, once, and only then the leaf.
      const kinds = w.events.map((e) => e.kind)
      expect(kinds.lastIndexOf('doorPlate')).toBeLessThanOrEqual(kinds.indexOf('roomDoor'))
      expect(kinds.filter((k) => k === 'doorPlate').length).toBe(1)
      expect(w.seconds - free.seconds, `door ${i} from ${from}`).toBeLessThan(runs ? 1.15 : 1.6)
      expect(w.seconds - free.seconds).toBeGreaterThan(0.3)
    }
  })

  // Seen on the page, 2026-12-27: from the tunnel he stood with his face to the leaf and saw the upper edge of what he had in his hand and no more.
  it('holds him an arm\'s length off while its plate fills, on either side, and never puts him aside', () => {
    for (const h of room.hatches) for (const from of [3, -3]) {
      let w = by(h, from)
      const goes = scale(outOf(h), -Math.sign(from)), leaf = (x: Below): number => Math.abs(beyond(h, x) - W.hub[1])
      for (let k = 0; k < 90 && (w.now?.doors?.[room.hatches.indexOf(h)] ?? 0) < W.through; k++) {
        w = walks(room, w, goes, TICK_SECONDS)
        if ((w.now?.plates?.[room.hatches.indexOf(h)] ?? 0) > 0.2) expect(leaf(w), `pen ${h.pen} from ${from}`).toBeGreaterThan(W.stands - 0.12)
      }
      expect(leaf(w)).toBeLessThan(W.reach)
      expect(Math.abs((w.at.x - h.mouth.x) * outOf(h).z - (w.at.z - h.mouth.z) * outOf(h).x)).toBeLessThan(0.05)
    }
  })

  it('stays shut before one who stands three metres off, or walks by along its wall', () => {
    const [h] = room.hatches, out = outOf(h!), along = { x: -out.z, z: out.x }
    const stands = walks(room, by(h!, 3), null, 3)
    expect(stands.events).toEqual([])
    const by_ = walks(room, { ...by(h!, 0.6), at: add(add(h!.mouth, scale(out, 0.6)), scale(along, -1)) }, along, 0.7)
    expect(by_.events.filter((e) => e.kind === 'doorPlate' && e.hatch === 0)).toEqual([])
  })

  // two-4, 1614: one stood before a door a hand's width open that never opened farther.
  it('once the plate is in it goes on filling under his hand though he stands, and opens; left half full it waits for him so', () => {
    const [h] = room.hatches, goes = scale(outOf(h!), -1), begun = walks(room, by(h!, 0.9), goes, 0.3)
    expect(begun.now!.plates![0]).toBeGreaterThan(0)
    expect(begun.now!.doors![0]).toBe(0)
    expect(walks(room, begun, null, 3).now!.doors![0]).toBe(1)
    const gone = walks(room, begun, outOf(h!), 1)
    expect(gone.now!.plates![0]).toBeGreaterThan(0.2)
    expect(gone.now!.plates![0]).toBeLessThan(1)
    expect(opened(0, gone)).toEqual([])
  })

  // 2026-12-28, a scripted night of sixteen zones (island 6, month 75): the tunnel turned two metres behind its door. At the corner, aslant to the leaf, the plate had begun to give, held him an arm's length off, and gave no more; he
  // pushed on there for six hours.
  it('lets him through where its tunnel turns two metres behind it, however he comes round that corner', () => {
    const { at: c, half } = room.room, mouth = { x: c.x + half.x, z: c.z }, bend = add(mouth, { x: 2, z: 0 }), ladder = add(bend, { x: 0, z: 9 }), h: RoomHatch = { ...room.hatches[0]!, mouth, bend, at: ladder }, of: RoomLevel = { ...room, hatches: [h] }
    for (const aside of [-1, -0.5, 0, 0.5, 1]) for (const before of [0.2, 0.7, 1.2]) for (const slow of [0.3, 1]) {
      const to = add(mouth, { x: before, z: 0 })
      let w: Below = { at: add(bend, { x: aside, z: 4 }), events: [], seconds: 0 }
      for (let k = 0; k < 120 && beyond(h, w) > -0.4; k++) { const goal = distance(w.at, to) < 0.3 || beyond(h, w) < before ? add(mouth, { x: -2, z: 0 }) : to, d = distance(goal, w.at); w = walks(of, w, scale(sub(goal, w.at), slow / d), 0.1) }
      expect(beyond(h, w), `from ${aside} aside, to ${before} before it, at ${slow} of his pace`).toBeLessThanOrEqual(-0.4)
    }
  })

  // far-7, 2026-12-26: "startled me each time, then became noise; it robbed the place of some fear".
  it('of a hall on the island is opened once in a night and stays as he left it; the one whose bolt went home is down, and holds him', () => {
    const [h] = onIsland.hatches, goes = scale(outOf(h!), -1)
    const there = walks(onIsland, by(h!, 3), goes, 5), back = walks(onIsland, there, outOf(h!), 5)
    expect(back.now!.doors![0]).toBe(1)
    expect(opened(0, back)).toEqual([true])
    // Up the ladder and down again: it stands open, and nobody hears it.
    const again = walks(onIsland, { ...by(h!, -3), left: back.left }, outOf(h!), 2)
    expect(again.now!.doors![0]).toBe(1)
    expect(beyond(h!, again)).toBeLessThan(0)
    expect(again.events.filter((e) => 'hatch' in e && e.hatch === 0)).toEqual([])
    const bolted = walks(onIsland, { ...again, at: by(h!, 3).at }, goes, 4, { bolted: h!.pen })
    expect(bolted.now!.doors![0]).toBe(0)
    expect(beyond(h!, bolted)).toBeLessThan(0)
  })

  // silences.ts: in the dark, as he pulls, one stands up with nobody at it; once it is light it is down again.
  it('that went up with nobody at it is none he left open: it comes down', () => {
    const [h] = onIsland.hatches, up = walks(onIsland, by(h!, 8), null, 2, { swung: h!.pen })
    expect(up.now!.doors![0]).toBe(1)
    expect(up.left ?? []).toEqual([])
    expect(walks(onIsland, up, null, 2).now!.doors![0]).toBe(0)
  })

  // 583, far-11: "pen doors swing open by themselves as I creep past, three times, groaning, with a sleeper in the room".
  it('and what hangs in an area\'s own way stay as they are for him who goes by them, and give to him who goes for them', () => {
    const hung: RoomLevel = { ...onIsland, hatches: onIsland.hatches.map((x) => ({ ...x, own: 'quilts' as never })) }
    for (const hall of [onIsland, hung]) {
      const [h] = hall.hatches, out = outOf(h!), along = { x: -out.z, z: out.x }
      for (const far of [1.1, 2, 3]) {
        const past = walks(hall, { ...by(h!, far), at: add(add(h!.mouth, scale(out, far)), scale(along, -3)) }, along, 2)
        expect(past.events.filter((e) => 'hatch' in e && e.hatch === 0), `${far} m off`).toEqual([])
      }
      expect(opened(0, walks(hall, by(h!, 3), scale(out, -1), 3))).toEqual([true])
    }
  })

  it('elsewhere it comes down behind him, and has to be pushed again', () => {
    const [h] = room.hatches, there = walks(room, by(h!, 3), scale(outOf(h!), -1), 4), off = walks(room, { ...there, at: by(h!, 8).at }, null, 2)
    expect(opened(0, off)).toEqual([true, false])
    expect(off.now!.plates![0]).toBe(0)
  })
})
