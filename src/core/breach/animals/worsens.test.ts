// 09 rule 10, section 14 step 1 (lane/pack, 2026-12-20): a job done wakes the sleeping pairs nearest the jobs left, and
// each comes to feed beside the job left nearest it.
import { describe, expect, it } from 'vitest'
import type { Actor, ActorAttention, AnimalTickInput } from '../../../contract/breach.ts'
import { JOB } from '../../data/breach.ts'
import { actorId, packId, tickOf } from '../../ids.ts'
import { distance } from '../../geom/vec2.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { FODDER } from '../../data/animals.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { HOSTILE } from '../../../testing/attention.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../../testing/levels.ts'
import { spawnActors, startHeadline } from './spawn.ts'
import { jobWakes, stepAnimals } from './step.ts'

/** A night with no room (lane/room's `&room=1` is off). */
const NO_ROOM: Pick<BreachLevel, 'room'> = {}

/** You stand far off, by a third job left (`left`'s last), the one you are making for. */
const YOU = { x: 0, z: -5000 }
/** The way out, far from everything. */
const OUT = { x: 0, z: 5000 }
const ASLEEP: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }

/** Pack `p`'s two raptors feeding round (x, 0). */
const pair = (p: number, x: number): Actor[] =>
  [0, 1].map((i) => ({ id: actorId(2 * p + i), kind: 'velociraptor', at: { x: x + i, z: 0 }, facing: 0, mode: 'feeding', timer: 0, rounds: 1, pack: packId(p), pen: null, cause: null }))

describe('a job done wakes the sleeping pairs nearest the jobs left', () => {
  // Pack 0 is already beside the job at 20 (within earshot): not held back. Pack 1 is the nearest of the rest.
  const actors = [...pair(0, 0), ...pair(1, 200), ...pair(2, 300)]
  const attention = actors.map(() => ASLEEP)
  const left = [{ x: 20, z: 0 }, { x: 500, z: 0 }, { x: 0, z: -4990 }]
  const feeds = (as: readonly Actor[], p: number) => as.filter((a) => a.pack === packId(p)).map((a) => a.feedsAt)

  it('wakes the nearest held back, to feed short of the job left nearest it on its own side, asleep to you', () => {
    const one = jobWakes(NO_ROOM, actors, attention, left, YOU, OUT, 1)
    expect(feeds(one, 1)).toEqual([{ x: 20 + JOB.wokenFeedMetres, z: 0 }, { x: 20 + JOB.wokenFeedMetres, z: 0 }])
    expect(feeds(one, 0)).toEqual([undefined, undefined])
    expect(one.every((a) => a.mode === 'feeding')).toBe(true)
    const two = jobWakes(NO_ROOM, actors, attention, left, YOU, OUT, 2)
    expect(feeds(two, 2)).toEqual([{ x: 500 - JOB.wokenFeedMetres, z: 0 }, { x: 500 - JOB.wokenFeedMetres, z: 0 }])
    expect(distance(two[4]?.feedsAt ?? { x: 0, z: 0 }, left[1]!)).toBeCloseTo(JOB.wokenFeedMetres)
  })

  it('wakes none awake to you, searching, dead or turned (a pair sent home stays home)', () => {
    const busy = actors.map((a): Actor => (a.pack === packId(1) ? { ...a, turned: { phase: 'gone', since: tickOf(0) } } : a.pack === packId(2) && a.id === actorId(5) ? { ...a, mode: 'dead' } : a))
    expect(jobWakes(NO_ROOM, busy, attention, left, YOU, OUT, 3)).toBe(busy)
    expect(jobWakes(NO_ROOM, actors, attention.map((x, i) => (i === 2 ? HOSTILE : x)), left, YOU, OUT, 1).filter((a) => a.feedsAt !== undefined).map((a) => a.pack)).toEqual([packId(2), packId(2)])
    expect(jobWakes(NO_ROOM, actors.map((a) => (a.pack === packId(1) ? { ...a, mode: 'search' as const } : a)), attention, left, YOU, OUT, 1).filter((a) => a.feedsAt !== undefined).map((a) => a.pack)).toEqual([packId(2), packId(2)])
  })

  it('sends none to the job left nearest you, the one you are making for', () => {
    // You by the job at 20: pack 0 beside it stays; packs 1 and 2 go to the one at 500 (the third is farther).
    const toward = jobWakes(NO_ROOM, actors, attention, left, { x: 0, z: 30 }, OUT, 3)
    expect([0, 1, 2].map((p) => feeds(toward, p)[0])).toEqual([undefined, { x: 500 - JOB.wokenFeedMetres, z: 0 }, { x: 500 - JOB.wokenFeedMetres, z: 0 }])
    // With one job left, it is the one.
    expect(feeds(jobWakes(NO_ROOM, actors, attention, [left[0]!], { x: 0, z: 30 }, OUT, 1), 1)).toEqual([{ x: 20 + JOB.wokenFeedMetres, z: 0 }, { x: 20 + JOB.wokenFeedMetres, z: 0 }])
  })

  it('spares the pairs by the way out: they are the end of the night', () => {
    expect(feeds(jobWakes(NO_ROOM, actors, attention, left, YOU, { x: 200, z: JOB.wakeSparesOutMetres - 1 }, 1), 1)).toEqual([undefined, undefined])
    expect(feeds(jobWakes(NO_ROOM, actors, attention, left, YOU, { x: 200, z: JOB.wakeSparesOutMetres - 1 }, 1), 2)).toEqual([{ x: 500 - JOB.wokenFeedMetres, z: 0 }, { x: 500 - JOB.wokenFeedMetres, z: 0 }])
  })

  it('never wakes the pair a room\'s held pen holds (09 rule 3), and wakes the next nearest in its place', () => {
    const room = { hatches: [{ holder: { pack: packId(1), ring: [], roundSeconds: 1 } }] } as unknown as Pick<BreachLevel, 'room'>['room']
    const woke = jobWakes({ room }, actors, attention, left, YOU, OUT, 1)
    expect(woke.filter((a) => a.feedsAt !== undefined).map((a) => a.pack)).toEqual([packId(2), packId(2)])
  })

  it('off, or with no job left, wakes nobody', () => {
    expect(jobWakes(NO_ROOM, actors, attention, left, YOU, OUT, 0)).toBe(actors)
    expect(jobWakes(NO_ROOM, actors, attention, [], YOU, OUT, 2)).toBe(actors)
  })
})

describe('a woken pair feeds at its new place', () => {
  const base = corridorLevel()
  const level: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, species: 'velociraptor' as const, count: 2 })) }
  const there = corridorPoint(12, 14)

  it('walks there asleep to you and stays; without it, it stays at its own food', () => {
    const run = (feedsAt?: typeof there) => {
      const actors = spawnActors(level).map((a) => (a.pack !== null && feedsAt !== undefined ? { ...a, feedsAt } : a))
      const player = { ...corridorBreachState(level).player, at: corridorPoint(2, 2) }
      let i: AnimalTickInput = { tick: tickOf(0), player, shotFrom: null, shotHit: null, noises: [], actors, attention: actors.map(() => ASLEEP), headline: startHeadline(level), walkedCells: 0, doorGrace: false, lit: false }
      for (let t = 0; t < 30 * TICK_HZ; t++) {
        const r = stepAnimals(level, { ...i, tick: tickOf(t) })
        i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline }
      }
      return i
    }
    const woke = run(there)
    const pack = woke.actors.filter((a) => a.pack !== null)
    expect(pack.map((a) => a.mode)).toEqual(['feeding', 'feeding'])
    for (const a of pack) expect(distance(a.at, there)).toBeLessThan(FODDER.feedSpreadMetres + 0.5)
    expect(woke.attention.every((x) => x.state === 'ignoring')).toBe(true)
    for (const a of run().actors.filter((x) => x.pack !== null)) expect(distance(a.at, there)).toBeGreaterThan(50)
  })
})
