/**
 * home/rooms, 2026-12-22 (R234 to R236; docs/design/round-11/rooms.md): the night of rooms on the test parks and islands as the test door
 * makes it (`&way=map&night=one`): the zones and what they promise, each way into a pen, the watched hatch, the wound all-clear
 * and the gate it opens, the lost night in the last room reached; and the switch off.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { PenHold, ZoneHatch } from '../../contract/room.ts'
import { BINDING } from '../data/ownHands.ts'
import { KEEPER_EARS, ROOM, ROOM_MOVES, ZONES } from '../data/room.ts'
import { TERMINAL } from '../data/terminal.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { islandNight } from '../island/night.ts'
import { newRisk } from '../park/newPark.ts'
import { eventsOf, fromCheckpoint, hold, press, shoot, tick, using, waitUntil, walkTo, type Played } from '../scripted/roomBot.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_ISLAND_NAMES, referenceIsland } from '../testing/islands.ts'
import { REFERENCE_PARK_NAMES, referencePark, type ReferenceParkName } from '../testing/referenceParks.ts'
import { roundLater } from './animals/prowl.ts'
import { HUNTER, isReached, PERSON, reached } from '../ground/ways.ts'
import { groundAt } from '../ground/world.ts'
import { fromGateFrame } from './gateLeave.ts'
import { waitsAt } from './rooms.ts'
import { withWay } from './mapNight.ts'
import { withOneNight } from './oneNight.ts'
import { clearBelow, casingAt, tunnelLegs } from './roomPlace.ts'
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
    if (act.level.rooms!.some((r) => r.hatches.some((h) => h.hold === hold_ && (h.keeps === undefined || (h.keeps.pack === null) === large)))) return act
  }
  throw new Error(`no ${hold_} pen`)
}
/** The first pen of that night, kept by a pair (or, asked for, by its own large animal). */
const find = (act: BreachAct, hold_: PenHold, large = false): { z: number; i: number; h: ZoneHatch } => {
  for (const [z, r] of act.level.rooms!.entries()) for (const [i, h] of r.hatches.entries()) if (h.hold === hold_ && (h.keeps === undefined || (h.keeps.pack === null) === large)) return { z, i, h }
  throw new Error(`no ${hold_} pen`)
}
/** The night from its checkpoint, every animal dead but the keepers of `h` (all of them alive with none given). */
function night(act: BreachAct, h?: ZoneHatch): Played {
  const p = fromCheckpoint(act)
  if (h === undefined) return p
  const mine = (a: BreachAct['breach']['actors'][number]): boolean => h.keeps !== undefined && (h.keeps.pack === null ? a.pack === null && a.pen === h.pen : a.pack === h.keeps.pack)
  return { ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((a) => (mine(a) ? a : { ...a, mode: 'dead' as const })) } } }
}
const placed = (p: Played, at: Vec2, under: ZoneHatch | null = null): Played => {
  const { feet: _f, fell: _d, ...player } = p.act.breach.player
  return { ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...player, at: { x: at.x, z: at.z }, inside: null, underground: under === null ? null : under.pen } } } }
}
const mindOf = (p: Played, h: ZoneHatch) => p.act.breach.prowl!.find((m) => m.pack === h.keeps!.pack)!
const keepers = (p: Played, h: ZoneHatch) => p.act.breach.actors.filter((a) => h.keeps !== undefined && (h.keeps.pack === null ? a.pack === null && a.pen === h.pen : a.pack === h.keeps.pack))
const zoneOf = (p: Played, z: number) => p.act.breach.rooms!.zones[z]!
/** Through the gate, to the hatch, its wheel and down, crouched or not. */
function goIn(p: Played, h: ZoneHatch, crouch: boolean): Played {
  let s = h.hold === 'out' ? walkTo(p, h.gate.inside, { straight: true, seconds: 10 }) : hold(press(p), ROOM_MOVES.gate + 0.1)
  s = walkTo(s, h.at, { straight: true, within: 2, seconds: 15, crouch })
  for (let i = 0; i < 12 * TICK_HZ && s.act.breach.player.underground === null; i++) s = tick(s, { ...using(s), crouch })
  return hold(waitUntil(s, (x) => x.act.breach.rooms!.move === undefined, 6), 0.1)
}

describe('the switch off', () => {
  it('the map\'s night without rooms has none of it, and its sensors', () => {
    const plain = withWay(today('compact'), 'map')
    expect(plain.level.rooms).toBeUndefined()
    expect(plain.breach.rooms).toBeUndefined()
    expect(plain.level.relays.every((r) => r.zone === undefined)).toBe(true)
  })
})

describe('the zones (R234), on every test park and island', () => {
  const nights: [string, BreachAct][] = [
    ...REFERENCE_PARK_NAMES.flatMap((n): [string, BreachAct][] => [[n, n === 'compact' ? compact : roomed(today(n))], [`${n} 2`, roomed(today(n, 2))]]),
    ...REFERENCE_ISLAND_NAMES.map((n): [string, BreachAct] => {
      const game = referenceIsland(n)
      return [n, roomed(atTheDoor(cutAt({ version: 1, act: 'build', seed: game.seed as Seed, park: islandNight(game.island).state, risk: newRisk(), round: 'seriesA' }).act))]
    }),
  ]
  it('as many as the pens make, each with at least two ways in that differ, and one all-clear a zone in place of the sensors', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 9, 12, 13, 15, 20].map(zonesFor)).toEqual([1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5])
    for (const [name, { level }] of nights) {
      const all = level.rooms!
      // As many as the pens make, or fewer where they would lie too far apart to walk (ZONES.tourMetres), never under three from six pens.
      const most = zonesFor(level.animals.length)
      expect(all.length, name).toBeLessThanOrEqual(most)
      expect(all.length, name).toBeGreaterThanOrEqual(Math.min(most, ZONES.least))
      expect(all.flatMap((r) => r.hatches.map((h) => h.pen)).sort((a, b) => a - b), name).toEqual(level.animals.map((a) => a.pen).sort((a, b) => a - b))
      expect(level.relays.map((r) => r.zone), name).toEqual(all.map((_, z) => z))
      expect(level.doorRelays, name).toEqual(level.relays.map((r) => r.id))
      expect(level.geometry.colliders.some((c) => c.id.startsWith('relay:')), name).toBe(false)
      for (const r of all) {
        expect(r.hatches.length, name).toBeGreaterThanOrEqual(ZONES.leastPens)
        const kinds = new Set(r.hatches.map((h) => h.hold))
        // A pen held on its round is two ways: waited out, or shot or stunned.
        expect(kinds.size + (kinds.has('held') ? 1 : 0), `${name}: ${[...kinds].join()}`).toBeGreaterThanOrEqual(2)
        expect(r.hatches.every((h) => h.hold === 'out' || h.hold === 'kept'), name).toBe(false)
      }
    }
  })
  it('every pen is reached: its keeper\'s gate from the night\'s door, its hatch through the gate, and its room by its tunnel', () => {
    for (const [name, { level }] of nights) {
      const door = cellCentreWorld(level.door, level.cellWorldMetres)
      const seen = reached(level, PERSON, { ...door, y: groundAt(level, door) })
      for (const r of level.rooms!) {
        for (const h of r.hatches) {
          const by = h.fence === 'whole' ? h.gate.outside : h.at
          expect(isReached(level, seen, { ...by, y: groundAt(level, by) }), `${name} pen ${h.pen}`).toBe(true)
          for (const [a, b] of [...tunnelLegs(h), [h.mouth, r.room.at] as const, [r.room.at, r.lever.at] as const]) for (let t = 0; t <= 1; t += 0.05) expect(clearBelow(r, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }), `${name} pen ${h.pen}`).toBe(true)
        }
      }
    }
  })
  // Found by a scripted player (exposed, seed 2): an empty pen's bent gate stood in the bay its big gate hangs in, which is laid without a gap for it.
  it('an empty pen\'s bent gate is walked through, and a shut one only by its latch', () => {
    for (const name of ['exposed', 'sprawling'] as const) {
      const act = nights.find(([k]) => k === `${name} 2`)![1]
      const n = night(act, rooms[0]!.hatches[0]!)
      const whole = act.level.rooms!.flatMap((r) => r.hatches).filter((h) => h.fence === 'whole')
      // Every bent gate, and two shut ones.
      for (const h of [...whole.filter((x) => x.hold === 'out'), ...whole.filter((x) => x.hold !== 'out').slice(0, 2)]) {
        const p = walkTo(placed(n, h.gate.outside), h.gate.inside, { straight: true, within: 0.3, seconds: 2 })
        expect(distance(p.act.breach.player.at, h.gate.inside) <= 0.3, `${name} pen ${h.pen} ${h.hold}`).toBe(h.hold === 'out')
      }
    }
  })
  // Found as the land came under the rooms (2026-12-22): a gate's fence stood on the wall over it, so a pair walked out under it, and out by the slope beside a ramp.
  it('what is kept in a pen has no way out of it, nor any other hunter a way in, and its round lies on ground it walks', () => {
    for (const [name, { level }] of nights) for (const r of level.prowl!.rounds) {
      if (r.pen === undefined) continue
      const h = level.rooms![r.pen.zone]!.hatches[r.pen.hatch]!
      const g = HUNTER(level.packs.find((p) => p.id === r.pack)!.species)
      const out = { ...h.gate.outside, y: groundAt(level, h.gate.outside) }
      const inside = reached(level, g, r.home)
      expect(isReached(level, inside, out), `${name} pen ${h.pen}`).toBe(false)
      expect(isReached(level, reached(level, g, out), r.home), `into ${name} pen ${h.pen}`).toBe(false)
      expect(r.ring.filter((p) => !isReached(level, inside, p, 2)), `${name} pen ${h.pen}`).toEqual([])
      // And goes round the hatch, which held a pair a minute at a time where it stood on the line (compact pen 6).
      const near = r.ring.map((p, i) => Math.min(...[0, 0.25, 0.5, 0.75].map((t) => { const q = r.ring[(i + 1) % r.ring.length]!; return distance({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t }, h.at) })))
      if (r.habit === 'rounds') expect(Math.min(...near), `${name} pen ${h.pen}`).toBeGreaterThan(1.1)
    }
  }, 120_000)
})

describe('the hatch\'s wheel answers', () => {
  const h = rooms[0]!.hatches[0]!
  const out = { x: h.gate.at.x - h.at.x, z: h.gate.at.z - h.at.z }
  const long = Math.hypot(out.x, out.z)
  /** `metres` from the hatch toward its gate, `aside` to one side, looking `off` degrees away from its middle. */
  const at = (metres: number, aside: number, off: number): Played => {
    const p = { x: h.at.x + (out.x * metres - out.z * aside) / long, z: h.at.z + (out.z * metres + out.x * aside) / long }
    const s = placed(night(compact, h), p)
    const yaw = Math.atan2(-(h.at.x - p.x), -(h.at.z - p.z)) + (off * Math.PI) / 180
    return { ...s, act: { ...s.act, breach: { ...s.act.breach, player: { ...s.act.breach.player, yaw, feet: groundAt(s.act.level, p) } } } }
  }
  const E = { ...IDLE_INPUT, use: true }
  // Playtest one-2, 545 to 550 and 721 to 723: E pressed with a raptor behind him, the wheel in the middle of the picture a step too far off, then at the
  // frame's edge beside him; nothing happened, and he was bitten both times.
  it.each([['a step off, in the middle of the picture', 3.6, 0, 0], ['beside him, at the edge of the picture', 0.6, 1.3, 58]] as const)('%s', (_, metres, aside, off) => {
    let s = at(metres, aside, off)
    for (let i = 0; i < TICK_HZ; i++) s = tick(s, E)
    expect(zoneOf(s, 0).wheels[0]!).toBeGreaterThan(0.9)
    // Its hands on it, he has gone up to it.
    expect(distance(s.act.breach.player.at, h.at)).toBeLessThan(2.7)
  })
  // One-3, 382 to 385: "my face against the hatch's side, wheel clicking, nothing to see".
  it.each([['from behind its block', -2.4, 0, 0], ['with his back to it', 1.3, 0, 150]] as const)('but not %s', (_, metres, aside, off) => {
    let s = at(metres, aside, off)
    for (let i = 0; i < TICK_HZ; i++) s = tick(s, E)
    expect(zoneOf(s, 0).wheels[0]!).toBe(0)
  })
})

describe('the ways in (R235)', () => {
  it('asleep: rushed, the wheel wakes them, warned by a sigh; crouched, they sleep on', () => {
    const act = nightWith('asleep')
    const { z, i, h } = find(act, 'asleep')
    const start = placed(night(act, h), h.gate.outside)
    const loud = goIn(start, h, false)
    expect(eventsOf(loud, 'stirs').length).toBeGreaterThan(0)
    expect(eventsOf(loud, 'wakes').length).toBe(1)
    expect(zoneOf(loud, z).risen[i]).not.toBeNull()
    const quiet = goIn(start, h, true)
    expect(quiet.act.breach.player.underground).toBe(h.pen)
    expect(eventsOf(quiet, 'wakes')).toEqual([])
    expect(mindOf(quiet, h).knows).toBe('unaware')
  }, 120_000)

  it('held: watched through the fence it lifts its head and comes no nearer than its wall; waited out it knows of nobody; walked in on, it barks and growls before it bites', () => {
    const { h } = find(compact, 'held')
    const start = placed(night(compact, h), h.gate.outside)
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
      return at !== null && distance(at, h.at) > 30
    }) && keepers(s, h).every((a) => distance(a.at, h.at) > 30), 200)
    const waited = goIn(p, h, true)
    expect(waited.act.breach.player.underground).toBe(h.pen)
    expect(eventsOf(waited, 'hurt')).toEqual([])
    q = waitUntil(start, (s) => keepers(s, h).some((a) => distance(a.at, h.at) < 22), 200)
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
    const down = goIn(p, large, false)
    expect(down.act.breach.player.underground).toBe(large.pen)
    expect(eventsOf(down, 'hurt')).toEqual([])
    expect(down.act.breach.actors[id]!.mode === 'dead').toBe(false)
  }, 120_000)
})

describe('the watched hatch (R235; 09 rule 7)', () => {
  it('what woke as you went down waits at that hatch, is there under the lid, and warns and comes if you climb out by it', () => {
    const act = nightWith('asleep')
    const { h } = find(act, 'asleep')
    let p = goIn(placed(night(act, h), h.gate.outside), h, false)
    p = hold(p, 6)
    expect(mindOf(p, h).knows).toBe('guarding')
    expect(keepers(p, h).every((a) => distance(a.at, h.at) < 5 && a.prowl?.does === 'guards')).toBe(true)
    // At the ladder's foot: up under the lid (E), and down again (crouch).
    p = tick(p, { ...IDLE_INPUT, pitchDelta: -0.6 })
    p = hold(tick(p, using(p)), ROOM_MOVES.peek + 0.2)
    expect(p.act.breach.rooms!.peek).toBeDefined()
    // You looked down the ladder a moment ago: the first look out is level, along the ground and not at it.
    expect(Math.abs(p.act.breach.player.pitch)).toBeLessThan(0.02)
    expect(p.act.breach.player.underground).toBe(h.pen)
    p = hold(tick(p, { ...IDLE_INPUT, crouch: true }), ROOM_MOVES.back + 0.2)
    expect(p.act.breach.rooms!.peek).toBeUndefined()
    p = hold(tick(p, using(p)), ROOM_MOVES.peek + 0.2)
    p = hold(press(p), ROOM_MOVES.up + 0.2)
    expect(p.act.breach.player.underground).toBeNull()
    expect(['curious', 'coming']).toContain(mindOf(p, h).knows)
    p = hold(p, 8)
    expect(eventsOf(p, 'hurt').length).toBeGreaterThan(0)
  })
})

// Found playing it (2026-12-22): crouched on the way to the ladder, E took you up to the lid and at once down again.
it('C held as you come up to the lid leaves you there; let go and pressed again it takes you down', () => {
  const { h } = find(compact, 'out')
  const crouch = { crouch: true }
  let p = goIn(placed(night(compact, h), h.gate.outside), h, false)
  p = hold(tick(p, { ...using(p), ...crouch }), ROOM_MOVES.peek + 1, crouch)
  expect(p.act.breach.rooms!.peek).toBeDefined()
  p = hold(p, 0.2)
  expect(p.act.breach.rooms!.peek).toBeDefined()
  p = hold(p, ROOM_MOVES.back + 0.2, crouch)
  expect(p.act.breach.rooms!.peek).toBeUndefined()
  expect(p.act.breach.player.underground).toBe(h.pen)
})

// Playtest day-6, 2026-12-27 (565): "after the hatch my way was blocked by the open lid itself and I walked into it in the dark", an animal charging: he had turned from her, to the lid, and climbed out.
it('out of a hatch he can run on the way he looks: whoever looks back over its lid comes out beside it on that side, his face off it', () => {
  const { h } = find(compact, 'out')
  for (const look of [0, 1.4, -1.4, 2.2, -2.2, 3, -3]) {
    let p = goIn(placed(night(compact, h), h.gate.outside), h, false)
    p = hold(tick(p, using(p)), ROOM_MOVES.peek + 0.2)
    p = tick(p, { ...IDLE_INPUT, yawDelta: h.facing + look - p.act.breach.player.yaw })
    p = hold(tick(p, { ...IDLE_INPUT, use: true }), ROOM_MOVES.up + 0.2)
    expect(p.act.breach.player.underground).toBeNull()
    const from = p.act.breach.player.at
    for (let t = 0; t < 0.8 * TICK_HZ; t++) p = tick(p, { ...IDLE_INPUT, moveZ: 1, sprint: true })
    expect(distance(p.act.breach.player.at, from), `${look}`).toBeGreaterThan(2.5)
    // To the side he looked to, and no farther round than off the lid.
    if (look !== 0) expect(Math.sign(Math.sin(p.act.breach.player.yaw - h.facing)), `${look}`).toBe(Math.sign(look))
  }
})

// Found playing it (2026-12-22): the hand lay on the rungs whichever way you looked, and you came off the ladder with your nose to a wall.
it('off a ladder you face along its tunnel; its rungs are behind you, and under your hand once you turn to them', () => {
  const { h } = find(compact, 'out')
  const p = goIn(placed(night(compact, h), h.gate.outside), h, false)
  const b = p.act.breach
  const [from, foot] = tunnelLegs(h).at(-1)!
  const ahead = add(b.player.at, scale(forward(b.player.yaw), 1))
  expect(distance(ahead, from)).toBeLessThan(distance(foot, from) - 0.9)
  // 600: on the landing his first lamp hangs there; with that in his fist nothing is before his hand.
  expect(usableOf(p.act.level, b)).toMatchObject({ kind: 'rounds', rounds: { what: 'lamp' } })
  expect(usableOf(p.act.level, { ...b, hands: { ...b.hands!, lamp: { on: true, at: b.tick } } })).toBeNull()
  expect(usableOf(p.act.level, tick(p, { ...using(p), use: false }).act.breach)?.kind).toBe('ladder')
})

describe('the terminal of a zone\'s sensor (R236, R447)', () => {
  const { z, h } = find(compact, 'out')
  const room = rooms[z]!
  it('one press, and its wires come out by themselves; let go of they slide back; the horns bark from the mast at each pull, and the pens\' animals go to their hatches', () => {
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
    for (const [k, x] of room.hatches.entries()) if (x.keeps !== undefined) expect(keepers(p, x).filter((a) => a.mode !== 'dead').every((a) => waitsAt(p.act.breach, a, { zone: z, hatch: k }))).toBe(true)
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
  // far-3, 453 to 514 s: he sat under a lid for a minute and gave it up. Its pair lived in a stall, where the round is a strip of ten metres beside the hatch, and once woken walked it for good.
  it('what it drew to a lid goes again, no two hatches of a room at once; a pair in a stall lies down', () => {
    const base = nightWith('asleep'), { z, i, h } = find(base, 'asleep')
    const act: BreachAct = { ...base, level: { ...base.level, prowl: { ...base.level.prowl!, rounds: base.level.prowl!.rounds.map((r) => (r.pack === h.keeps!.pack ? { ...r, metres: 22 } : r)) } } }
    const room = act.level.rooms![z]!
    let p = waitUntil(press(placed(night(act), room.lever.at, h)), (q) => zoneOf(q, z).thrownAt !== undefined, TERMINAL.seconds + 4)
    expect(zoneOf(p, z).thrownAt).toBeDefined()
    const left = new Map<number, number>()
    for (let s = 1; s <= TERMINAL.hatchSeconds[1] + 1; s++) {
      p = hold(p, 1)
      for (const [k, x] of room.hatches.entries()) if (x.keeps !== undefined && !left.has(k) && !keepers(p, x).some((q) => waitsAt(p.act.breach, q, { zone: z, hatch: k }))) left.set(k, s)
    }
    const at = [...left.values()].sort((x, y) => x - y)
    expect(at.length).toBe(room.hatches.filter((x) => x.keeps !== undefined).length)
    expect(at[0]).toBeGreaterThanOrEqual(TERMINAL.hatchSeconds[0])
    expect(at.slice(1).every((s, k) => s - at[k]! >= 3)).toBe(true)
    p = hold(p, 25)
    expect(keepers(p, h).every((q) => q.prowl?.does === 'sleeps')).toBe(true)
    expect(zoneOf(p, z).risen[i]).toBeNull()
    expect(mindOf(p, h).up).toBeUndefined()
  })
  // new-2, 1433 to 1438: he held E for three seconds a step too far from a hatch, two dilophosaurs coming, and nothing told him.
  it('E held at a hatch a few steps off walks him up to it and turns its wheel', () => {
    const { h, z } = find(compact, 'out')
    const away = scale(sub(h.gate.inside, h.at), 1 / distance(h.gate.inside, h.at))
    const from = add(h.at, scale(away, ROOM.wheelReachMetres + 1.2)), i = compact.level.rooms![z]!.hatches.indexOf(h)
    let p = placed(night(compact), from)
    p = { ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...p.act.breach.player, underground: null, inside: null, feet: groundAt(p.act.level, from), yaw: Math.atan2(away.x, away.z) } } } }
    p = hold(p, 3, { use: true })
    expect(distance(p.act.breach.player.at, h.at)).toBeLessThan(ROOM.wheelReachMetres)
    expect(p.act.breach.rooms!.zones[z]!.wheels[i]!).toBeGreaterThan(0.5)
  })
  // Playtest far-4, 744 and 1012 to 1018: "a keepers' gate opens with a short press and not by holding, a hatch by holding and not with a short press: that cost me seconds twice".
  it('a hatch\'s wheel is turned by a press as by holding, and left for a step', () => {
    const { h, z } = find(compact, 'out'), i = compact.level.rooms![z]!.hatches.indexOf(h), away = scale(sub(h.gate.inside, h.at), 1 / distance(h.gate.inside, h.at)), from = add(h.at, scale(away, ROOM.wheelStandMetres))
    let p = placed(night(compact), from)
    p = { ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...p.act.breach.player, feet: groundAt(p.act.level, from), yaw: Math.atan2(away.x, away.z) } } } }
    const pressed = hold(hold(p, 0.3, { use: true }), ROOM.wheelSeconds + 0.3)
    expect(zoneOf(pressed, z).wheels[i], 'turned to its end').toBe(ROOM.wheelSeconds)
    expect([zoneOf(pressed, z).hatches[i]!.state, pressed.act.breach.player.underground], 'the lid is up, and he goes down when he says so').toEqual(['ajar', null])
    const left = zoneOf(hold(hold(hold(p, 0.3, { use: true }), 0.5), 0.2, { moveX: 1 }), z).wheels[i]!
    expect(left).toBeLessThan(1.2)
    expect(zoneOf(hold(hold(hold(p, 0.3, { use: true }), 0.5), 0.2, { moveX: 1 }), z).wheels[i]).toBe(left)
    // Held for longer and let go, it stops as ever.
    expect(zoneOf(hold(hold(p, 1, { use: true }), 1), z).wheels[i]!).toBeLessThan(1.2)
  })
  it('a keepers\' gate opens to E held as he comes up to it, once', () => {
    const h = compact.level.rooms!.flatMap((r) => r.hatches).find((x) => x.fence === 'whole')!, g = h.gate, out = scale(sub(g.outside, g.at), 1 / distance(g.outside, g.at)), from = add(g.outside, scale(out, 2.2))
    let p = placed(night(compact), from)
    p = { ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...p.act.breach.player, feet: groundAt(p.act.level, from), yaw: Math.atan2(out.x, out.z) } } } }
    const through = (q: Played): boolean => distance(q.act.breach.player.at, g.inside) < distance(q.act.breach.player.at, g.outside)
    expect(through(p)).toBe(false)
    p = hold(p, 3.5, { use: true })
    expect(through(p), 'in, with E still down').toBe(true)
    expect(through(hold(p, 3, { use: true })), 'and not out again by the same').toBe(true)
  })
  // far-9, 2026-12-27: bitten, down a hatch whose lid stays ajar over him, a dressing in his pocket, E held for five seconds with his hand at his arm: nothing. The ladder at his back
  // had taken the key on the tick after the press, and it did nothing with it either.
  it('who comes down a hatch hurt binds his arm at the foot of its ladder, the lid ajar over him', () => {
    const { h, z, i } = find(compact, 'out'), end = tunnelLegs(h).at(-1)!, on = scale(sub(end[1], end[0]), 1 / distance(end[0], end[1])), at = add(end[1], scale(on, -0.9))
    let p = placed(night(compact), at, h)
    const b = p.act.breach, rooms_ = b.rooms!, zones = rooms_.zones.map((q, k) => (k !== z ? q : { ...q, wheels: q.wheels.map((w, n) => (n === i ? ROOM.wheelSeconds : w)), hatches: q.hatches.map((x, n) => (n === i ? { ...x, state: 'ajar' as const } : x)) }))
    p = { ...p, act: { ...p.act, breach: { ...b, tick: (b.tick + 400) as typeof b.tick, hurt: { at: b.tick, by: 'fall' as const }, hands: { ...b.hands!, roll: true }, rooms: { ...rooms_, zones }, player: { ...b.player, underground: h.pen, yaw: Math.atan2(on.x, on.z) }, actors: b.actors.map((x) => ({ ...x, mode: 'dead' as const, at: { x: 5, z: 5 } })) } } }
    const turned = Array.from({ length: 16 }, (_, k): Played => ({ ...p, act: { ...p.act, breach: { ...p.act.breach, player: { ...p.act.breach.player, yaw: (k * Math.PI) / 8 } } } }))
    const away = turned.find((q) => usableOf(q.act.level, q.act.breach)?.kind === 'arm')
    expect(away, 'some way he looks his hand is at his arm').toBeDefined()
    // The key alone: `hold` would turn him to the ladder.
    p = away!
    for (let t = 0; t < BINDING.own.seconds * TICK_HZ; t++) p = tick(p, { ...IDLE_INPUT, use: true })
    expect(p.act.breach.hurt, 'bound').toBeUndefined()
    expect(p.act.breach.hands!.roll).toBeUndefined()
    expect(p.act.breach.player.underground, 'and still below').toBe(h.pen)
  })
  // Found playing it (2026-12-23): walked on to the end of a tunnel, he went through the ladder's rungs, stood with it at his back, and E did nothing.
  it('a tunnel walked to its end has its ladder in reach', () => {
    for (const x of room.hatches) {
      const end = tunnelLegs(x).at(-1)!, on = scale(sub(end[1], end[0]), 1 / distance(end[0], end[1]))
      const p = walkTo(placed(night(compact), add(end[1], scale(on, -3)), x), add(end[1], scale(on, 6)), { straight: true, within: 0.5, seconds: 4 })
      expect(usableOf(p.act.level, tick(p, { ...using(p), use: false }).act.breach)?.kind, `pen ${x.pen}`).toBe('ladder')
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
    let p = placed(night(compact, h), room.lever.at, h)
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
    const { z, h } = find(compact, 'out')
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
    expect(b.player.underground).toBe(h.pen)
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
      for (const h of r.hatches) {
        const [mouth, next] = tunnelLegs(h)[0]!
        const l = distance(mouth, next)
        const out = { x: (mouth.x - next.x) / l, z: (mouth.z - next.z) / l }
        for (const side of [1, -1]) {
          const across = { x: -out.z * side, z: out.x * side }
          const start = { x: mouth.x - out.x * 0.4 + across.x * 0.8, z: mouth.z - out.z * 0.4 + across.z * 0.8 }
          const goal = { x: mouth.x + out.x * 2 + across.x * 5, z: mouth.z + out.z * 2 + across.z * 5 }
          const p = walkTo(placed(night(compact, h), start, h), goal, { within: 1.5, seconds: 6 })
          expect(distance(p.act.breach.player.at, start), `pen ${h.pen} side ${side}`).toBeGreaterThan(1.5)
        }
      }
    }
  })
})

describe('the hands', () => {
  it('a wheel turned crouched takes twice as long and tells half as far', () => {
    const { z, i, h } = find(compact, 'out')
    const at = placed(night(compact, h), { x: h.at.x + (h.gate.at.x - h.at.x) * 0.25, z: h.at.z + (h.gate.at.z - h.at.z) * 0.25 })
    expect(zoneOf(hold(at, 1.5, { use: true }), z).wheels[i]).toBeCloseTo(ROOM.wheelSeconds / 2, 1)
    expect(zoneOf(hold(at, 1.5, { use: true, crouch: true }), z).wheels[i]).toBeCloseTo((ROOM.wheelSeconds / 2) * KEEPER_EARS.quietWheel, 1)
    expect(KEEPER_EARS.wheelQuiet.metres).toBeLessThan(KEEPER_EARS.wheel.metres)
  })
})
