/** Seen by three who looked at the day's pictures (2026-12-31): "the walks are empty, stands, stalls and crossings have nobody at them". Whoever the counted guests came with is drawn; nothing counts them. */
import { expect, it } from 'vitest'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { doorOf, penEnds, xOf, yOf } from '../../core/frontback/park.ts'
import { DAY_TICKS } from '../../core/running/clock.ts'
import { playRunning } from '../../core/running/play.ts'
import type { Run } from '../../core/running/state.ts'
import { createPeople, type People } from './people.ts'

/** As few as a zone of the island has: a zoo's guests alone are as many as are ever drawn. */
const zoo = (): Run => { const { run } = playRunning(101, 'follower', { days: 9 }); run.tick = 9 * DAY_TICKS + 280; run.parties = run.parties.filter((_, i) => i % 9 === 0); return run }
const SECONDS = 0.1
const seen = (people: People, run: Run, out: readonly number[] = []) => people.frame(run, 0, SECONDS, undefined, undefined, true, 60, undefined, out).guests.filter((g) => !g.hidden)
const counted = (run: Run): number => run.parties.reduce((n, p) => n + p.size, 0)
const mid = (c: number): { readonly x: number; readonly z: number } => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M })

it('draws the counted and whoever they came with, three for each at the most, and nobody where nobody comes', () => {
  const run = zoo(), people = createPeople(), n = counted(run)
  expect(n).toBeGreaterThan(10)
  const all = seen(people, run)
  expect(all.length).toBeGreaterThan(Math.min(n * 2, PLAN_LOOK.maxWithCompany * 0.8))
  expect(all.length).toBeLessThanOrEqual(n * PLAN_LOOK.company + 4)
  run.parties = []
  expect(seen(createPeople(), run)).toHaveLength(0)
})

it('has most of them at something to see, and the fronts of the pens fuller than the walks between', () => {
  const run = zoo(), people = createPeople(), all = seen(people, run), fronts = run.park.pens.map((p) => mid(penEnds(p).front))
  expect(all.filter((g) => g.clip).length).toBeGreaterThan(all.length * 0.45)
  const by = all.filter((g) => fronts.some((f) => Math.hypot(f.x - g.x, f.z - g.z) < M)).length
  expect(by / fronts.length).toBeGreaterThan(4)
})

it('lets nobody come out of nothing or go into it but at a door, and none of them jump', () => {
  const run = zoo(), people = createPeople(), door = mid(doorOf(run.park.buildings.find((b) => b.kind === 'visitorCenter')!))
  let was = new Map(seen(people, run).map((g) => [g.variant, g]))
  for (let t = 0; t < 60; t += SECONDS) {
    // Half of the counted go home in the middle of it.
    if (Math.abs(t - 20) < SECONDS / 2) run.parties = run.parties.filter((_, i) => i % 2 === 0)
    const others = new Set(people.others().map((o) => o.slot)), now = new Map(seen(people, run).map((g) => [g.variant, g])), after = new Set(people.others().map((o) => o.slot))
    for (const o of people.others()) {
      const before = was.get(o.slot), here = now.get(o.slot)!
      // At the door one goes and another comes, drawn by the same copy.
      const walked = others.has(o.slot) && before !== undefined && Math.hypot(here.x - before.x, here.z - before.z) < 2
      if (!walked) expect(Math.hypot(o.x - door.x, o.z - door.z), 'comes in').toBeLessThan(M)
    }
    for (const slot of others) if (!after.has(slot)) { const g = was.get(slot)!; expect(Math.hypot(g.x - door.x, g.z - door.z), 'is gone').toBeLessThan(M) }
    was = now
  }
})

it('clears the ground round a pen whose animal is out', () => {
  const run = zoo(), people = createPeople(), pen = run.park.pens.map((p) => ({ p, n: 0 })).map(({ p }) => { seen(people, run); const f = mid(penEnds(p).front); return { p, f, n: people.others().filter((o) => Math.hypot(o.x - f.x, o.z - f.z) < 1.5 * M).length } }).sort((a, b) => b.n - a.n)[0]!
  expect(pen.n).toBeGreaterThan(3)
  for (let t = 0; t < 25; t += SECONDS) seen(people, run, [pen.p.id])
  expect(people.others().filter((o) => Math.hypot(o.x - pen.f.x, o.z - pen.f.z) < 1.5 * M).length).toBeLessThan(pen.n / 3)
})
