/**
 * home/rooms, 2026-12-22 (R234 to R236; notes/design/round-11/rooms.md): the night of rooms on the test parks and islands as the test door
 * makes it (`&way=map&night=one`): the zones and what they promise, each way into a pen, the door down to the hall, the wound all-clear
 * and the gate it opens, the lost night in the last room reached; and the switch off.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { HallWay, PenHold, PenNight } from '../../contract/room.ts'
import { BINDING } from '../data/ownHands.ts'
import { ROOM_MOVES, ZONES } from '../data/room.ts'
import { TERMINAL } from '../data/terminal.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { eventsOf, fromCheckpoint, hold, press, shoot, tick, using, waitUntil, walkTo, type Played } from '../scripted/roomBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES, referencePark, type ReferenceParkName } from '../testing/referenceParks.ts'
import { roundLater } from './animals/prowl.ts'
import { HUNTER, isReached, PERSON, reached } from '../ground/ways.ts'
import { groundAt } from '../ground/world.ts'
import { fromGateFrame } from './gateLeave.ts'
import { waitsAt } from './rooms.ts'
import { withWay } from './mapNight.ts'
import { withOneNight } from './oneNight.ts'
import { clearBelow, casingAt, tunnelLegs, onFoot } from './roomPlace.ts'
import { wrapAngle } from './player.ts'
import { standsAt } from './terminal.ts'
import { usableOf } from './usable.ts'
import { zonesFor } from './zones.ts'

const today = (name: ReferenceParkName, seed?: number): BreachAct => {
  const found = referencePark(name)
  return atTheDoor(nightOf(found.park, (seed ?? found.seed) as Seed).act)
}
const roomed = withOneNight
const compact = roomed(today('compact'))
const rooms = compact.level.rooms!
/** The first test park whose night has such a pen. */
const nightWith = (hold_: PenHold, large = false): BreachAct => {
  for (const name of REFERENCE_PARK_NAMES) {
    const act = name === 'compact' ? compact : roomed(today(name))
    if (act.level.rooms!.some((r) => r.pens.some((h) => h.hold === hold_ && (h.keeps === undefined || (h.keeps.pack === null) === large)))) return act
  }
  throw new Error(`no ${hold_} pen`)
}
/** The first pen of that night, kept by a pair (or, asked for, by its own large animal). */
const find = (act: BreachAct, hold_: PenHold, large = false): { z: number; i: number; h: PenNight } => {
  for (const [z, r] of act.level.rooms!.entries()) for (const [i, h] of r.pens.entries()) if (h.hold === hold_ && (h.keeps === undefined || (h.keeps.pack === null) === large)) return { z, i, h }
  throw new Error(`no ${hold_} pen`)
}
/** The night from its checkpoint, every animal dead but the keepers of `h` (all of them alive with none given). */
function night(act: BreachAct, h?: PenNight): Played {
  const p = fromCheckpoint(act)
  if (h === undefined) return p
  const mine = (a: BreachAct['breach']['actors'][number]): boolean => h.keeps !== undefined && (h.keeps.pack === null ? a.pack === null && a.pen === h.pen : a.pack === h.keeps.pack)
  return { ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => (mine(a) ? a : { ...a, mode: 'dead' as const })) } } }
}
const placed = (p: Played, at: Vec2, under: HallWay | null = null): Played => {
  const { feet: _f, fell: _d, ...player } = p.act.breach.player
  return { ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...player, at: { x: at.x, z: at.z }, inside: null, underground: under === null ? null : under.id } } } }
}
const mindOf = (p: Played, h: PenNight) => p.act.breach.prowl!.find((m) => m.pack === h.keeps!.pack)!
const keepers = (p: Played, h: PenNight) => p.act.breach.actors.filter((a) => h.keeps !== undefined && (h.keeps.pack === null ? a.pack === null && a.pen === h.pen : a.pack === h.keeps.pack))
const zoneOf = (p: Played, z: number) => p.act.breach.rooms!.zones[z]!
/** So far in from a pen's gate, where nothing lies. */
const deepIn = (h: PenNight, metres: number): Vec2 => add(h.gate.inside, scale(sub(h.gate.inside, h.gate.at), metres / distance(h.gate.inside, h.gate.at)))
/** Through the gate and on to within so far of where its animals lie or eat, crouched or not, and some seconds there. */
function goIn(p: Played, h: PenNight, crouch: boolean, near = 7): Played {
  const s = h.hold === 'out' ? walkTo(p, h.gate.inside, { straight: true, seconds: 10 }) : hold(press(p), ROOM_MOVES.gate + 0.1)
  return hold(walkTo(s, h.keeps?.at ?? deepIn(h, 8), { within: near, seconds: 40, crouch }), 4, { crouch })
}
/** The first way down to a zone's hall, and him before its door or gone down by it. */
const wayTo = (act: BreachAct, z: number): HallWay => act.level.rooms![z]!.ways[0]!
function down(p: Played, w: HallWay): Played {
  const s = placed(p, w.door.before)
  const at: Played = { ...s, act: { ...s.act, breach: { ...s.act.breach, player: { ...s.act.breach.player, feet: groundAt(s.act.level, w.door.before), yaw: w.door.facing } } } }
  return hold(waitUntil(press(at), (x) => x.act.breach.rooms!.move === undefined, 6), 0.1)
}

describe('the switch off', () => {
  it('the map\'s night without rooms has none of it, and its sensors', () => {
    const plain = withWay(today('compact'), 'map')
    expect(plain.level.rooms).toBeUndefined()
    expect(plain.breach.rooms).toBeUndefined()
    expect(plain.level.relays.every((r) => r.zone === undefined)).toBe(true)
  })
})

describe('the zones (R234), on every test park', () => {
  const nights: [string, BreachAct][] = [
    ...REFERENCE_PARK_NAMES.flatMap((n): [string, BreachAct][] => [[n, n === 'compact' ? compact : roomed(today(n))], [`${n} 2`, roomed(today(n, 2))]]),
  ]
  it('as many as the pens make, each with at least two ways in that differ, and one all-clear a zone in place of the sensors', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 9, 12, 13, 15, 20].map(zonesFor)).toEqual([1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5])
    for (const [name, { level }] of nights) {
      const all = level.rooms!
      // As many as the pens make, or fewer where they would lie too far apart to walk (ZONES.tourMetres), never under three from six pens.
      const most = zonesFor(level.animals.length)
      expect(all.length, name).toBeLessThanOrEqual(most)
      expect(all.length, name).toBeGreaterThanOrEqual(Math.min(most, ZONES.least))
      expect(all.flatMap((r) => r.pens.map((h) => h.pen)).sort((a, b) => a - b), name).toEqual(level.animals.map((a) => a.pen).sort((a, b) => a - b))
      expect(level.relays.map((r) => r.zone), name).toEqual(all.map((_, z) => z))
      expect(level.doorRelays, name).toEqual(level.relays.map((r) => r.id))
      expect(level.geometry.colliders.some((c) => c.id.startsWith('relay:')), name).toBe(false)
      for (const r of all) {
        expect(r.pens.length, name).toBeGreaterThanOrEqual(ZONES.leastPens)
        const kinds = new Set(r.pens.map((h) => h.hold))
        // A pen held on its round is two ways: waited out, or shot or stunned.
        expect(kinds.size + (kinds.has('held') ? 1 : 0), `${name}: ${[...kinds].join()}`).toBeGreaterThanOrEqual(2)
        expect(r.pens.every((h) => h.hold === 'out' || h.hold === 'kept'), name).toBe(false)
      }
    }
  })
  it('every pen is reached by its keepers\' gate from the night\'s door, and every hall by its own door and the passage behind it', () => {
    for (const [name, { level }] of nights) {
      const door = cellCentreWorld(level.door, level.cellWorldMetres)
      const seen = reached(level, PERSON, { ...door, y: groundAt(level, door) })
      for (const r of level.rooms!) {
        for (const h of r.pens) {
          const by = h.fence === 'whole' ? onFoot(h).outside : h.gate.inside
          expect(isReached(level, seen, { ...by, y: groundAt(level, by) }), `${name} pen ${h.pen}`).toBe(true)
        }
        expect(r.ways.length, name).toBeGreaterThan(0)
        for (const w of r.ways) {
          expect(isReached(level, seen, { ...w.door.before, y: groundAt(level, w.door.before) }), `${name} door ${w.id}`).toBe(true)
          for (const [a, b] of [...tunnelLegs(w), [w.mouth, r.room.at] as const, [r.room.at, r.lever.at] as const]) for (let t = 0; t <= 1; t += 0.05) expect(clearBelow(r, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }), `${name} way ${w.id}`).toBe(true)
        }
      }
    }
  })
  // Found by a scripted player (exposed, seed 2): an empty pen's bent gate stood in the bay its big gate hangs in, which is laid without a gap for it.
  it('an empty pen\'s bent gate is walked through, and a shut one only by its latch', () => {
    for (const name of ['exposed', 'sprawling'] as const) {
      const act = nights.find(([k]) => k === `${name} 2`)![1]
      const n = night(act, rooms[0]!.pens[0]!)
      const whole = act.level.rooms!.flatMap((r) => r.pens).filter((h) => h.fence === 'whole')
      // Every bent gate, and two shut ones.
      for (const h of [...whole.filter((x) => x.hold === 'out'), ...whole.filter((x) => x.hold !== 'out').slice(0, 2)]) {
        const p = walkTo(placed(n, onFoot(h).outside), h.gate.inside, { straight: true, within: 0.3, seconds: 2 })
        expect(distance(p.act.breach.player.at, h.gate.inside) <= 0.3, `${name} pen ${h.pen} ${h.hold}`).toBe(h.hold === 'out')
      }
    }
  })
  // Found as the land came under the rooms (2026-12-22): a gate's fence stood on the wall over it, so a pair walked out under it, and out by the slope beside a ramp.
  it('what is kept in a pen has no way out of it, nor any other hunter a way in, and its round lies on ground it walks', () => {
    for (const [name, { level }] of nights) for (const r of level.prowl!.rounds) {
      if (r.pen === undefined) continue
      const h = level.rooms![r.pen.zone]!.pens[r.pen.n]!
      const g = HUNTER(level.packs.find((p) => p.id === r.pack)!.species)
      const out = { ...onFoot(h).outside, y: groundAt(level, onFoot(h).outside) }
      const inside = reached(level, g, r.home)
      expect(isReached(level, inside, out), `${name} pen ${h.pen}`).toBe(false)
      expect(isReached(level, reached(level, g, out), r.home), `into ${name} pen ${h.pen}`).toBe(false)
      expect(r.ring.filter((p) => !isReached(level, inside, p, 2)), `${name} pen ${h.pen}`).toEqual([])
    }
  }, 120_000)
})

describe('the ways in (R235)', () => {
  it('asleep: run up to they wake, warned by a sigh; crouched, they sleep on', () => {
    const act = nightWith('asleep')
    const { z, i, h } = find(act, 'asleep')
    const start = placed(night(act, h), onFoot(h).outside)
    const loud = hold(walkTo(hold(press(start), ROOM_MOVES.gate + 0.1), h.keeps!.at, { within: 4, seconds: 20, sprint: true }), 1)
    expect(eventsOf(loud, 'stirs').length).toBeGreaterThan(0)
    expect(eventsOf(loud, 'wakes').length).toBe(1)
    expect(zoneOf(loud, z).risen[i]).not.toBeNull()
    const quiet = goIn(start, h, true)
    expect(distance(quiet.act.breach.player.at, h.keeps!.at)).toBeLessThan(9)
    expect(eventsOf(quiet, 'wakes')).toEqual([])
    expect(mindOf(quiet, h).knows).toBe('unaware')
  }, 120_000)

  it('held: watched through the fence it lifts its head and comes no nearer than its wall; waited out it knows of nobody; walked in on, it barks and growls before it bites', () => {
    const { h } = find(compact, 'held')
    const start = placed(night(compact, h), onFoot(h).outside)
    // Its pair is kept: nobody outside is ever hunted.
    let q = start
    for (let t = 0; t < 90 * TICK_HZ; t++) {
      q = tick(q, IDLE_INPUT)
      // 'ending': it has nosed at him long enough and lets him go (300).
      expect(['unaware', 'curious', 'searching', 'givingUp', 'ending']).toContain(mindOf(q, h).knows)
    }
    expect(eventsOf(q, 'hurt')).toEqual([])
    const p = waitUntil(start, (s) => [0, 3, 6, 9].every((sec) => {
      const at = roundLater(s.act.level, mindOf(s, h), sec)
      return at !== null && distance(at, h.gate.inside) > 30
    }) && keepers(s, h).every((a) => distance(a.at, h.gate.inside) > 30), 200)
    const waited = hold(press(p), ROOM_MOVES.gate + 0.1)
    expect(distance(waited.act.breach.player.at, h.gate.inside)).toBeLessThan(0.5)
    expect(eventsOf(waited, 'hurt')).toEqual([])
    q = waitUntil(start, (s) => keepers(s, h).some((a) => distance(a.at, h.gate.inside) < 22), 200)
    let barked = -1
    let hurt = -1
    for (let t = 0; t < 40 * TICK_HZ && hurt < 0; t++) {
      const from = q.events.length
      q = tick(q, t === 0 ? using(q) : IDLE_INPUT)
      for (const e of q.events.slice(from)) {
        if (e.kind === 'prowl' && e.what === 'bark' && barked < 0) barked = t
        if (e.kind === 'hurt') hurt = t
      }
    }
    expect(barked).toBeGreaterThanOrEqual(0)
    expect(hurt).toBeGreaterThan(barked + 1.5 * TICK_HZ)
  })

  it('a large animal of a pen: a round from outside puts it down for its stun, and it then keeps off', () => {
    const act = nightWith('held', true)
    const large = find(act, 'held', true).h
    let p = placed(night(act, large), large.gate.outside)
    const id = keepers(p, large)[0]!.id
    for (let s = 0; s < 150 && p.act.breach.actors[id]!.mode !== 'stunned'; s++) p = shoot(p, id, 32, 1)
    expect(p.act.breach.actors[id]!.mode).toBe('stunned')
    const inIt = hold(press(p), 6)
    expect(distance(inIt.act.breach.player.at, large.gate.inside)).toBeLessThan(0.5)
    expect(eventsOf(inIt, 'hurt')).toEqual([])
    expect(inIt.act.breach.actors[id]!.mode === 'dead').toBe(false)
  }, 120_000)
})

// Found playing it (2026-12-22): the hand lay on the rungs whichever way you looked, and you came off the ladder with your nose to a wall.
it('down at the foot of the stair the hall is before him; its door is behind him, and under his hand once he turns to it', () => {
  const w = wayTo(compact, 0), p = down(night(compact, rooms[0]!.pens.find((x) => x.keeps === undefined)), w), b = p.act.breach
  expect(b.player.underground).toBe(w.id)
  const [from, foot] = tunnelLegs(w).at(-1)!
  expect(distance(add(b.player.at, scale(forward(b.player.yaw), 1)), from)).toBeLessThan(distance(foot, from) - 0.9)
  // 600: on the landing his first lamp hangs there; with that in his fist nothing is before his hand.
  expect(usableOf(p.act.level, b)).toMatchObject({ kind: 'rounds', rounds: { what: 'lamp' } })
  expect(usableOf(p.act.level, { ...b, hands: { ...b.hands!, lamp: { on: true, at: b.tick } } })).toBeNull()
  expect(usableOf(p.act.level, tick(p, { ...using(p), use: false }).act.breach)?.kind).toBe('way')
})

describe('the terminal of a zone\'s sensor (R236, R447)', () => {
  const z = 0, h = wayTo(compact, z)
  const room = rooms[z]!
  it('one press, and its wires come out by themselves; let go of they slide back; the horns bark from the mast at each pull, and the pens\' animals go to their gates', () => {
    let p = hold(press(placed(night(compact), room.lever.at, h)), 5)
    expect(eventsOf(p, 'wires').map((e) => e.what).filter((w) => w !== 'feels')).toEqual(['in', 'gives'])
    const half = zoneOf(p, z).lever
    expect(half).toBeGreaterThan(TERMINAL.pulls[0]!)
    // Pressed again, he lets go, and by that press nothing begins.
    p = hold(p, 0.5, { use: true })
    expect([p.act.breach.rooms!.arm, eventsOf(p, 'wires').at(-1)!.what]).toEqual([undefined, 'letsGo'])
    expect(zoneOf(p, z).lever).toBeCloseTo(half - 0.5 * TERMINAL.slides, 0)
    p = hold(press(hold(p, 3)), TERMINAL.seconds + 1.5)
    expect(zoneOf(p, z).thrownAt).toBeDefined()
    expect(p.act.breach.relaysOn[z]).toBe(true)
    expect(eventsOf(p, 'sensorOut').map((e) => [e.done, e.needed])).toEqual([[1, rooms.length]])
    expect(p.events.filter((e) => e.kind === 'noise' && e.noise.kind === 'relay').length).toBeGreaterThanOrEqual(3)
    for (const [k, x] of room.pens.entries()) if (x.keeps !== undefined) expect(keepers(p, x).filter((a) => a.mode !== 'dead').every((a) => waitsAt(p.act.breach, a, { zone: z, n: k }))).toBe(true)
    expect(eventsOf(p, 'gateOpens')).toEqual([])
  })
  it('a step back lets go of it as well, his gun is silent while his arm is behind it, and he stands still there', () => {
    const p = hold(press(placed(night(compact), room.lever.at, h)), 2.5), at = p.act.breach.player.at
    const shoots = tick(hold(p, 0.5, { fire: true }), IDLE_INPUT)
    expect([shoots.act.breach.rounds, shoots.act.breach.rooms!.arm?.zone]).toEqual([p.act.breach.rounds, z])
    expect(distance(hold(p, 0.5, { moveZ: 1 }).act.breach.player.at, at)).toBeLessThan(0.05)
    expect(hold(p, 0.2, { moveZ: -1 }).act.breach.rooms!.arm).toBeUndefined()
  })
  // The owner, 2026-12-27: "I like the scene with the eggs where the character keeps glancing back over their shoulder."
  it('his head goes round over his shoulder by itself, twice, and is on the glass as the last of it gives; a mouse that moves has it for itself', () => {
    const off = (q: Played): number => Math.abs(wrapAngle(q.act.breach.player.yaw - room.lever.facing))
    let p = press(placed(night(compact), room.lever.at, h)), turns = 0, was = false
    for (let i = 0; i < 14 * TICK_HZ && zoneOf(p, z).thrownAt === undefined; i++) { p = tick(p, IDLE_INPUT); const back = off(p) > 1.9; if (back && !was) turns += 1; was = back }
    expect([turns, zoneOf(p, z).thrownAt !== undefined, off(p) < 0.35]).toEqual([2, true, true])
    // He looks to his left and stays there.
    let q = hold(press(placed(night(compact), room.lever.at, h)), 1.2)
    for (let i = 0; i < 10; i++) q = tick(q, { ...IDLE_INPUT, yawDelta: 0.1 })
    const his = q.act.breach.player.yaw
    expect(Math.abs(wrapAngle(hold(q, 1).act.breach.player.yaw - his))).toBeLessThan(1e-6)
  })
  // Playtest day-3, 2026-12-26: he let go after six of the ten seconds, with the bolt drawn apart before him, took it for done, and stood at the shut gate a quarter of an hour later. Nothing had said a word.
  it('let go of with the wires half out, he tells himself that they have to come out; and at a gate that is still shut, what holds it', () => {
    const bids = (q: Played): number => eventsOf(q, 'wires').filter((e) => e.bids === true).length
    let p = hold(press(placed(night(compact), room.lever.at, h)), 6)
    expect(bids(p)).toBe(0)
    p = hold(press(p), 4)
    expect(bids(p)).toBe(1)
    expect(eventsOf(p, 'sensorOut')).toEqual([])
    const b = p.act.breach, told: Played = { ...p, act: { ...p.act, breach: { ...b, mapNight: { ...b.mapNight!, lockdown: { tick: b.tick, at: 'airfield' } } } } }
    p = hold(placed(told, fromGateFrame(p.act.level.way!, 0, 1.5)), 30)
    expect(eventsOf(p, 'gateStill')).toHaveLength(1)
  })
  // far-3, 453 to 514 s: he sat under a lid for a minute and gave it up. Its pair lived in a stall, where the round is a strip of ten metres, and once woken walked it for good.
  it('what it drew to a gate goes again, no two of a zone at once; a pair in a stall lies down', () => {
    const base = nightWith('asleep'), { z, i, h } = find(base, 'asleep')
    const act: BreachAct = { ...base, level: { ...base.level, prowl: { ...base.level.prowl!, rounds: base.level.prowl!.rounds.map((r) => (r.pack === h.keeps!.pack ? { ...r, metres: 22 } : r)) } } }
    const room = act.level.rooms![z]!
    let p = waitUntil(press(placed(night(act), room.lever.at, room.ways[0]!)), (q) => zoneOf(q, z).thrownAt !== undefined, TERMINAL.seconds + 4)
    expect(zoneOf(p, z).thrownAt).toBeDefined()
    const left = new Map<number, number>()
    for (let s = 1; s <= TERMINAL.doorSeconds[1] + 1; s++) {
      p = hold(p, 1)
      for (const [k, x] of room.pens.entries()) if (x.keeps !== undefined && !left.has(k) && !keepers(p, x).some((q) => waitsAt(p.act.breach, q, { zone: z, n: k }))) left.set(k, s)
    }
    const at = [...left.values()].sort((x, y) => x - y)
    expect(at.length).toBe(room.pens.filter((x) => x.keeps !== undefined).length)
    expect(at[0]).toBeGreaterThanOrEqual(TERMINAL.doorSeconds[0])
    expect(at.slice(1).every((s, k) => s - at[k]! >= 3)).toBe(true)
    p = hold(p, 25)
    expect(keepers(p, h).every((q) => q.prowl?.does === 'sleeps')).toBe(true)
    expect(zoneOf(p, z).risen[i]).toBeNull()
    expect(mindOf(p, h).up).toBeUndefined()
  })
  it('a keepers\' gate opens to E held as he comes up to it, once', () => {
    const h = compact.level.rooms!.flatMap((r) => r.pens).find((x) => x.fence === 'whole' && x.hold !== 'out')!, g = h.gate, out = scale(sub(g.outside, g.at), 1 / distance(g.outside, g.at)), from = add(g.outside, scale(out, 2.2))
    let p = placed(night(compact), from)
    p = { ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...p.act.breach.player, feet: groundAt(p.act.level, from), yaw: Math.atan2(out.x, out.z) } } } }
    const through = (q: Played): boolean => distance(q.act.breach.player.at, g.inside) < distance(q.act.breach.player.at, g.outside)
    expect(through(p)).toBe(false)
    p = hold(p, 3.5, { use: true })
    expect(through(p), 'in, with E still down').toBe(true)
    expect(through(hold(p, 3, { use: true })), 'and not out again by the same').toBe(true)
  })
  // far-9, 2026-12-27: bitten, down below, a dressing in his pocket, E held for five seconds with his hand at his arm: nothing. The ladder at his back had taken the key on the tick after the press,
  // and it did nothing with it either.
  it('who comes down hurt binds his arm at the foot of the stair', () => {
    const [from, foot] = tunnelLegs(h).at(-1)!, on = scale(sub(foot, from), 1 / distance(from, foot))
    let p = placed(night(compact), add(foot, scale(on, -0.9)), h)
    const b = p.act.breach
    p = { ...p, act: { ...p.act, breach: { ...b, tick: (b.tick + 400) as typeof b.tick, hurt: { at: b.tick, by: 'fall' as const }, hands: { ...b.hands!, roll: true }, player: { ...b.player, yaw: Math.atan2(on.x, on.z) }, actors: b.actors.map((x) => ({ ...x, mode: 'dead' as const, at: { x: 5, z: 5 } })) } } }
    const turned = Array.from({ length: 16 }, (_, k): Played => ({ ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...p.act.breach.player, yaw: (k * Math.PI) / 8 } } } }))
    const away = turned.find((q) => usableOf(q.act.level, q.act.breach)?.kind === 'arm')
    expect(away, 'some way he looks his hand is at his arm').toBeDefined()
    // The key alone: `hold` would turn him to the door.
    p = away!
    for (let t = 0; t < BINDING.own.seconds * TICK_HZ; t++) p = tick(p, { ...IDLE_INPUT, use: true })
    expect(p.act.breach.hurt, 'bound').toBeUndefined()
    expect(p.act.breach.hands!.roll).toBeUndefined()
    expect(p.act.breach.player.underground, 'and still below').toBe(h.id)
  })
  // 2027-01-01 (the night played by hand, C's 1157: hurt and with no dressing, 4.6 m from the right door, twelve seconds of E: "a machine that wants a coin/token/card that I don't have"; whole, he takes the last step at once).
  it('hurt and without a dressing, E held before a door takes him the last step to it, as it does a whole man', () => {
    const from = (metres: number, hurt: boolean, roll: boolean): Played => {
      const at = add(h.door.before, scale(forward(h.door.facing + Math.PI), metres)), s = placed(night(compact), at), b = s.act.breach, { roll: _r, ...hands } = b.hands!
      return { ...s, act: { ...s.act, breach: { ...b, tick: (b.tick + 400) as typeof b.tick, ...(hurt ? { hurt: { at: b.tick, by: 'fall' as const } } : {}), hands: { ...hands, ...(roll ? { roll: true as const } : {}) }, player: { ...b.player, yaw: h.door.facing, feet: groundAt(s.act.level, at) }, actors: b.actors.map((x) => ({ ...x, mode: 'dead' as const, at: { x: 5, z: 5 } })) } } }
    }
    const atIt = (p: Played): boolean => usableOf(p.act.level, p.act.breach)?.kind === 'way', comesTo = (p: Played): boolean => { for (let t = 0; t < 2 * TICK_HZ && !atIt(p); t++) p = tick(p, { ...IDLE_INPUT, use: true }); return atIt(p) }
    const far = [0.4, 0.8, 1.2, 1.6, 2, 2.5, 3].filter((m) => { const p = from(m, false, false); return !atIt(p) && comesTo(p) })
    expect(far.length, 'somewhere a whole man has nothing in reach and E takes him there').toBeGreaterThan(0)
    for (const m of far) expect([comesTo(from(m, true, false)), comesTo(from(m, true, true))], `${m} m off, without a dressing and with one`).toEqual([true, false])
  })
  // Found playing it (2026-12-23): walked on to the end of a tunnel, he went through the ladder's rungs, stood with it at his back, and E did nothing.
  it('a passage walked to its end has its stair in reach', () => {
    for (const x of room.ways) {
      const end = tunnelLegs(x).at(-1)!, on = scale(sub(end[1], end[0]), 1 / distance(end[0], end[1]))
      const p = walkTo(placed(night(compact), add(end[1], scale(on, -3)), x), add(end[1], scale(on, 6)), { straight: true, within: 0.5, seconds: 4 })
      expect(usableOf(p.act.level, tick(p, { ...using(p), use: false }).act.breach)?.kind, `way ${x.id}`).toBe('way')
    }
  })
  // Found playing it (2026-12-22): against the siren's machine of then, at its wheel's left, E did nothing.
  it('answers from either side of it too, and brings him before it', () => {
    const wheel = casingAt(room)
    const right = forward(room.lever.facing - Math.PI / 2)
    for (const side of [-1.5, 1.5]) {
      const p = placed(night(compact), add(wheel, scale(right, side)), h)
      expect(usableOf(p.act.level, tick(p, { ...using(p), use: false }).act.breach)?.kind, `${side} m`).toBe('terminal')
      expect(distance(hold(press(p), 2.6).act.breach.player.at, standsAt(room)), `${side} m`).toBeLessThan(TERMINAL.stands.near)
    }
  })
  it('the last one opens the town\'s gate, and the night ends there', () => {
    let p = placed(night(compact, room.pens.find((x) => x.keeps === undefined)), room.lever.at, h)
    p = { ...p, act: { ...p.act, breach: { ...p.act.breach, relaysOn: p.act.breach.relaysOn.map((_, i) => i !== z) } } }
    p = waitUntil(press(p), (q) => zoneOf(q, z).thrownAt !== undefined, TERMINAL.seconds + 4)
    // R335: its bolts are drawn far off, it opens as you come to it, and you walk out over its line on your own feet.
    expect(eventsOf(p, 'gateUnlocks').length).toBe(1)
    expect(eventsOf(p, 'gateOpens')).toEqual([])
    const way = compact.level.way!
    p = walkTo(placed(p, fromGateFrame(way, 0, 12)), fromGateFrame(way, 0, -3), { straight: true, within: 0.5, seconds: 12 })
    expect(eventsOf(p, 'gateOpens').length).toBe(1)
    // Out by accident is not out (far-3, 2026-12-23): whoever stands there is let look at the shut leaves for as long as he likes, and the night ends as he goes on.
    p = hold(p, 16)
    expect(p.ended).toBeNull()
    p = walkTo(p, fromGateFrame(way, 0, -30), { straight: true, within: 0.5, seconds: 14 })
    expect(p.ended).toBe('ended')
  })
})

describe('a lost night (R236; 09 rule 8)', () => {
  it('begins again in the last room reached, with the rounds and men you came into it with and the sensors that are out still out', () => {
    const z = 0, h = wayTo(compact, z)
    const room = rooms[z]!
    let p = placed(night(compact), h.at, h)
    p = { ...p, act: { ...p.act, breach: { ...p.act.breach, rounds: 5, relaysOn: p.act.breach.relaysOn.map((_, i) => i === (z + 1) % rooms.length) } } }
    for (const [mouth] of [...tunnelLegs(h)].reverse()) p = walkTo(p, mouth, { within: 0.4, seconds: 90 })
    p = walkTo(p, room.room.at, { within: 1, seconds: 20 })
    expect(eventsOf(p, 'roomEntered').length).toBe(1)
    expect(p.act.breach.rooms!.last?.zone).toBe(z)
    // Up in a held pen beside its pair, hurt and with nobody left, until the night is lost.
    const held = find(compact, 'held').h
    p = placed(p, keepers(p, held)[0]!.at)
    p = { ...p, act: { ...p.act, breach: { ...p.act.breach, rounds: 0, withYou: [], hurt: { at: p.act.breach.tick, by: 'headline' } } } }
    p = waitUntil(p, (s) => eventsOf(s, 'reloaded').length > 0, 60)
    const b = p.act.breach
    expect(eventsOf(p, 'reloaded').length).toBe(1)
    expect(b.player.underground).toBe(h.id)
    expect(distance(b.player.at, room.room.at)).toBeLessThan(0.5)
    expect(b.rounds).toBe(5)
    expect(b.relaysOn[(z + 1) % rooms.length]).toBe(true)
    expect(b.hurt).toBeUndefined()
    expect(b.attention.every((a) => a.state === 'ignoring')).toBe(true)
  })
})

describe('below', () => {
  // Found by a scripted player (exposed, seed 2): coming out of a tunnel close to one side and pressing on aslant, it stood at the mouth for the night.
  it('a tunnel\'s mouth is walked out of aslant, from either side of it', () => {
    for (const r of rooms) {
      for (const h of r.ways) {
        const [mouth, next] = tunnelLegs(h)[0]!
        const l = distance(mouth, next)
        const out = { x: (mouth.x - next.x) / l, z: (mouth.z - next.z) / l }
        for (const side of [1, -1]) {
          const across = { x: -out.z * side, z: out.x * side }
          const start = { x: mouth.x - out.x * 0.4 + across.x * 0.8, z: mouth.z - out.z * 0.4 + across.z * 0.8 }
          const goal = { x: mouth.x + out.x * 2 + across.x * 5, z: mouth.z + out.z * 2 + across.z * 5 }
          const p = walkTo(placed(night(compact), start, h), goal, { within: 1.5, seconds: 6 })
          expect(distance(p.act.breach.player.at, start), `way ${h.id} side ${side}`).toBeGreaterThan(1.5)
        }
      }
    }
  })
})
