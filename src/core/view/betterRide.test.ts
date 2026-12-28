/** day-6, 2026-12-27 (D347): "Sorry, Dimple has a quiet stretch ... there could be a hump there": he built it, and the ride was worse, 8.9 to 8.8. What is advised is tried first. */
import { expect, it } from 'vitest'
import { COASTER } from '../data/coaster.ts'
import { playIsle } from '../areas/play.ts'
import { lent } from '../areas/site.ts'
import { landingZoo } from '../areas/zoo.ts'
import { act } from '../frontback/actions.ts'
import { trackFault } from '../frontback/coasterAct.ts'
import { readCoaster, readCoasters } from '../frontback/coasterRead.ts'
import type { FbCoaster } from '../frontback/park.ts'
import { createRng } from '../rng.ts'
import { goodCoaster } from '../running/coasterBuilders.ts'
import { betterRideOf } from './betterRide.ts'
import { lullOf, quietIn } from './coasterView.ts'

it('speaks of a hump or a dip only where the ride laid so is better by what its card shows, and by just as much as it says', () => {
  let spoken = 0, silent = 0, worse = 0
  // The first of the islands with room for a ride.
  for (const n of [3, 1, 6, 4]) if (spoken < 4 || worse === 0) for (const isle of [playIsle(n, landingZoo(n), 'sensible', 10).isle]) for (const area of isle.areas.filter((a) => a.id === 'landing' || a.id === 'stables')) {
    const site = { ...lent(area, isle.day), cashM: 1000 }, lay = goodCoaster(site, createRng(3).fork('better'), 300, 20), out = lay && act(site, lay)
    if (!out?.ok) continue
    const own = out.park.coasters!.at(-1)!, n = own.track.length
    // The ride itself, and the same with its end run ever flatter, as somebody lays it who has run out of hills.
    for (let flat = 0; flat < n - 2; flat += 2) for (const up of [COASTER.up.station, 3]) {
      const track = own.track.map((t, i) => (i > n - 2 - flat && i < n - 1 && t.up > 0 ? { ...t, up } : t)), c: FbCoaster = { ...own, track }
      if (trackFault(out.park, c.station, track, c.id).fault) continue
      const park = { ...out.park, coasters: [c] }, r = readCoaster(park, c)!, better = betterRideOf(park, c, r)
      if (!lullOf(r)) { expect(better).toBeNull(); continue }
      // What he was told before: a hump, anywhere in it.
      const q = quietIn(r)
      for (const [i, p] of r.run.pieces.entries()) {
        const s = r.run.points[p.b]!.s, hump = track.map((t, k) => (k === i && k < n - 1 ? { ...t, up: Math.min(COASTER.up.most, t.up + 1) } : t))
        if (s > q.from && s < q.to && !trackFault(park, c.station, hump, c.id).fault && readCoaster(park, { ...c, track: hump })!.thrill < r.thrill) worse++
      }
      if (!better) { silent++; continue }
      spoken++
      const laid = act(park, { type: 'coaster', do: 'lay', id: c.id, station: c.station, track: better.track })
      expect(laid.ok).toBe(true)
      if (!laid.ok) continue
      const then = readCoasters(laid.park).get(c.id)!.thrill
      expect(then).toBeCloseTo(better.then, 6)
      expect(Number(then.toFixed(1))).toBeGreaterThan(Number(r.thrill.toFixed(1)))
    }
  }
  expect(spoken, `${silent} silent`).toBeGreaterThan(3)
  expect(worse).toBeGreaterThan(0)
}, 120_000)
