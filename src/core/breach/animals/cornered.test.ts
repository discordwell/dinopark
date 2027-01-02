/** A gallimimus he has driven into a corner of its pen (step.ts `stepFlock`). */
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { IDLE_INPUT } from '../../../contract/breach.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, distance, dot, forward, scale, sub, type Vec2 } from '../../geom/vec2.ts'
import { raycast } from '../../geom/ray.ts'
import { groundAt, worldOf } from '../../ground/world.ts'
import { cellCentreWorld, tickOf } from '../../ids.ts'
import { startJourney } from '../../journey/areas.ts'
import { layLeg } from '../../journey/legs.ts'
import { isleWith, untilSeen } from '../../testing/isleWith.ts'
import { stepNight } from '../../testing/oneNight.ts'

// Newcomer C, 2027-01-02: one two metres before him ran on the spot with its head out through the fence, and he did not know it for an animal.
it('stands there with its eye on him, and its whole length is inside the fence', () => {
  let stood = 0
  untilSeen(4, (n) => {
    const isle = isleWith(() => true, 14, n), night = layLeg(isle, startJourney(isle)), { level } = night
    for (const one of night.breach.actors.filter((a) => a.kind === 'gallimimus' && a.pack === null && a.pen !== null)) {
      const cells = level.animals.find((a) => a.pen === one.pen)!.cells.map((c) => cellCentreWorld(c, level.cellWorldMetres)), middle = scale(cells.reduce((p, q) => add(p, q)), 1 / cells.length)
      let now = { ...night, breach: { ...night.breach, opening: null, phase: 'crossing' as const, armed: true, tick: tickOf(3000), headline: { ...night.breach.headline, phase: 'away' as const }, actors: night.breach.actors.map((a) => (a.id === one.id ? a : { ...a, mode: 'dead' as const })) } }
      const it_ = () => now.breach.actors[one.id]!
      let onTheSpot = 0, still = 0
      for (let t = 0; t < 20 * TICK_HZ; t++) {
        // He stays two and a half metres from it, on the side of the pen's middle.
        const a = it_(), off = distance(middle, a.at), toward: Vec2 = off < 0.1 ? { x: 1, z: 0 } : scale(sub(middle, a.at), 1 / off), at = add(a.at, scale(toward, 2.5))
        now = { ...now, ...stepNight({ ...now, breach: { ...now.breach, player: { ...now.breach.player, at, feet: groundAt(level, at), underground: null, inside: null } } }, IDLE_INPUT).act } as typeof now
        if (distance(it_().at, a.at) > 1e-3) { still = 0; continue }
        still++
        if (it_().mode === 'flee') onTheSpot++
      }
      if (still < 3 * TICK_HZ) continue
      stood++
      const a = it_(), where = `island ${isle.seed}, pen ${one.pen}`, half = assetSpec('animal.gallimimus').size[2] / 2, { set } = worldOf(level), feet = groundAt(level, a.at)
      // A tick as it turns is nothing anybody sees.
      expect(onTheSpot, `${where}: ticks it ran and did not move`).toBeLessThan(TICK_HZ / 4)
      for (const way of [1, -1]) expect(raycast(set, a.at, scale(forward(a.facing), way), half, (c) => c.blocksMove && (c.band === undefined || (c.band.from < feet + 2 && c.band.to > feet + 1)))?.distance ?? half, `${where}: room for ${way > 0 ? 'its head' : 'its tail'}`).toBe(half)
      // Its eyes are at the sides of its head.
      const him = scale(sub(now.breach.player.at, a.at), 1 / distance(now.breach.player.at, a.at))
      expect(dot(forward(a.facing), him), `${where}: it has its back to him`).toBeGreaterThan(-0.3)
    }
  }, () => stood > 4, 'five gallimimus that come to stand in a corner', 10)
}, 120_000)
