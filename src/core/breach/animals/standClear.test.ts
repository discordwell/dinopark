/** A hunter stands clear of what has a body, as long as it is drawn (standClear.ts; far-3, 2026-12-23: "raptor half inside the jeep"). Counted over whole nights by tools/play/inThings.ts. */
import { describe, expect, it } from 'vitest'
import type { Actor, BreachState } from '../../../contract/breach.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { STANDS_CLEAR } from '../../data/animals.ts'
import { JEEP } from '../../data/journey.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, distance, type Vec2 } from '../../geom/vec2.ts'
import { signedDistance } from '../../geom/shapes.ts'
import { groundAt, worldOf } from '../../ground/world.ts'
import { inAJeep } from '../../journey/jeep.ts'
import { bodyIn } from '../../testing/bodiesIn.ts'
import { oneNight } from '../../testing/oneNight.ts'
import { standClear } from './standClear.ts'

const { level, breach } = oneNight('compact')
const raptor = breach.actors.find((a) => a.kind === 'velociraptor')!
const one = (at: Vec2, facing: number, more: Partial<Actor> = {}): Actor => ({ ...raptor, id: 0 as Actor['id'], mode: 'prowl', at, feet: groundAt(level, at), facing, prowl: { does: 'looks', since: breach.tick }, ...more })
const night = (at: Vec2, jeeps?: BreachState['jeeps']): BreachState => ({ ...breach, player: { ...breach.player, at: add(at, { x: 12, z: 0 }) }, ...(jeeps === undefined ? {} : { jeeps }) })
/** `seconds` on, each tick stepped by `goes` first. */
function after(b: BreachState, a: Actor, seconds: number, goes: (a: Actor) => Actor = (x) => x): Actor {
  for (let i = 0; i < seconds * TICK_HZ; i++) a = standClear(level, { jeeps: b.jeeps, actors: [a] }, b.player, [goes(a)])[0]!
  return a
}
// Open ground, level and with nothing standing for eight metres round.
const { min, max } = level.geometry.bounds, solids = worldOf(level).set.colliders.filter((c) => c.blocksMove)
const open = Array.from({ length: 4000 }, (_, i) => ({ x: min.x + 20 + ((i * 7) % (max.x - min.x - 40)), z: min.z + 20 + ((i * 3.7) % (max.z - min.z - 40)) }))
  .find((p) => solids.every((c) => signedDistance(c.shape, p).distance > 8) && [-4, 0, 4].every((x) => [-4, 0, 4].every((z) => Math.abs(groundAt(level, add(p, { x, z })) - groundAt(level, p)) < 0.4)))!

describe('a hunter', () => {
  const jeep = { at: open, yaw: 0, runs: false, turned: 0, struck: 0 }
  it('that comes up to a jeep to look at it gives back till its head is out of it, its eyes still on it', () => {
    const b = night(open, [jeep]), came = one(add(open, { x: JEEP.half.wide + 0.6, z: 0 }), Math.PI / 2)
    expect(bodyIn(level, b, came)!.metres).toBeGreaterThan(0.3)
    const stands = after(b, came, 2)
    expect(bodyIn(level, b, stands)?.metres ?? 0).toBeLessThan(0.3)
    expect(stands.facing).toBe(came.facing)
    expect(distance(stands.at, came.at)).toBeLessThan(2)
  })
  it('does not go through one that stands, wherever on its side it comes to it, and gets past it', () => {
    for (const z of [-1.5, 0, 1.2]) {
      const b = night(open, [jeep]), from = add(open, { x: 5, z }), radius = HEIGHTS.fits.small.radius
      let deepest = -9
      const past = after(b, one(from, Math.PI / 2, { prowl: { does: 'goes', since: breach.tick } }), 5, (a) => {
        deepest = Math.max(deepest, inAJeep(jeep, a.at))
        return { ...a, at: { x: a.at.x - 3 / TICK_HZ, z: a.at.z } }
      })
      expect(deepest, `${z}`).toBeLessThan(-radius + 0.02)
      expect(past.at.x, `${z}`).toBeLessThan(open.x - 2)
    }
  })
  it('asleep with its tail in something lies round, where it is', () => {
    const b = night(open, [jeep]), lies = one(add(open, { x: JEEP.half.wide + 1, z: 0 }), -Math.PI / 2, { prowl: { does: 'sleeps', since: breach.tick } })
    const lain = after(b, lies, 4)
    expect(bodyIn(level, b, lain)?.metres ?? 0).toBeLessThan(0.3)
    expect(lain.at).toEqual(lies.at)
  })
  it('is let be where it stands clear, while it leaps, and far from him', () => {
    const b = night(open, [jeep]), near = one(add(open, { x: JEEP.half.wide + 0.6, z: 0 }), Math.PI / 2), clear = [one(add(open, { x: 8, z: 0 }), 0)]
    expect(standClear(level, { jeeps: b.jeeps, actors: clear }, b.player, clear)).toBe(clear)
    const leaps = { ...near, mode: 'leap' as const }
    expect(after(b, leaps, 1).at).toEqual(leaps.at)
    const far = { ...b, player: { ...b.player, at: add(open, { x: STANDS_CLEAR.metres + 20, z: 0 }) } }
    expect(after(far, near, 1).at).toEqual(near.at)
  })
})
