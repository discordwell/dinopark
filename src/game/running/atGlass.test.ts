import { expect, test } from 'vitest'
import { TUNNEL } from '../../core/data/tunnel.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { act } from '../../core/frontback/actions.ts'
import { sideOf, xOf, yOf } from '../../core/frontback/park.ts'
import { tunnelsOf } from '../../core/frontback/tunnel.ts'
import { playRunning } from '../../core/running/play.ts'
import { tunnelCoaster } from '../../core/running/tunnelBuilders.ts'
import { createRng } from '../../core/rng.ts'
import { createAtGlass, lineOf } from './atGlass.ts'

// 2026-12-24: a raptor on the narrow side of its pen as the glass was laid walked through it to its own side, before the first train.
test('no animal walks through the glass that was laid beside it', () => {
  const park = { ...playRunning(5, 'careful', { days: 9 }).run.park, cashM: 500 }, pen = park.pens.find((p) => p.species === 'triceratops')!
  const laid = act(park, tunnelCoaster(park, createRng(5).fork('tunnel'), 90, pen.id)!)
  if (!laid.ok) throw new Error('no tunnel')
  const tunnel = tunnelsOf(laid.park).find((t) => t.place.id === pen.id)!, line = lineOf(tunnel), x0 = xOf(pen.corner) * M, z0 = yOf(pen.corner) * M, span = sideOf(pen) * M
  for (let i = 1; i < 8; i++) for (let k = 1; k < 8; k++) {
    const at = { x: x0 + (span * i) / 8, z: z0 + (span * k) / 8, facing: 0 }, glass = createAtGlass()
    if (Math.abs(line.near(at.x, at.z).off) < TUNNEL.halfM + 4) continue
    let s = tunnel.from - 6
    const sides = new Set<number>()
    for (let f = 0; f < 200; f++) {
      glass.begin()
      glass.frame(pen, at, { tunnel, does: 'pushes', worn: 0, blinds: false, cable: false, by: [{ key: 'train', s, v: 6, way: 1 }] }, 'up', 0.05, 0.05)
      sides.add(Math.sign(line.near(at.x, at.z).off))
      s += 6 * 0.05
    }
    expect([...sides], `from ${i},${k}`).toHaveLength(1)
  }
}, 120_000)
