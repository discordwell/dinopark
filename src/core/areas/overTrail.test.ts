/** 2026-12-29: the path that came with a gondola's station ran over the riding trail and took its riders, and nothing had said so before the $10M were paid. */
import { expect, it } from 'vitest'
import { stationNear, stationSpots, trailCrossed } from '../frontback/lineAct.ts'
import { stationsTaken } from '../frontback/lineWay.ts'
import { cellOf, xOf, yOf } from '../frontback/park.ts'
import { withPen } from '../testing/isleWith.ts'
import { asPlanned } from '../testing/zonesThere.ts'
import { areaAct, tryAct } from './acts.ts'
import { readIsle } from './reading.ts'
import { rideGates, rideOn } from './ride.ts'
import { lent } from './site.ts'
import { areaOf } from './state.ts'

const there = asPlanned('stables', 1e4), herd = withPen(there.isle, there.id, 'triceratops'), before = areaOf(herd, there.id)!, gates = rideGates(before)!
const line = [cellOf(3, 16), cellOf(15, 15), cellOf(15, 11), gates.home].reduce<readonly number[]>((l, to) => [...l, ...rideOn(before, l, to)!], [gates.out])
const laid = areaAct(herd, { do: 'ride', area: there.id, line })
if (!laid.ok) throw new Error(JSON.stringify(laid.refusal))
const isle = { ...laid.isle, cashM: 1e4 }, area = areaOf(isle, there.id)!, park = lent(area, isle.day)

it('a station says of its path what the trail loses by it', () => {
  const crossings = readIsle(isle).areas.find((a) => a.area.id === there.id)!.ride!.crossings
  let over = 0, clear = 0, less = 0
  for (const a of stationSpots(park).filter((_, i) => i % 23 === 0)) {
    // The other end by a path there is, so that this one's is the only path laid.
    for (const b of stationsTaken(park, [a.post], false, -1).filter((s) => s.wayM === 0).slice(0, 1)) {
      const t = tryAct(isle, { do: 'site', area: there.id, action: { type: 'line', do: 'lay', id: null, posts: [a.post, ...b.way, b.post], ring: false, set: { open: true } } })
      if (!t.ok) continue
      const more = t.after.areas.find((x) => x.area.id === there.id)!.ride!.crossings - crossings
      // Of two ways that cost the same the act may lay the other, which spares the trail more (2026-12-31): never one that takes more of it.
      const said = trailCrossed(park, a.post)
      expect(more, `${JSON.stringify(a.post)} to ${JSON.stringify(b.post)}`).toBeLessThanOrEqual(said)
      if (more < said) less++
      if (more > 0) over++
      else clear++
    }
  }
  expect(Math.min(over, clear)).toBeGreaterThan(0)
  expect(less).toBeLessThanOrEqual((over + clear) / 10)
  // 20 s, and 61 on the same machine in a slow hour beside three others (2026-12-31).
}, 240_000)

it('and of the places under the pointer one that leaves the trail whole is taken first', () => {
  const spots = stationSpots(park)
  let spared = 0
  for (let c = 0; c < park.kind.length; c++) {
    const at = { x: xOf(c) + 0.5, y: yOf(c) + 0.5 }, near = stationNear(park, at)
    if (!near || near.fault || near.aside) continue
    const under = spots.filter((s) => xOf(c) - xOf(s.post.corner) >= 0 && xOf(c) - xOf(s.post.corner) < 2 && yOf(c) - yOf(s.post.corner) >= 0 && yOf(c) - yOf(s.post.corner) < 2)
    if (!under.some((s) => s.crosses) || !under.some((s) => !s.crosses)) continue
    spared++
    expect(near.spot!.crosses, `square ${c}`).toBe(0)
  }
  expect(spared).toBeGreaterThan(0)
}, 60_000)
