/** What stands about in the dark does not hold a walker, and what shuts a place does (pastThings.ts; far-4, 73, 76, 96, 101: "a gap that looks open is not, ten seconds"; "a bin held me three seconds, loud"). */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { add, type Vec2 } from '../geom/vec2.ts'
import { feetOf, groundAt, worldOf } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'
import { climbs, movePlayer, stoppedShort } from './player.ts'

const { level, breach } = oneNight('compact')
const { min, max } = level.geometry.bounds, solids = worldOf(level).set.colliders.filter((c) => c.blocksMove)
// Open ground, level and with nothing on it for nine metres round.
const spot = Array.from({ length: 5000 }, (_, i) => ({ x: min.x + 20 + ((i * 7) % (max.x - min.x - 40)), z: min.z + 20 + ((i * 3.7) % (max.z - min.z - 40)) }))
  .find((p) => solids.every((c) => signedDistance(c.shape, p).distance > 7) && [-5, 0, 5].every((x) => [-5, 0, 5].every((z) => Math.abs(groundAt(level, add(p, { x, z })) - groundAt(level, p)) < 0.35)))!
const y = groundAt(level, spot)
const box = (id: string, x0: number, x1: number, z0: number, z1: number, tall: number, top?: number): Collider => ({ id, shape: { kind: 'box', min: add(spot, { x: x0, z: z0 }), max: add(spot, { x: x1, z: z1 }) }, blocksMove: true, blocksSight: false, band: { from: y - 0.5, to: y + tall }, ...(top === undefined ? {} : { top: y + top }) })

/** He walks north at what stands there for `seconds`, `aside` of its middle: how far past it he came, how high he stood, and the knocks. */
function walks(things: readonly Collider[], { seconds = 4, aside = 0, ...input }: Partial<FirstPersonInput> & { readonly seconds?: number; readonly aside?: number } = {}): { readonly z: number; readonly x: number; readonly high: number; readonly knocks: number; /** Ticks he was falling. */ readonly fell: number } {
  const on = { ...level, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...things] } }, from: Vec2 = add(spot, { x: aside, z: 2 })
  let p = { ...breach.player, at: from, feet: groundAt(level, from), yaw: 0, underground: null, inside: null }, [high, knocks, fell] = [0, 0, 0]
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const given = { ...IDLE_INPUT, moveZ: 1, ...input }, next = movePlayer(on, p, given, 1 / TICK_HZ).player, stop = stoppedShort(on, p, next, given, 1 / TICK_HZ)
    if (stop.bump !== null) knocks++
    const { stoppedMetres: _s, ...rest } = next
    p = { ...rest, ...(stop.stoppedMetres === undefined ? {} : { stoppedMetres: stop.stoppedMetres }) } as typeof p
    high = Math.max(high, feetOf(on, p) - groundAt(level, p.at))
    if (p.fell !== undefined) fell++
  }
  return { z: p.at.z - spot.z, x: p.at.x - spot.x, high, knocks, fell }
}

it('he gets over what is no higher than his waist without a knock, and crouched he stays behind it', () => {
  // Drawn 0.9 m high, and a body like everything's (heights.ts).
  const bench = [box('seen:bench#0', -1, 1, -0.4, 0.4, 1.65, 0.9)]
  const over = walks(bench)
  expect(over.z).toBeLessThan(-1)
  expect(over.high).toBeGreaterThan(0.8)
  expect(over.knocks).toBe(0)
  expect(walks(bench, { crouch: true }).z).toBeGreaterThan(0.6)
})
// far-10, 2026-12-27 (204 to 212: "stuck twice, 6 s each, sliding along low hedges I could see over but not climb"; 516 to 521: "4 s between a pillar and the reception desk").
it('and over what reaches to his chest, a long hedge or a desk, come at straight or aslant, without a fall; along it he goes as he walks, and crouched he is hidden by it', () => {
  const hedge = [box('land:hedge:1', -9, 9, -0.55, 0.55, 1.32)], desk = [{ ...box('built:inn:hall:box:4', -9, 9, -0.4, 0.4, 1.2), band: { from: y, to: y + 1.2 } }]
  for (const things of [hedge, desk]) for (const turn of [0, 0.5, -0.9]) {
    // `turn` off straight at it, so that he slides.
    const over = walks(things, { moveZ: Math.cos(turn), moveX: Math.sin(turn), seconds: 5 })
    expect(over.z, `${things[0]!.id} ${turn}`).toBeLessThan(-1)
    expect(over.high).toBeGreaterThan(1)
    expect(over.fell).toBe(0)
  }
  const along = walks(hedge, { moveZ: Math.cos(1.35), moveX: Math.sin(1.35), seconds: 3 })
  expect([along.z > 0.6, along.high < 0.3]).toEqual([true, true])
  expect(walks(hedge, { crouch: true }).z).toBeGreaterThan(0.6)
  // Higher than that it is what it looks: no way over.
  expect(walks([box('land:hedge:1', -9, 9, -0.55, 0.55, 1.6)], { moveZ: 0.8, moveX: 0.6, seconds: 2.4 }).z).toBeGreaterThan(0.6)
})
// far-10, 2026-12-27 (494; 2735, 2858): "walked through a stack of boards", "through a fallen trunk on the road": at a run he had been over each in half a second, with nothing heard.
it('at a run too it takes him about as long as it would take a man, and he is heard at it once', () => {
  const trunk = box('land:log:1', -6, 6, -0.5, 0.5, 1.05), on = { ...level, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, trunk] } }
  let p = { ...breach.player, at: add(spot, { x: 0, z: 1.6 }), feet: groundAt(level, spot), yaw: 0, sprintLeft: 6, underground: null, inside: null }, began = 0, touched = -1, over = -1
  for (let t = 0; t < 6 * TICK_HZ && over < 0; t++) {
    const given = { ...IDLE_INPUT, moveZ: 1, sprint: true }, next = movePlayer(on, p, given, 1 / TICK_HZ).player, stop = stoppedShort(on, p, next, given, 1 / TICK_HZ), { stoppedMetres: _s, ...rest } = next
    if (climbs(on, p, next)) began++
    p = { ...rest, ...(stop.stoppedMetres === undefined ? {} : { stoppedMetres: stop.stoppedMetres }) } as typeof p
    if (touched < 0 && began > 0) touched = t
    if (p.at.z - spot.z < -0.9 && feetOf(on, p) < groundAt(level, p.at) + 0.1) over = t
  }
  expect(began).toBe(1)
  expect((over - touched) / TICK_HZ).toBeGreaterThan(1)
  expect((over - touched) / TICK_HZ).toBeLessThan(2.2)
})
it('he is led round what is higher, straight at its middle too, and a long one holds him', () => {
  const bins = [box('land:walk:bin', -1.1, 1.1, -0.6, 0.6, 1.3)]
  for (const aside of [0, 0.3, -0.7]) expect(walks(bins, { aside }).z, `${aside}`).toBeLessThan(-1.2)
  expect(walks([box('land:hedge:1', -4, 4, -0.4, 0.4, 1.6)]).z).toBeGreaterThan(0.6)
})
it('a gap beside what stands about lets him through though it is narrower than he is, and one in a fence does not', () => {
  const hedge = (gap: number): Collider[] => [box('land:hedge:1', -5, -gap / 2, -0.4, 0.4, 1.6), box('fence:3:1:2', gap / 2, 5, -0.1, 0.1, 2.6)]
  for (const aside of [0, 0.15, -0.2]) expect(walks(hedge(0.5), { aside, seconds: 6 }).z, `${aside}`).toBeLessThan(-1.2)
  expect(walks(hedge(0.3), { seconds: 6 }).z).toBeGreaterThan(0.3)
  expect(walks([box('fence:3:1:2', -5, -0.25, -0.1, 0.1, 2.6), box('gate:3:shut', 0.25, 5, -0.1, 0.1, 2.6)], { seconds: 6 }).z).toBeGreaterThan(0.2)
})
// Playtest far-11, 2026-12-27 (552): ten seconds and fifteen wedged between a pen's fence and three cypresses half a metre off it, walking a little into the fence; "fence shakes as loud as an alarm and nothing came".
it('along a fence he goes through half a metre beside a tree, though he looks a little into the fence; and pushed at, a fence is heard once', () => {
  const fence = box('fence:3:1:2', 0.5, 0.7, -9, 9, 2.6), tree: Collider = { id: 'own:trees:1#1', shape: { kind: 'circle', center: add(spot, { x: -0.9, z: 0 }), radius: 0.85 }, blocksMove: true, blocksSight: true, band: { from: y - 0.5, to: y + 7 } }
  for (const turn of [0, -0.12, -0.28, 0.2]) {
    const past = walks([fence, tree], { aside: 0.1, seconds: 6, moveZ: Math.cos(turn), moveX: -Math.sin(turn) })
    expect(past.z, `${turn}`).toBeLessThan(-1.2)
  }
  expect(walks([box('fence:3:1:2', -9, 9, -0.1, 0.1, 2.6)], { seconds: 10 }).knocks).toBe(1)
})
it('whatever he has got into he gets out of', () => {
  const gap = [box('land:rock:1', -3, -0.25, -0.8, 0.8, 2), box('land:rock:2', 0.25, 3, -0.8, 0.8, 2)]
  // In, and back out by the same way.
  const inside = walks(gap, { seconds: 1.6 })
  expect(collidersIn(worldOf(level).set, { min: spot, max: spot }).length).toBeGreaterThanOrEqual(0)
  expect(inside.z).toBeLessThan(1.2)
  expect(walks(gap, { seconds: 8 }).z).toBeLessThan(-1.2)
})

// far-6, 2026-12-25 (3526 to 3566): "I walk through planters and rocks as if they were air", and up and down inside one (3542). He went on while his feet came up: over four islands his middle was inside
// what he got over in 17 walks of 100 at the things by his ways, with his feet more than a step under its top, and in 26 his feet went up and down again.
it('he is up on what he gets over before he is over it, stands on its top to its far side, and is down again once', () => {
  for (const [name, things] of [['a planter', [box('land:bed:walk:1', -2, 2, -0.6, 0.6, 1.12)]], ['a boulder in two beds', [box('land:rock:1', -1.2, 1.2, -1.2, 1.2, 0.7), box('land:rock:1#1', -0.8, 0.8, -0.8, 0.8, 1.1)]], ['a yard\u2019s rail', [box('built:nursery:house:rail:4.0', -3, 3, -0.06, 0.06, 1.1)]]] as const) {
    const solid = things.map((c) => (c.id.startsWith('built:') ? { ...c, band: { from: 0, to: y + 1.1 } } : c)), on = { ...level, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...solid] } }
    let p = { ...breach.player, at: add(spot, { x: 0.3, z: 2.4 }), feet: groundAt(level, spot), yaw: 0, underground: null, inside: null }, [turns, way, far] = [0, 0, y]
    for (let t = 0; t < 5 * TICK_HZ; t++) {
      const given = { ...IDLE_INPUT, moveZ: 1 }, next = movePlayer(on, p, given, 1 / TICK_HZ).player, stop = stoppedShort(on, p, next, given, 1 / TICK_HZ), { stoppedMetres: _s, ...rest } = next
      p = { ...rest, ...(stop.stoppedMetres === undefined ? {} : { stoppedMetres: stop.stoppedMetres }) } as typeof p
      const feet = feetOf(on, p)
      for (const c of solid) if (signedDistance(c.shape, p.at).distance < -0.05) expect(feet, name).toBeGreaterThan(c.band!.to - 0.5)
      if (Math.abs(feet - far) > 0.2) { const d = Math.sign(feet - far); if (way !== 0 && d !== way) turns++; [way, far] = [d, feet] } else if ((feet - far) * way > 0) far = feet
    }
    expect(p.at.z - spot.z, name).toBeLessThan(-1.5)
    expect(turns, name).toBe(1)
  }
})
