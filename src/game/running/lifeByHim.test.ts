/**
 * R444: he stands in his park by day on his own feet. For the view from above an animal keeps to the middle of its pen, where it is drawn many times its size;
 * so to him who stood at its fence it was thirty metres off, always (looked at, 2026-12-27).
 */
import { expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import { SPECIES } from '../../core/data/species.ts'
import { sideOf, xOf, yOf, type FbPen } from '../../core/frontback/park.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { playRunning } from '../../core/running/play.ts'
import { createLife } from './life.ts'

const { run } = playRunning(101, 'follower', { days: 4 })
run.tick = 5 * DAY_TICKS + 280
const p: FbPen = run.park.pens[0]!, side = sideOf(p) * 24, x0 = xOf(p.corner) * 24, z0 = yOf(p.corner) * 24, long = assetSpec(SPECIES[p.species].asset).size[2]
/** Two metres outside the east fence, and how far its animal is from him after so many seconds. */
const him = { x: x0 + side + 2, z: z0 + side * 0.4 }

it('an animal comes over to him who stands at its fence, right up to it and not through it, and looks at him', () => {
  const life = createLife(), key = `pen:${p.id}:animal`
  let near = Infinity, looks = 0
  for (let t = 0; t < 60; t += 0.1) {
    const pose = life.frame(run, 0.1, [], 0.1, [], [], him).get(key)!, dx = him.x - pose.x, dz = him.z - pose.z
    near = Math.min(near, Math.hypot(dx, dz))
    if (life.doing(p.id)!.what === 'shows' && life.doing(p.id)!.there) looks = Math.max(looks, Math.cos(pose.facing - Math.atan2(dx, dz)))
    expect(x0 + side - pose.x, 'its nose is inside').toBeGreaterThan(long / 2)
  }
  expect(near).toBeLessThan(long / 2 + 5)
  expect(looks).toBeGreaterThan(0.95)
})

it('and seen from above it keeps where it is drawn whole', () => {
  const life = createLife()
  for (let t = 0; t < 60; t += 0.1) { const pose = life.frame(run, 0.1).get(`pen:${p.id}:animal`)!; if (life.doing(p.id)!.what !== 'gazes') expect(x0 + side - pose.x).toBeGreaterThan(side * 0.19) }
})
