/** 541, 546 and 547 (playtest far-11, 2026-12-27, who mends lifts): what hangs in a frame gives, what hangs on a board hangs on it, and a kettle on a glowing plate is heard. */
import { onFoot } from '../breach/roomPlace.ts'
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import { ROOM_LOOK } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import { furnitureOf } from '../breach/roomFurniture.ts'
import { fromCheckpoint, tick, walkTo, type Played } from '../scripted/roomBot.ts'
import { oneNight } from '../testing/oneNight.ts'
import { breachView } from './firstPersonView.ts'
import { dressOf, roomLife } from './roomPieces.ts'
import { DRESSES } from '../data/dresses.ts'
import { leafGives, roomMoments } from './roomView.ts'

const act = oneNight('compact')

describe('a shut keepers\' gate', () => {
  it('gives in its frame and rattles when he walks into it, and hangs still when he lets it be', () => {
    const h = act.level.rooms!.flatMap((r) => r.pens).find((x) => x.hold !== 'out' && x.fence === 'whole' && x.comesUp !== true)!, p = fromCheckpoint(act), { feet: _f, fell: _d, ...you } = p.act.breach.player
    const there: Played = { ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...you, at: onFoot(h).outside, inside: null } } } }
    // A step off it, his face to it, and on.
    const at = walkTo(there, h.gate.at, { straight: true, within: 0.9, seconds: 2 }), leaf = (s: Played): number => breachView(s.act, []).entities.find((e) => e.key.includes(':wicket:') && distance({ x: e.at.x, z: e.at.z }, h.gate.at) < 0.1)!.clipTime
    let s = at
    const from = s.events.length, gave: number[] = []
    for (let i = 0; i < 1.5 * TICK_HZ; i++) { s = tick(s, { ...IDLE_INPUT, moveZ: 1 }); gave.push(leaf(s)) }
    expect(Math.max(...gave)).toBeGreaterThan(0.04)
    // It shakes at first: there and back more than once.
    const turns = gave.filter((g, i) => i > 1 && (g - gave[i - 1]!) * (gave[i - 1]! - gave[i - 2]!) < -1e-9).length
    expect(turns).toBeGreaterThan(3)
    expect(s.events.slice(from).some((e) => e.kind === 'blocked' && e.blocker === 'penGate')).toBe(true)
    expect(leafGives(s.act.breach, h.gate)).toBeGreaterThan(0.03)
    s = tick(s, IDLE_INPUT)
    expect(leaf(s)).toBe(0)
  })
})

it('the tags of a hall\'s pens hang on their board, however many they are', () => {
  for (const room of act.level.rooms!) for (const n of [1, 3, 5, 6, 8, 11]) {
    const many: ZoneRoom = { ...room, pens: Array.from({ length: n }, (_, i) => room.pens[i % room.pens.length]!) }
    const board = furnitureOf(room).find((f) => f.kind === 'board')!, tags = roomLife({ ...act.level, rooms: [many] }, many, 0).filter((e) => e.key.includes(':tag:'))
    expect(tags).toHaveLength(n)
    for (const t of tags) {
      // A tag is 0.6 m wide (keeper.board), the board 3.44.
      expect(distance({ x: t.at.x, z: t.at.z }, furnitureOf(many).find((f) => f.kind === 'board')?.at ?? board.at) + 0.3 * t.scale, `${n} pens`).toBeLessThan(1.72)
      expect(t.scale).toBe(n <= 5 ? 1 : t.scale)
    }
  }
})

it('a kettle on its glowing plate sings, low, to whoever is by it; and no bench without one does', () => {
  let sung = 0, silent = 0
  for (const name of ['compact', 'exposed', 'sprawling'] as const) {
    const night = oneNight(name)
    for (const room of night.level.rooms!) {
      const bench = furnitureOf(room).find((f) => f.kind === 'bench')
      if (bench === undefined) continue
      const b = { ...night.breach, player: { ...night.breach.player, at: bench.at, underground: room.ways[0]!.id } }
      const cues = Array.from({ length: 5 * TICK_HZ }, (_, i) => roomMoments(night.level, b, i / TICK_HZ)).flat().filter((m) => m.cue.sound === 'still.kettle')
      if (DRESSES.indexOf(dressOf(night.level, room)) === 0) { sung++; expect(cues.length).toBeGreaterThan(1); for (const c of cues) expect(c.cue.volume).toBeLessThanOrEqual(ROOM_LOOK.kettle.volume) } else { silent++; expect(cues).toEqual([]) }
    }
  }
  expect(sung).toBeGreaterThan(0)
  expect(silent).toBeGreaterThan(0)
}, 240_000)
