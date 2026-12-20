// 09 rule 10, section 14 step 1 (lane/pack, 2026-12-20): a job done wakes the sleeping pairs nearest the jobs left, and
// each comes to feed beside the job left nearest it.
import { describe, expect, it } from 'vitest'
import type { Actor, ActorAttention } from '../../../contract/breach.ts'
import { JOB } from '../../data/breach.ts'
import { actorId, packId, tickOf } from '../../ids.ts'
import { distance } from '../../geom/vec2.ts'
import { HOSTILE } from '../../../testing/attention.ts'
import { jobWakes } from './step.ts'

const ASLEEP: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }

/** Pack `p`'s two raptors feeding round (x, 0). */
const pair = (p: number, x: number): Actor[] =>
  [0, 1].map((i) => ({ id: actorId(2 * p + i), kind: 'velociraptor', at: { x: x + i, z: 0 }, facing: 0, mode: 'feeding', timer: 0, rounds: 1, pack: packId(p), pen: null, cause: null }))

describe('a job done wakes the sleeping pairs nearest the jobs left', () => {
  // Pack 0 is already beside the job at 20 (within earshot): not held back. Pack 1 is the nearest of the rest.
  const actors = [...pair(0, 0), ...pair(1, 200), ...pair(2, 300)]
  const attention = actors.map(() => ASLEEP)
  const left = [{ x: 20, z: 0 }, { x: 500, z: 0 }]
  const feeds = (as: readonly Actor[], p: number) => as.filter((a) => a.pack === packId(p)).map((a) => a.feedsAt)

  it('wakes the nearest held back, to feed short of the job left nearest it on its own side, asleep to you', () => {
    const one = jobWakes(actors, attention, left, 1)
    expect(feeds(one, 1)).toEqual([{ x: 20 + JOB.wokenFeedMetres, z: 0 }, { x: 20 + JOB.wokenFeedMetres, z: 0 }])
    expect(feeds(one, 0)).toEqual([undefined, undefined])
    expect(one.every((a) => a.mode === 'feeding')).toBe(true)
    const two = jobWakes(actors, attention, left, 2)
    expect(feeds(two, 2)).toEqual([{ x: 500 - JOB.wokenFeedMetres, z: 0 }, { x: 500 - JOB.wokenFeedMetres, z: 0 }])
    expect(distance(two[4]?.feedsAt ?? { x: 0, z: 0 }, left[1]!)).toBeCloseTo(JOB.wokenFeedMetres)
  })

  it('wakes none awake to you, searching, dead or turned (a pair sent home stays home)', () => {
    const busy = actors.map((a): Actor => (a.pack === packId(1) ? { ...a, turned: { phase: 'gone', since: tickOf(0) } } : a.pack === packId(2) && a.id === actorId(5) ? { ...a, mode: 'dead' } : a))
    expect(jobWakes(busy, attention, left, 3)).toBe(busy)
    expect(jobWakes(actors, attention.map((x, i) => (i === 2 ? HOSTILE : x)), left, 1).filter((a) => a.feedsAt !== undefined).map((a) => a.pack)).toEqual([packId(2), packId(2)])
    expect(jobWakes(actors.map((a) => (a.pack === packId(1) ? { ...a, mode: 'search' as const } : a)), attention, left, 1).filter((a) => a.feedsAt !== undefined).map((a) => a.pack)).toEqual([packId(2), packId(2)])
  })

  it('off, or with no job left, wakes nobody', () => {
    expect(jobWakes(actors, attention, left, 0)).toBe(actors)
    expect(jobWakes(actors, attention, [], 2)).toBe(actors)
  })
})
