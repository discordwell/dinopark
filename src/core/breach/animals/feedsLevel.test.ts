/** Where a party of small ones eats (spawn.ts `feedsOnLevel`). */
import { expect, it } from 'vitest'
import { inOrder } from '../../areas/state.ts'
import { FODDER } from '../../data/animals.ts'
import type { Vec2 } from '../../geom/vec2.ts'
import { groundAt } from '../../ground/world.ts'
import { cellCentreWorld } from '../../ids.ts'
import { isleWith, legTo, untilSeen } from '../../testing/isleWith.ts'
import { feedingSpot } from './spawn.ts'

// Newcomer B, 2027-01-02: one ate down on the hall's own ramp and two on the turf over it: chewing at full loudness two metres off, and nothing to see.
it('is level ground, though the night is dug where they would have eaten', () => {
  let dug = 0
  // An island with tunnels, whose yards have a ramp down to them.
  untilSeen(1264, (n) => {
    const isle = isleWith((i) => inOrder(i).length >= 3, 18, n, { keepers: 'tunnel' })
    for (const { id } of inOrder(isle)) {
      if (dug > 0) return
      const { level } = legTo(isle, id), apart = (at: readonly Vec2[]): number => { const y = at.map((p) => groundAt(level, p)); return Math.max(...y) - Math.min(...y) }
      for (const p of level.packs.filter((x) => x.species === 'compy' && x.den === undefined)) {
        const c = cellCentreWorld(p.cell, level.cellWorldMetres), R = FODDER.feedSpreadMetres
        if (apart([c, ...Array.from({ length: 12 }, (_, k) => ({ x: c.x + Math.cos((k * Math.PI) / 6) * R, z: c.z + Math.sin((k * Math.PI) / 6) * R }))]) > 1.5) dug++
        expect(apart(Array.from({ length: p.count }, (_, i) => feedingSpot(level, p, i))), `island ${isle.seed}, ${id}, party ${p.id}`).toBeLessThanOrEqual(FODDER.level.most)
      }
    }
  }, () => dug > 0, 'a party whose own square was dug', 10)
}, 120_000)
