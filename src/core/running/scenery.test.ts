import { expect, test } from 'vitest'
import { playRunning } from './play.ts'
import { reachShare } from './sights.ts'
import { replay } from './step.ts'

test('something to sit on brings a long walk within more legs, and never puts a pen out of reach', () => {
  for (let steps = 1; steps < 40; steps++) for (let rests = 1; rests < 4; rests++) {
    expect(reachShare(steps, { rests, lit: false })).toBeGreaterThanOrEqual(reachShare(steps, { rests: rests - 1, lit: false }))
  }
  expect(reachShare(34, { rests: 3, lit: false })).toBeGreaterThan(reachShare(34) + 0.3)
})

test('guests use what stands by the walk, and the log gives the same zoo again', () => {
  const { run, entries } = playRunning(5, 'optimiser', { days: 6, endsAt: null })
  expect(run.park.decor!.length).toBeGreaterThan(5)
  const again = replay({ seed: 5, endsAt: null, entries, tick: run.tick })
  expect([again.park.decor, again.flowM, again.today.guests, again.parties.length]).toEqual([run.park.decor, run.flowM, run.today.guests, run.parties.length])
  const noon = replay({ seed: 5, endsAt: null, entries, tick: run.tick - 600 })
  expect([...noon.used.values()].reduce((n, x) => n + x, 0)).toBeGreaterThan(20)
}, 60_000)
