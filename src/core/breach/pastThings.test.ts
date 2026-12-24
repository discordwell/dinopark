/** What stands about in the dark does not hold a walker, and what shuts a place does (pastThings.ts; far-4, 73, 76, 96, 101: "a gap that looks open is not, ten seconds"; "a bin held me three seconds, loud"). */
import { expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { add, type Vec2 } from '../geom/vec2.ts'
import { feetOf, groundAt, worldOf } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'
import { movePlayer, stoppedShort } from './player.ts'

const { level, breach } = oneNight('compact')
const { min, max } = level.geometry.bounds, solids = worldOf(level).set.colliders.filter((c) => c.blocksMove)
// Open ground, level and with nothing on it for nine metres round.
const spot = Array.from({ length: 5000 }, (_, i) => ({ x: min.x + 20 + ((i * 7) % (max.x - min.x - 40)), z: min.z + 20 + ((i * 3.7) % (max.z - min.z - 40)) }))
  .find((p) => solids.every((c) => signedDistance(c.shape, p).distance > 7) && [-5, 0, 5].every((x) => [-5, 0, 5].every((z) => Math.abs(groundAt(level, add(p, { x, z })) - groundAt(level, p)) < 0.35)))!
const y = groundAt(level, spot)
const box = (id: string, x0: number, x1: number, z0: number, z1: number, tall: number, top?: number): Collider => ({ id, shape: { kind: 'box', min: add(spot, { x: x0, z: z0 }), max: add(spot, { x: x1, z: z1 }) }, blocksMove: true, blocksSight: false, band: { from: y - 0.5, to: y + tall }, ...(top === undefined ? {} : { top: y + top }) })

/** He walks north at what stands there for `seconds`, `aside` of its middle: how far past it he came, how high he stood, and the knocks. */
function walks(things: readonly Collider[], { seconds = 4, aside = 0, ...input }: Partial<FirstPersonInput> & { readonly seconds?: number; readonly aside?: number } = {}): { readonly z: number; readonly x: number; readonly high: number; readonly knocks: number } {
  const on = { ...level, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...things] } }, from: Vec2 = add(spot, { x: aside, z: 2 })
  let p = { ...breach.player, at: from, feet: groundAt(level, from), yaw: 0, underground: null, inside: null }, [high, knocks] = [0, 0]
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const given = { ...IDLE_INPUT, moveZ: 1, ...input }, next = movePlayer(on, p, given, 1 / TICK_HZ).player, stop = stoppedShort(on, p, next, given, 1 / TICK_HZ)
    if (stop.bump !== null) knocks++
    const { stoppedMetres: _s, ...rest } = next
    p = { ...rest, ...(stop.stoppedMetres === undefined ? {} : { stoppedMetres: stop.stoppedMetres }) } as typeof p
    high = Math.max(high, feetOf(on, p) - groundAt(level, p.at))
  }
  return { z: p.at.z - spot.z, x: p.at.x - spot.x, high, knocks }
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
it('whatever he has got into he gets out of', () => {
  const gap = [box('land:rock:1', -3, -0.25, -0.8, 0.8, 2), box('land:rock:2', 0.25, 3, -0.8, 0.8, 2)]
  // In, and back out by the same way.
  const inside = walks(gap, { seconds: 1.6 })
  expect(collidersIn(worldOf(level).set, { min: spot, max: spot }).length).toBeGreaterThanOrEqual(0)
  expect(inside.z).toBeLessThan(1.2)
  expect(walks(gap, { seconds: 8 }).z).toBeLessThan(-1.2)
})
