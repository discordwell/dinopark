/**
 * The coordinating session's ruling S (2026-12-21, R212): the night's bodies cut nothing off. In every zone of a scripted island: each place the night sends him to or hands him something at, and every animal's ground, that the walking
 * grid joined to the door before the bodies is joined to it with them (src/core/geom/nav.ts); and no body stands on the line of a way over the land, where he walks.
 * Till 2026-12-31 this was asked of 63 parks of the first builder's rules on nights without rooms and without land, which no page lays any more. There one body in 63 parks was left out, for it closed an only way; of 36,166 in 76 zones of
 * islands 1 to 12 none is.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import type { BreachLevel } from '../../contract/level.ts'
import { levelColliders } from '../../level/geometry.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { firstWith } from '../testing/isleWith.ts'
import { cutOff, isNightBody } from './bodies.ts'

/** Each of R212's bodies within a walker's radius of the line of a way over the land. */
function onAWay(level: BreachLevel): string[] {
  const set = levelColliders(level), r = level.geometry.agentRadius, found = new Set<string>()
  for (const way of level.land!.ways) if (way.kind !== 'stream') for (let i = 1; i < way.at.length; i++) {
    const [a, b] = [way.at[i - 1]!, way.at[i]!], steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2))
    for (let k = 0; k <= steps; k++) {
      const p = { x: a[0] + ((b[0] - a[0]) * k) / steps, z: a[1] + ((b[1] - a[1]) * k) / steps }
      for (const c of collidersIn(set, { min: { x: p.x - r, z: p.z - r }, max: { x: p.x + r, z: p.z + r } }, (x) => x.blocksMove && isNightBody(x))) if (signedDistance(c.shape, p).distance < r) found.add(`${way.id} ${c.id}`)
    }
  }
  return [...found]
}

describe("R212: the night's bodies cut no place and no animal off", () => {
  let zones: readonly { readonly name: string; readonly level: BreachLevel }[] = []
  /** Of the first island with five zones at the least that have such bodies on their land. */
  beforeAll(() => {
    zones = firstWith(6, (n) => {
      const { isle } = playIsle(n, landingZoo(n), 'sensible', 14), j = startJourney(isle)
      if (j.areas.length < 5) return null
      const all = j.areas.map((area, k) => ({ name: `${n} ${area}`, level: layLeg(isle, { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } }).level }))
      return all.filter(({ level }) => level.geometry.colliders.some(isNightBody)).length > 4 ? all : null
    })
  }, 300_000)

  it('in the zones of an island', () => {
    expect(zones.flatMap(({ name, level }) => cutOff(level).map(([s, at]) => `${name}: ${s} at ${at.x.toFixed(0)},${at.z.toFixed(0)}`))).toEqual([])
  }, 60_000)

  it('stands no body on the line of a way, where a walker goes', () => {
    expect(zones.reduce((n, { level }) => n + level.land!.ways.length, 0)).toBeGreaterThan(200)
    expect(zones.flatMap(({ name, level }) => onAWay(level).map((s) => `${name}: ${s}`))).toEqual([])
  }, 60_000)
})
