/** Two who looked at the day's pictures: the largest animals spin on the spot, the long-neck some 120 degrees in 0.6 seconds, its legs standing (2026-12-31). */
import { expect, it } from 'vitest'
import { SPECIES } from '../../core/data/species.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { playRunning } from '../../core/running/play.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { penDisplay } from '../../assets/looks/brochure/index.ts'
import { sideOf, xOf, yOf } from '../../core/frontback/park.ts'
import { createLife } from './life.ts'

const { run } = playRunning(101, 'follower', { days: 9 })
run.tick = 9 * DAY_TICKS + 280

it('the nose of no animal goes round faster than it trots, as it is drawn, and on the spot it steps round', () => {
  const life = createLife(), was = new Map<number, number>(), turned = new Set<number>(), SECONDS = 0.05
  for (let t = 0; t < 120; t += SECONDS) {
    const poses = life.frame(run, SECONDS)
    for (const p of run.park.pens) {
      const pose = poses.get(`pen:${p.id}:animal`)!, span = sideOf(p) * 24, half = assetSpec(SPECIES[p.species].asset).size[2] / 2
      const { facing } = penDisplay(p.species, { x: xOf(p.corner) * 24, z: yOf(p.corner) * 24, span }, pose, 60, pose.held), before = was.get(p.id)
      was.set(p.id, facing)
      if (before === undefined || ['tries', 'stung', 'beside'].includes(life.doing(p.id)!.what)) continue
      const rate = Math.abs(Math.atan2(Math.sin(facing - before), Math.cos(facing - before))) / SECONDS
      expect(rate * half, `${p.species}, ${life.doing(p.id)!.what}`).toBeLessThan(8)
      if (rate > 0.2 && half > 4) { turned.add(p.id); expect(['walk', 'run']).toContain(pose.clip) }
    }
  }
  expect(turned.size).toBeGreaterThan(0)
})

it('they are seen from the side as the park opens, and not all of them from the front', () => {
  const poses = createLife().frame(run, 0.05), AT_THE_EYE = Math.PI / 4
  for (const p of run.park.pens) expect(Math.abs(Math.sin(poses.get(`pen:${p.id}:animal`)!.facing - AT_THE_EYE)), p.species).toBeGreaterThan(0.7)
})
