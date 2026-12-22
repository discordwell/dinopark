/**
 * lane/room, 2026-12-20: prototype 1 (docs/design/09-zones-and-screens.md section 14 step 7; src/contract/room.ts), each
 * step's scripted check on compact as the test door makes it (`&way=map&room=1` at the door). Step 1, the place: the zone,
 * its room, hatches, tunnels, keeper's gates and fences, the ring, the gate the lever opens. Step 2, the held pen and the
 * ways in: an empty pen, waiting, a bullet; the warning before every bite, inside a pen as everywhere. Step 3, the hatch,
 * the wheel, the room, the lever. And the switch off: nothing of it without `&room=1`.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { ActorId, Seed } from '../../contract/ids.ts'
import { TRUCE } from '../data/animals.ts'
import { PLAYER } from '../data/breach.ts'
import { HOLDER, KEEPER_GATE, ROOM } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { eventsOf, fromCheckpoint, hold, press, shoot, waitUntil, walkTo, type Played } from '../scripted/roomBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { withWay } from './mapNight.ts'
import { costFrom, fieldTo } from './way.ts'
import { atLever, watched, withRoom } from './room.ts'
import { clearBelow, panelBox, penSquare, walkBelow } from './roomPlace.ts'

const found = referencePark('compact')
const door = (): BreachAct => atTheDoor(nightOf(found.park, found.seed as Seed).act)
const roomed = withRoom(withWay(door(), 'map'))
const room = roomed.level.room!
const holderPack = room.hatches.find((h) => h.hold === 'held')!.holder!.pack
const held = room.hatches.findIndex((h) => h.hold === 'held')
const out = room.hatches.findIndex((h) => h.hold === 'out')

/** The night from its checkpoint with every animal dead but those `keep` names (the held pen's pair by default). */
function night(keep: (a: BreachAct['breach']['actors'][number]) => boolean = (a) => a.pack === holderPack): Played {
  return fromCheckpoint({ ...roomed, breach: { ...roomed.breach, actors: roomed.breach.actors.map((a) => (keep(a) ? a : { ...a, mode: 'dead' as const })) } })
}

/** The player put at `at`, above ground (or below, by the pen of hatch `below`). */
function placed(p: Played, at: Vec2, below?: number): Played {
  const player = { ...p.act.breach.player, at, inside: null, underground: below === undefined ? null : room.hatches[below]!.pen }
  return { ...p, act: { ...p.act, breach: { ...p.act.breach, player } } }
}

const holders = (p: Played) => p.act.breach.actors.filter((a) => a.pack === holderPack)
const hitsBy = (p: Played, ids: readonly ActorId[]) => [...eventsOf(p, 'hit'), ...eventsOf(p, 'hurt')].filter((e) => e.by !== 'headline' && ids.includes(e.by))

describe('a tunnel\'s mouth', () => {
  // home/world-enclosure, 2026-12-22: the tunnel's floor ended at the wall's line and the room's a body's breadth inside it, so a
  // walk cutting the mouth's corner came to a place clear in neither and could not be walked out of toward the lever.
  it('lets a walk through aslant, from every tunnel into the room', () => {
    for (const h of room.hatches) {
      const run = distance(h.at, h.mouth)
      const u = { x: (h.mouth.x - h.at.x) / run, z: (h.mouth.z - h.at.z) / run }
      for (const side of [-0.8, -0.4, 0.4, 0.8]) {
        let p: Vec2 = { x: h.mouth.x - u.x * 2 - u.z * side, z: h.mouth.z - u.z * 2 + u.x * side }
        const aim = { x: h.mouth.x + u.x * 4 + u.z * side * 3, z: h.mouth.z + u.z * 4 - u.x * side * 3 }
        for (let i = 0; i < 120 && distance(p, aim) > 0.3; i++) {
          const d = distance(p, aim)
          p = walkBelow(room, p, { x: ((aim.x - p.x) / d) * 0.1, z: ((aim.z - p.z) / d) * 0.1 })
        }
        expect(distance(p, aim), `pen ${h.pen}, ${side} m off its middle`).toBeLessThan(0.5)
      }
    }
  })
})

describe('the switch off', () => {
  it('a night without &room=1 has no room; withRoom leaves a night without the map\'s night as it is', () => {
    const plain = door()
    expect(plain.level.room).toBeUndefined()
    expect(plain.breach.room).toBeUndefined()
    expect(withRoom(plain)).toBe(plain)
    expect(withWay(door(), 'map').level.room).toBeUndefined()
  })
})

describe('step 1: the place, on compact', () => {
  it('the zone is the south-west quarter, its three pens one held, one out, one kept', () => {
    expect(room.zone).toEqual({ min: { x: 0, z: 240 }, max: { x: 360, z: 480 } })
    expect(room.hatches.map((h) => [h.pen, h.hold])).toEqual([[2, 'kept'], [6, 'held'], [18, 'out']])
  })

  it('each pen has its hatch inside it, its keeper\'s gate on its fence, and a tunnel below to the room', () => {
    const m = roomed.level.cellWorldMetres
    for (const h of room.hatches) {
      const sq = penSquare(roomed.level.animals.find((a) => a.pen === h.pen)!.cells, m)
      const inset = Math.min(h.at.x - sq.min.x, sq.max.x - h.at.x, h.at.z - sq.min.z, sq.max.z - h.at.z)
      expect(inset).toBeGreaterThanOrEqual(ROOM.hatchInsetMetres - 1e-9)
      const onFence = [h.gate.at.x - sq.min.x, sq.max.x - h.gate.at.x, h.gate.at.z - sq.min.z, sq.max.z - h.gate.at.z].some((d) => Math.abs(d) < 1e-9)
      expect(onFence).toBe(true)
      // Below: from the ladder's foot through the tunnel's mouth into the room's middle and to the lever, never out of it.
      const legs: [Vec2, Vec2][] = [[h.at, h.mouth], [h.mouth, room.room.at], [room.room.at, room.lever.at]]
      for (const [a, b] of legs) for (let t = 0; t <= 1; t += 0.02) expect(clearBelow(room, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })).toBe(true)
    }
  })

  it('the fences stand whole: walked at from outside its keeper\'s gate, only the out pen\'s hatch is reached without E', () => {
    const reached = room.hatches.map((h) => {
      const p = walkTo(placed(night(() => false), h.gate.outside), h.at, { within: 1.5, straight: true, seconds: 20 })
      return distance(p.act.breach.player.at, h.at) <= 1.5
    })
    expect(reached).toEqual(room.hatches.map((h) => h.hold === 'out'))
  })

  it('the map rings the room and the town at the checkpoint; the lever thrown crosses the room\'s ring and opens the town\'s gate, and the night ends there', () => {
    let p = night(() => false)
    expect(p.act.breach.mapNight!.rings.map((r) => [r.kind, r.cell, r.crossed])).toEqual([['room', room.mast.cell, false], ['town', roomed.level.way!.town.cell, false]])
    p = placed(p, room.lever.at, held)
    p = hold(p, ROOM.leverSeconds - 0.5, { use: true })
    expect(eventsOf(p, 'gateOpens')).toEqual([])
    p = hold(p, 0.6, { use: true })
    expect(eventsOf(p, 'leverThrown').length).toBe(1)
    expect(eventsOf(p, 'gateOpens').length).toBe(1)
    expect(p.act.breach.mapNight!.rings.find((r) => r.kind === 'room')!.crossed).toBe(true)
    p = placed(p, room.hatches[out]!.at)
    p = walkTo(p, room.hatches[out]!.gate.inside, { straight: true })
    p = walkTo(p, room.hatches[out]!.gate.outside, { straight: true })
    p = walkTo(p, roomed.level.way!.town.at, { within: 1, seconds: 300 })
    expect(p.ended).toBe('ended')
  })
})

describe('step 2: the held pen and the ways in', () => {
  it('the held pen\'s pair walks its fence, one round in about HOLDER.roundSeconds.pack, and minds nobody outside it', () => {
    const h = room.hatches[held]!
    let p = placed(night(), h.gate.outside)
    const corners = h.holder!.ring
    const near = corners.map(() => false)
    for (let i = 0; i < HOLDER.roundSeconds.pack * 1.4 * TICK_HZ; i++) {
      p = hold(p, 1 / TICK_HZ)
      const lead = holders(p)[0]!
      corners.forEach((c, k) => {
        if (distance(lead.at, c) < 6) near[k] = true
      })
    }
    expect(near).toEqual([true, true, true, true])
    expect(eventsOf(p, 'attention').filter((e) => holders(p).some((a) => a.id === e.actor))).toEqual([])
  })

  it('by the empty pen: from the checkpoint into the out pen by its bent gate, the wheel, down, with no hit', () => {
    const h = room.hatches[out]!
    let p = night()
    p = walkTo(p, h.gate.outside)
    p = walkTo(p, h.at, { within: 1.5, straight: true })
    p = hold(p, ROOM.wheelSeconds + ROOM.ajarSeconds + 0.2, { use: true })
    expect(p.act.breach.player.underground).toBe(h.pen)
    expect(hitsBy(p, holders(p).map((a) => a.id))).toEqual([])
  })

  it('by waiting: outside the held pen\'s keeper\'s gate until the pair has passed, then in, the wheel, down, unseen', () => {
    const h = room.hatches[held]!
    let p = placed(night(), h.gate.outside)
    // Wait for the pair to come by the hatch and go on past it.
    p = waitUntil(p, (s) => holders(s).every((a) => distance(a.at, h.at) < 10), HOLDER.roundSeconds.pack * 1.5)
    p = waitUntil(p, (s) => holders(s).every((a) => distance(a.at, h.at) > 30), HOLDER.roundSeconds.pack)
    p = press(p)
    expect(eventsOf(p, 'keeperGate').length).toBe(1)
    p = walkTo(p, h.at, { within: 1.5, straight: true })
    p = hold(p, ROOM.wheelSeconds + ROOM.ajarSeconds + 0.2, { use: true })
    expect(p.act.breach.player.underground).toBe(h.pen)
    expect(hitsBy(p, holders(p).map((a) => a.id))).toEqual([])
    expect(eventsOf(p, 'attention').filter((e) => holders(p).some((a) => a.id === e.actor) && e.state === 'hostile')).toEqual([])
  })

  it('by a bullet: from outside the fence a round for each of the pair, then in and down with no hit', () => {
    const h = room.hatches[held]!
    let p = placed(night(), h.gate.outside)
    const ids = holders(p).map((a) => a.id)
    const rounds = p.act.breach.rounds
    for (const id of ids) p = shoot(p, id, 15, HOLDER.roundSeconds.pack * 1.5)
    expect(holders(p).every((a) => a.mode === 'dead')).toBe(true)
    expect(rounds - p.act.breach.rounds).toBeLessThanOrEqual(4)
    p = press(p)
    p = walkTo(p, h.at, { within: 1.5, straight: true })
    p = hold(p, ROOM.wheelSeconds + ROOM.ajarSeconds + 0.2, { use: true })
    expect(p.act.breach.player.underground).toBe(h.pen)
    expect(eventsOf(p, 'hit')).toEqual([])
  })

  it('not waiting: in while the pair comes by, it bites; every bite of the pair comes after its warning (R81, R182)', () => {
    const h = room.hatches[held]!
    let p = placed(night(), h.gate.outside)
    p = waitUntil(p, (s) => holders(s).some((a) => distance(a.at, h.at) < 25), HOLDER.roundSeconds.pack * 1.5)
    p = press(p)
    p = walkTo(p, h.at, { within: 1.5, straight: true })
    const ids = holders(p).map((a) => a.id)
    // Twenty seconds standing at the hatch, tick by tick: when each of the pair first warned (the hiss), and each bite.
    let warned: number | null = null
    const bites: number[] = []
    for (let t = 0; t < 20 * TICK_HZ && p.ended === null; t++) {
      const from = p.events.length
      p = hold(p, 1 / TICK_HZ)
      for (const e of p.events.slice(from)) {
        if (e.kind === 'attention' && ids.includes(e.actor) && e.state === 'warning' && warned === null) warned = t
        if ((e.kind === 'hit' || e.kind === 'hurt') && e.by !== 'headline' && ids.includes(e.by)) bites.push(t)
      }
    }
    expect(bites.length).toBeGreaterThan(0)
    expect(warned).not.toBeNull()
    for (const t of bites) expect((t - warned!) / TICK_HZ).toBeGreaterThanOrEqual(TRUCE.warnBeforeAttackSeconds - 1e-9)
  })
})

describe('step 3: the hatch, the wheel, the room, the lever', () => {
  it('E held turns the wheel; let go it keeps its turn; turned, the hatch opens a hand\'s width; held on, down; from below, E opens it at once and takes you up', () => {
    const h = room.hatches[out]!
    let p = placed(night(() => false), h.at)
    p = hold(p, ROOM.wheelSeconds / 2, { use: true })
    p = hold(p, 2)
    expect(p.act.breach.room!.wheels[out]).toBeCloseTo(ROOM.wheelSeconds / 2, 6)
    expect(p.act.breach.room!.hatches[out]!.state).toBe('shut')
    p = hold(p, ROOM.wheelSeconds / 2 + 0.05, { use: true })
    expect(eventsOf(p, 'hatchAjar').length).toBe(1)
    expect(p.act.breach.player.underground).toBe(null)
    p = hold(p, ROOM.ajarSeconds, { use: true })
    expect(p.act.breach.player.underground).toBe(h.pen)
    expect(p.act.breach.room!.hatches[out]!.state).toBe('shut')
    p = hold(p, 0.2)
    p = press(p)
    expect(p.act.breach.room!.hatches[out]!.state).toBe('ajar')
    expect(p.act.breach.player.underground).toBe(h.pen)
    p = press(p)
    expect(p.act.breach.player.underground).toBe(null)
    expect(distance(p.act.breach.player.at, h.at)).toBeCloseTo(ROOM.upStepMetres, 6)
  })

  it('a keeper\'s gate opens from either side', () => {
    const h = room.hatches[held]!
    let p = placed(night(() => false), h.gate.outside)
    p = press(p)
    expect(distance(p.act.breach.player.at, h.gate.inside)).toBeLessThan(0.01)
    p = press(p)
    expect(distance(p.act.breach.player.at, h.gate.outside)).toBeLessThan(0.01)
    expect(eventsOf(p, 'keeperGate').length).toBe(2)
    expect(KEEPER_GATE.stepMetres).toBeGreaterThan(0)
  })

  it('the room is safe and lit: nothing minds you below, coming in mends a hurt, and E held 3 s throws the lever', () => {
    const h = room.hatches[out]!
    let p = night(() => true)
    p = placed(p, h.at, out)
    p = { ...p, act: { ...p.act, breach: { ...p.act.breach, hurt: { at: p.act.breach.tick, by: 'headline' } } } }
    p = walkTo(p, h.mouth, { straight: true })
    p = walkTo(p, room.lever.at, { straight: true, within: 1 })
    expect(eventsOf(p, 'roomEntered').length).toBe(1)
    expect(eventsOf(p, 'mended')).toEqual([{ kind: 'mended', why: 'station' }])
    expect(p.act.breach.hurt).toBeUndefined()
    p = hold(p, 1.5, { use: true })
    p = hold(p, 1)
    expect(p.act.breach.room!.thrownAt).toBeUndefined()
    p = hold(p, 1.5 + 0.05, { use: true })
    expect(p.act.breach.room!.thrownAt).toBeDefined()
    expect(p.act.breach.attention.every((a) => a.state === 'ignoring')).toBe(true)
    expect(eventsOf(p, 'hit')).toEqual([])
  })

  // The step-mode walk, 2026-12-20 (frame 271): a hand walked past the lever's place into its panel and saw only grey.
  it('the lever\'s panel stands in the way: walked at, you stop before its face, still at the lever', () => {
    const toWall = { x: -Math.sin(room.lever.facing), z: -Math.cos(room.lever.facing) }
    const wall = { x: room.lever.at.x + toWall.x * ROOM.leverOffWallMetres, z: room.lever.at.z + toWall.z * ROOM.leverOffWallMetres }
    const panel = panelBox(room)
    let p = placed(night(() => false), room.lever.at, out)
    p = walkTo(p, wall, { straight: true, within: 0.05, seconds: 5 })
    const at = p.act.breach.player.at
    expect(at.x < panel.min.x - PLAYER.radius + 1e-9 || at.x > panel.max.x + PLAYER.radius - 1e-9 || at.z < panel.min.z - PLAYER.radius + 1e-9 || at.z > panel.max.z + PLAYER.radius - 1e-9).toBe(true)
    expect(distance(at, wall)).toBeGreaterThanOrEqual(ROOM.panel.deepMetres + PLAYER.radius - 1e-9)
    expect(atLever(room, p.act.breach.player)).toBe(true)
  })

  it('from below, a hatch\'s glass shows whether an animal stands at it', () => {
    const p = night(() => true)
    const b = p.act.breach
    expect(watched(p.act.level, b, out)).toBe(false)
    const at = room.hatches[out]!.at
    const one = { ...b, actors: b.actors.map((a, i) => (i === 0 ? { ...a, mode: 'wander' as const, at: { x: at.x + 2, z: at.z } } : a)) }
    expect(watched(p.act.level, one, out)).toBe(true)
  })
})
