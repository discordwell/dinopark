/**
 * The one system of heights (src/core/ground), on a piece of ground made for it: a pit sunk behind its pen's wall, a keepers' yard, a
 * footbridge, a bank, a hedge one creeps into, and a house with a floor over a floor. What a foot, an eye, a lamp's
 * line, a round and a hunter each meet there.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type FirstPersonInput, type PlayerState } from '../../contract/breach.ts'
import type { LandLevel } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { House } from '../../contract/houses.ts'
import { movePlayer } from '../breach/player.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import type { Collider } from '../geom/shapes.ts'
import { distance, type Spot, type Vec2 } from '../geom/vec2.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { oneNight } from '../testing/oneNight.ts'
import { yawOf } from '../breach/animals/prowlRounds.ts'
import { builtColliders } from '../../level/built.ts'
import { animalSeesYou, clear, eyeOf, lineReach, roundIn, seenShare, topOfYou, yourEye } from './sight.ts'
import { aimFor, HUNTER, isReached, netOf, onwardTo, openNear, PERSON, reached, stepToward, walksStraight, wayBetween } from './ways.ts'
import { feetOf, floorAt, groundAt, settled, worldOf } from './world.ts'
import { HEIGHTS } from '../data/ground.ts'

const at = (x: number, z: number, y = 0): Spot => ({ x, z, y })
const box = (x0: number, z0: number, x1: number, z1: number) => ({ min: { x: x0, z: z0 }, max: { x: x1, z: z1 } })
const PEN = 7 as never
/** North, the guests' walk along z = 40; a yard and a pen sunk south of it with a road between, a bridge over that road and a ramp up out of the yard. */
const LAND: LandLevel = {
  bounds: box(0, 0, 160, 120), sheet: box(0, 0, 160, 120), rim: [{ x: 2, z: 2 }, { x: 158, z: 2 }, { x: 158, z: 118 }, { x: 2, z: 118 }],
  pits: [{ id: 'yard', box: box(40, 55, 65, 80), y: -2.4, round: 0 }, { id: 'pen', box: box(85, 55, 115, 85), y: -2.4, round: 0, pen: PEN }],
  ways: [
    { id: 'walk', kind: 'walk', half: 2.6, at: [[4, 40, 0], [156, 40, 0]] },
    { id: 'over', kind: 'walk', half: 2, at: [[75, 40, 0], [75, 100, 0]] },
    { id: 'road', kind: 'road', half: 2.5, at: [[60, 68, -2.4], [88, 68, -2.4]] },
    { id: 'ramp', kind: 'road', half: 2.5, at: [[52, 78, -2.4], [52, 92, 0]] },
  ],
  crossings: [{ id: 'bridge', a: { x: 75, z: 64 }, b: { x: 75, z: 72 }, half: 1.6, upper: 0, lower: -2.4 }],
  clearings: [{ at: { x: 130, z: 60 }, radius: 14 }], level: [], mounds: [], things: [], lamps: [], stops: [], haha: [], stands: [], pads: [], ramps: [], runs: [], zones: [],
}
const HOUSE: House = { key: 'shop', plan: 'foodCourt', at: { x: 120, z: 50 }, turn: 0 }
const level = (more: readonly Collider[] = [], land: LandLevel | null = LAND): BreachLevel => {
  const flat = corridorLevel()
  return { ...flat, heights: true, ...(land === null ? {} : { land }), geometry: { ...flat.geometry, bounds: box(0, 0, 160, 120), colliders: more, safeZones: [], groundSpeed: flat.geometry.groundSpeed.map(() => 1) }, tunnels: [], stations: [], grid: flat.grid.map(() => 'open' as const) }
}
const L = level()
const you = (p: Spot, crouch = false): PlayerState => ({ ...corridorBreachState(L).player, at: { x: p.x, z: p.z }, feet: p.y, stance: crouch ? 'crouch' : 'walk', stoop: crouch ? 1 : 0, inside: null, underground: null })
const raptor = (p: Spot): Actor => ({ id: 0 as never, kind: 'velociraptor', at: { x: p.x, z: p.z }, feet: p.y, facing: 0, mode: 'prowl', timer: 0, rounds: 1, pack: 0 as never, pen: null, cause: null })
/** Walks straight at `to` for so long. */
const walk = (l: BreachLevel, from: PlayerState, to: Vec2, seconds: number, crouch = false): PlayerState => {
  let p = from
  for (let t = 0; t < seconds; t += TICK_SECONDS) {
    if (distance(p.at, to) < 0.1) break
    p = movePlayer(l, p, { ...IDLE_INPUT, moveZ: 1, crouch, yawDelta: Math.atan2(-(to.x - p.at.x), -(to.z - p.at.z)) - p.yaw }, TICK_SECONDS).player
  }
  return p
}

/** A stream aslant under a bridge as a road of the night has them: its bank falls under one corner of each of the bridge's ends. */
const BECK = level([], { ...LAND, pits: [], ways: [{ id: 'walk', kind: 'walk', half: 2.6, at: [[4, 68, 0], [71, 68, 0]] }, { id: 'beck', kind: 'stream', half: 3.4, at: [[42, 30, -2.6], [118, 106, -2.6]] }], crossings: [{ id: 'aslant', a: { x: 69.6, z: 68 }, b: { x: 90.4, z: 68 }, half: 2.4, upper: 0, lower: -2.6 }] })

// 2026-12-28: three of 27 scripted nights stood still for good by the lower corner of a road's bridge, two of them on their first road. He had walked in beneath the planks till his head was in the wood.
describe('the end of a bridge over a bank that falls aslant', () => {
  const sides = [-2.2, -1.6, -1, -0.4, 0.4, 1, 1.6, 2.2], under = (p: PlayerState): boolean => p.at.x > 69.6 && p.at.x < 90.4 && Math.abs(p.at.z - 68) < 2.4 && p.feet! < -0.3
  it('lets nobody in under it where there is no room to creep', () => {
    const over = sides.map((s) => -groundAt(BECK, { x: 69.3, z: 68 + s }))
    expect([Math.min(...over) < 0.1, Math.max(...over) > 0.7], 'level at one corner, and at the other not').toEqual([true, true])
    for (const from of [66.8, 68.4]) for (const s of sides) for (const to of sides) {
      const p = walk(BECK, you({ x: from, z: 68 + s, y: groundAt(BECK, { x: from, z: 68 + s }) }), { x: 71, z: 68 + to }, 3)
      expect(!under(p) || -p.feet! > HEIGHTS.you.crouch, `from ${from}, ${s} to ${to}: ${p.at.x.toFixed(1)}, ${p.at.z.toFixed(1)}, ${p.feet!.toFixed(2)}`).toBe(true)
    }
  })
  it('is walked over all the same, from the corner where it is level', () => {
    for (const s of [0.6, 1.2, 1.8]) {
      const p = walk(BECK, you(at(66, 68 + s)), { x: 80, z: 68 + s }, 8)
      expect([p.at.x > 79, p.feet! > -0.1], `${s} off its middle`).toEqual([true, true])
    }
  })
})

describe('feet', () => {
  it('drops off a cut\'s edge and does not climb out of it but by the ramp', () => {
    const in_ = walk(L, you(at(50, 48)), { x: 50, z: 60 }, 8)
    expect(in_.feet).toBeCloseTo(-2.4, 1)
    const stuck = walk(L, in_, { x: 50, z: 45 }, 8)
    expect(stuck.at.z).toBeGreaterThan(55)
    const up = walk(L, walk(L, in_, { x: 52, z: 77 }, 12), { x: 52, z: 96 }, 14)
    expect(up.feet!).toBeGreaterThan(-0.3)
    expect(up.at.z).toBeGreaterThan(92)
  })
  // Playtest day-6, 2026-12-27 (564; 780 to 800 s): "the low wall with posts that looks like one could climb it", five knocks at a sunk lane's rim that stood a metre out of the ground he came from.
  it('gets up a cut\'s edge that he looks over, heard once, and not one that ends over his eyes', () => {
    const out = (y: number, x: number): PlayerState => walk(level([], { ...LAND, pits: LAND.pits.map((q) => (q.id === 'yard' ? { ...q, y } : q)), ways: [], crossings: [] }), you(at(x, 58, y)), { x, z: 50 }, 5)
    for (const y of [-1, -1.25, -1.5]) for (const x of [46, 47.3, 52.4]) expect(out(y, x).at.z, `${y} at ${x}`).toBeLessThan(54)
    for (const y of [-1.75, -2.1]) expect(out(y, 47.3).at.z, `${y}`).toBeGreaterThan(55)
  })
  // Playtest day-3, 2026-12-26 (1494 to 1501 s): against the wall of a sunk lane whose floor falls toward it he ducked and stood up at every tick, fifteen times a second.
  it('stands still and upright against a wall whose foot lies lower than he does', () => {
    let ducks = 0, tries = 0
    for (let x = 48; x <= 56; x += 0.25) for (let z = 76; z <= 93; z += 0.25) for (let d = 0; d < 8; d++) {
      let p: PlayerState = { ...you(at(x, z)), yaw: (d * Math.PI) / 4 }
      tries++
      for (let t = 0; t < 1; t += TICK_SECONDS) {
        const was = p.stance
        p = movePlayer(L, p, { ...IDLE_INPUT, moveZ: 1 }, TICK_SECONDS).player
        if (p.stance === 'crouch' && was !== 'crouch') ducks++
      }
    }
    expect(tries).toBeGreaterThan(10_000)
    expect(ducks).toBe(0)
  })
  // new-2, 1325 to 1327: he let go at the stones and stepped back as he turned, and slid over the edge all the same.
  // far-5, 2113 s: the key held down along a black path took him over the rim of a pit.
  it('is held at the lip of a drop: backward and sideways for good, ahead until he has pushed on, at a run for a moment, and not at all once he has let go and pushes again', () => {
    const go = (keys: Partial<FirstPersonInput>, yaw: number, seconds: number): PlayerState => {
      let p: PlayerState = { ...you(at(50, 52)), yaw }
      for (let t = 0; t < seconds; t += TICK_SECONDS) p = movePlayer(L, p, { ...IDLE_INPUT, ...keys }, TICK_SECONDS).player
      return p
    }
    // The edge is toward greater z: ahead at a yaw of half a turn.
    const lip = go({ moveZ: -1 }, 0, 6), aside = go({ moveX: 1 }, -Math.PI / 2, 6), ahead = go({ moveZ: 1 }, Math.PI, 6), run = go({ moveZ: 1, sprint: true }, Math.PI, 2)
    for (const held of [lip, aside]) expect(held.feet!).toBeGreaterThan(-0.5)
    expect(lip.at.z).toBeGreaterThan(53)
    for (const over of [ahead, run]) expect(over.feet!).toBeLessThan(-2)
    // From the lip's first hold: time enough to let go, and then one short push is meant.
    const to = (from: PlayerState, keys: Partial<FirstPersonInput>, seconds: number): PlayerState => { let p = from; for (let t = 0; t < seconds; t += TICK_SECONDS) p = movePlayer(L, p, { ...IDLE_INPUT, ...keys }, TICK_SECONDS).player; return p }
    let edge: PlayerState = { ...you(at(50, 52)), yaw: Math.PI }
    while (edge.lip === undefined) edge = to(edge, { moveZ: 1 }, TICK_SECONDS / 2)
    expect(to(edge, { moveZ: 1 }, 1).feet!).toBeGreaterThan(-0.5)
    expect(to(to(edge, {}, 5), {}, 1).feet!).toBeGreaterThan(-0.5)
    expect(to(to(edge, {}, 0.5), { moveZ: 1 }, 1).feet!).toBeLessThan(-1)
    // 599 (far-11, three falls in a night): and one that is only another try, because something held him, does not throw him in; with something after him it does.
    const again = to(to(edge, {}, 0.5), { moveZ: 1 }, 0.5)
    expect(again.feet!).toBeGreaterThan(-0.5)
    // As he pushes he looks over it, and stands up again as he lets go.
    expect([again.peers, to(again, {}, 0.5).peers]).toEqual([1, undefined])
    // Along the lip he goes on.
    expect(Math.abs(go({ moveZ: -1 }, 0.7, 6).at.x - 50)).toBeGreaterThan(3)
  })
  // Found as scripted players crossed the land (2026-12-22): they stood for the rest of the night at a lip beside a ramp's head,
  // the net saying over and the body not, and in a notch between a bridge's end and its bank, sinking and thrown back by turns.
  it('from beside every ramp and bridge of a park the body goes where the net says', () => {
    const { level: l } = oneNight('compact')
    const land = l.land!
    const goal = { ...l.rooms![0]!.mast.at, y: groundAt(l, l.rooms![0]!.mast.at) }
    const reach = reached(l, { ...PERSON, ways: true }, goal)
    const stuck: string[] = []
    let asked = 0
    for (const s of [...land.ramps.map((r) => ({ x: r.head[0], z: r.head[1] })), ...land.crossings.flatMap((c) => [c.a, c.b])]) {
      for (const [dx, dz] of [[2.9, 0.9], [-2.9, -0.6], [0.7, 3.3], [3.6, -2.2], [-3.6, 2.4], [-0.7, -3.1]] as const) {
        const from = at(s.x + dx, s.z + dz, groundAt(l, { x: s.x + dx, z: s.z + dz }))
        const metres = isReached(l, reach, from, 0.5) ? onwardTo(l, from, goal)!.metres : 0
        if (metres < 14) continue
        asked++
        let p = you(from)
        for (let t = 0; t < 10; t += TICK_SECONDS) {
          const { aim } = onwardTo(l, { ...p.at, y: p.feet! }, goal)!
          p = movePlayer(l, p, { ...IDLE_INPUT, moveZ: 1, yawDelta: Math.atan2(-(aim.x - p.at.x), -(aim.z - p.at.z)) - p.yaw }, TICK_SECONDS).player
        }
        if (metres - onwardTo(l, { ...p.at, y: p.feet! }, goal)!.metres < 12) stuck.push(`${from.x.toFixed(1)},${from.z.toFixed(1)} at ${p.at.x.toFixed(1)},${p.at.z.toFixed(1)},${p.feet!.toFixed(2)}`)
      }
    }
    expect(asked).toBeGreaterThan(50)
    expect(stuck).toEqual([])
  }, 60_000)
  // Four hunters stood for half an hour at a bridge's rail over a yard they meant to leap into (exposed, seed 4): the net knew a bridge's rails on its planks and not where they run on over the bank.
  it('nor is a hunter held at a bridge or a cut\'s lip', () => {
    const g = HUNTER('velociraptor')
    const held: string[] = []
    let asked = 0
    // On all three: where a walk goes along a lane there is no bridge any more, and one of them alone had too few.
    for (const l of (['exposed', 'compact', 'sprawling'] as const).map((name) => oneNight(name).level)) for (const [i, s] of l.land!.crossings.flatMap((c) => [c.a, c.b]).entries()) {
      // Each end one way, the next the other.
      const [gx, gz] = i % 2 === 0 ? [17, 9] : [-8, -18]
      const goal = openNear(l, 'small', at(s.x + gx, s.z + gz, groundAt(l, { x: s.x + gx, z: s.z + gz })), 3)
      if (goal === null) continue
      for (const [dx, dz] of [[1.2, 0.7], [-1.3, -0.6], [0.7, -1.4]] as const) {
        const from = at(s.x + dx, s.z + dz, groundAt(l, { x: s.x + dx, z: s.z + dz }))
        const way = wayBetween(l, g, from, goal)
        if (way === null || !way.there || way.metres > 60) continue
        asked++
        let p: Spot = from
        let facing = 0
        for (let t = 0; t < way.metres / 4 + 3 && distance(p, goal) > 1; t += TICK_SECONDS) {
          const on = stepToward(l, g, p, goal, 4 * TICK_SECONDS, TICK_SECONDS, facing)
          if (on === null) continue
          facing = yawOf(p, on.aim)
          p = at(on.at.x, on.at.z, on.feet)
        }
        if (distance(p, goal) > 1) held.push(`${from.x.toFixed(1)},${from.z.toFixed(1)} for ${goal.x},${goal.z} at ${p.x.toFixed(1)},${p.z.toFixed(1)},${p.y.toFixed(2)}`)
      }
    }
    expect(asked).toBeGreaterThan(20)
    expect(held).toEqual([])
  }, 120_000)
  it('one stands on a cut\'s edge while a foot is on it, and drops past that', () => {
    const w = worldOf(L)
    let edge = 50
    while (groundAt(L, { x: 50, z: edge }) > -0.4) edge += 0.02
    expect(settled(w, { x: 50, z: edge + 0.1 }, 0, TICK_SECONDS), String(edge)).toBeCloseTo(0, 1)
    expect(settled(w, { x: 50, z: edge + 0.5 }, 0, TICK_SECONDS)).toBeLessThan(-0.2)
  })
  it('one goes over a footbridge and another under it, at the same place', () => {
    expect(floorAt(worldOf(L), { x: 75, z: 68 }, 0)).toBeCloseTo(0, 6)
    expect(floorAt(worldOf(L), { x: 75, z: 68 }, -2.4)).toBeCloseTo(-2.4, 1)
    const over = walk(L, you(at(75, 58)), { x: 75, z: 80 }, 12)
    expect([over.at.z > 79, Math.abs(over.feet!) < 0.8]).toEqual([true, true])
    const under = walk(L, you(at(66, 68, -2.4)), { x: 84, z: 68 }, 10)
    expect([under.at.x > 83, under.feet! < -2]).toEqual([true, true])
  })
})

describe('eyes', () => {
  it('nothing on the ground sees to a yard\'s floor but from its edge', () => {
    expect(animalSeesYou(L, raptor(at(50, 40)), you(at(50, 58, -2.4)))).toBe(false)
    expect(animalSeesYou(L, raptor(at(50, 54.6)), you(at(50, 66, -2.4)))).toBe(true)
  })
  it('what is as high as you crouch hides you crouched and not standing; seen over from a height, it hides nobody', () => {
    const wall: Collider = { id: 'land:seat:1', shape: { kind: 'wall', a: { x: 125, z: 60 }, b: { x: 135, z: 60 }, thickness: 0.6 }, blocksMove: true, blocksSight: true, band: { from: 0, to: 1.02 } }
    const l = level([wall])
    expect(animalSeesYou(l, raptor(at(130, 50)), you(at(130, 61.5), true))).toBe(false)
    expect(animalSeesYou(l, raptor(at(130, 50)), you(at(130, 61.5)))).toBe(true)
    expect(animalSeesYou(l, raptor(at(130, 57, 3.2)), you(at(130, 61.5), true))).toBe(true)
    // And you see over it standing, not crouched: what you can see over can see you.
    expect(clear(l, yourEye(l, you(at(130, 61.5))), at(130, 50, 1))).toBe(true)
    expect(clear(l, yourEye(l, you(at(130, 61.5), true)), at(130, 50, 0.6))).toBe(false)
  })
  it('leaves hide you from farther off than one could reach into them, a post never', () => {
    const leaves: Collider = { id: 'land:thicket:1', shape: { kind: 'circle', center: { x: 130, z: 60 }, radius: 1.5 }, blocksMove: false, blocksSight: true, band: { from: 0, to: 1.5 }, soft: 3.5 }
    const post: Collider = { id: 'land:lamp:1', shape: { kind: 'circle', center: { x: 130, z: 55 }, radius: 0.1 }, blocksMove: true, blocksSight: true }
    const l = level([leaves])
    const in_ = topOfYou(l, you(at(130, 60), true))
    expect(seenShare(l, eyeOf(l, raptor(at(130, 50))), in_, 0.24)).toBe(0)
    expect(seenShare(l, eyeOf(l, raptor(at(130, 57))), in_, 0.24)).toBe(1)
    expect(seenShare(level([post]), eyeOf(l, raptor(at(130, 50))), topOfYou(l, you(at(130, 60))), 0.24)).toBeGreaterThan(0.5)
  })
  it('a round flies over a low wall and into a bank', () => {
    const wall: Collider = { id: 'land:seat:1', shape: { kind: 'wall', a: { x: 125, z: 60 }, b: { x: 135, z: 60 }, thickness: 0.6 }, blocksMove: true, blocksSight: true, band: { from: 0, to: 1.02 } }
    const l = level([wall])
    expect(lineReach(l, yourEye(l, you(at(130, 66))), { x: 0, z: -1 }, 0, 12)).toBe(12)
    expect(lineReach(l, yourEye(l, you(at(130, 66), true)), { x: 0, z: -1 }, 0, 12)).toBeCloseTo(5.7, 1)
    // From the yard's floor the wall of the cut stops it.
    expect(lineReach(l, yourEye(l, you(at(50, 60, -2.4))), { x: 0, z: -1 }, 0, 20)).toBeLessThan(6)
  })
})

describe('ways', () => {
  it('a person goes round by the ramp; a hunter bounds the yard\'s edge; a pen\'s wall holds what is in it', () => {
    const [inYard, above] = [at(50, 60, -2.4), at(50, 45)]
    expect(wayBetween(L, PERSON, inYard, above)!.metres).toBeGreaterThan(40)
    expect(wayBetween(L, HUNTER('velociraptor'), inYard, above)!.metres).toBeLessThan(18)
    // The road into the pen is open at its foot here: from its far side the way out is by that road, not up the wall.
    const penned = at(110, 80, groundAt(L, { x: 110, z: 80 }))
    const outside = at(110, 92, groundAt(L, { x: 110, z: 92 }))
    expect(walksStraight(netOf(L), HUNTER('velociraptor'), penned, outside)).toBe(false)
    expect(walksStraight(netOf(L), HUNTER('velociraptor'), outside, penned)).toBe(true)
    expect(wayBetween(L, HUNTER('velociraptor'), penned, outside)!.metres).toBeGreaterThan(40)
  })
  it('a dilophosaurus goes over a low bridge and not under it', () => {
    expect(walksStraight(netOf(L), HUNTER('dilophosaurus'), at(68, 68, -2.4), at(82, 68, -2.4))).toBe(false)
    expect(walksStraight(netOf(L), HUNTER('velociraptor'), at(68, 68, -2.4), at(82, 68, -2.4))).toBe(true)
  })
  it('up a stair and on to a floor over a floor: a raptor and a person get there, a dilophosaurus does not', () => {
    const l = { ...level(builtColliders([HOUSE]), null), houses: { area: [box(118, 48, 160, 110)], doors: [], houses: [HOUSE], rounds: [], feeds: [], gates: {} } } as BreachLevel
    const w = worldOf(l)
    const top = w.surfaces.filter((s) => s.axis === null).reduce((a, s) => (s.y0 > a.y0 ? s : a))
    const mid = at((top.box.min.x + top.box.max.x) / 2, (top.box.min.z + top.box.max.z) / 2, top.y0)
    const from = { ...at(110, 45), y: groundAt(l, { x: 110, z: 45 }) }
    const upstairs = openNear(l, 'small', mid, 4)!
    expect(upstairs.y).toBeCloseTo(top.y0, 1)
    expect(isReached(l, reached(l, HUNTER('velociraptor'), from), upstairs)).toBe(true)
    expect(isReached(l, reached(l, PERSON, from), upstairs)).toBe(true)
    expect(isReached(l, reached(l, HUNTER('dilophosaurus'), from), upstairs)).toBe(false)
  })
  it('the next step of a way is somewhere one walks straight to, and leads there', () => {
    let p: Spot = at(50, 60, -2.4)
    const goal = at(50, 45)
    for (let i = 0; i < 40 && distance(p, goal) > 1; i++) {
      const on = onwardTo(L, p, goal)!.aim
      expect(walksStraight(netOf(L), PERSON, p, on)).toBe(true)
      p = on
    }
    expect(distance(p, goal)).toBeLessThanOrEqual(1)
    expect(distance(aimFor(L, HUNTER('velociraptor'), at(50, 60, -2.4), goal), goal)).toBeLessThan(0.5)
    expect(feetOf(L, { at: { x: 50, z: 60 } })).toBeCloseTo(-2.4, 1)
  })
})

describe('what a round goes into, for the eye and the ear (RoundEnds)', () => {
  const l = oneNight('exposed').level
  const by = (id: string) => roundIn(l, { metres: 5, by: { id } as never }, { x: 0, y: 0, z: 0 })
  it('is told by what stopped it', () => {
    expect(['land:rock:walk:1:2', 'land:slab:3', 'land:tree:4', 'land:crates:track:2', 'land:skip:walk:1', 'way:wreck:3', 'built:greatHouse:wall:2', 'land:bed:1'].map(by)).toEqual(['stone', 'stone', 'wood', 'wood', 'metal', 'metal', 'stone', 'earth'])
    expect(roundIn(l, { metres: 30, by: null }, { x: 0, y: 0, z: 0 })).toBeNull()
  })
})

// 676, and island 4 of the scripted nights (2026-12-28): he crept on the lowest step of the lodge's stair, its verandah's edge a centimetre too low for his head from up there, and stood in the corner of it for an hour.
it('creeps in under a floor from the lowest step of the stair to it', () => {
  const lodge: House = { key: 'lodge', plan: 'lodge', at: { x: 20, z: 20 }, turn: 0 }, l = { ...level(builtColliders([lodge]), null), houses: { area: [box(20, 20, 92, 92)], doors: [], houses: [lodge], rounds: [], feeds: [], gates: {} } } as BreachLevel, w = worldOf(l)
  const floors = l.geometry.colliders.flatMap(({ id, band, shape }) => (/:slab:/.test(id) && band !== undefined && band.from > 1 && band.from < 1.4 && shape.kind === 'box' ? [{ y: band.from, box: shape }] : []))
  let low = 0
  for (const s of w.surfaces) for (let x = s.box.min.x + 0.05; x < s.box.max.x; x += 0.07) for (let z = s.box.min.z + 0.05; z < s.box.max.z; z += 0.07) {
    const y = floorAt(w, { x, z }, 0.3)
    // So near a floor's edge that he touches it, and that edge lower than his head from there, on ground that lies lower.
    const by = floors.map((f) => ({ ...f, on: { x: Math.max(f.box.min.x, Math.min(f.box.max.x, x)), z: Math.max(f.box.min.z, Math.min(f.box.max.z, z)) } })).find((f) => { const d = distance(f.on, { x, z }); return d > 0.25 && d < 0.34 && floorAt(w, f.on, 0.3) === 0 })
    if (by === undefined || y < 0.08 || y > 0.3 || y + 1.15 <= by.y) continue
    const far = { x: x + (by.on.x - x) * 4, z: z + (by.on.z - z) * 4 }, went = distance(walk(l, you(at(x, z, y), true), far, 1.5, true).at, { x, z })
    low++
    expect(went, `from ${x.toFixed(2)},${z.toFixed(2)}, ${y.toFixed(2)} up`).toBeGreaterThan(0.6)
  }
  expect(low).toBeGreaterThan(5)
})
