// 09 rule 10, section 14 step 1 (lane/pack, 2026-12-20): a job done wakes the sleeping pairs nearest the jobs left.
import { describe, expect, it } from 'vitest'
import type { Actor, ActorAttention } from '../../../contract/breach.ts'
import { JOB } from '../../data/breach.ts'
import { actorId, packId, tickOf } from '../../ids.ts'
import { HOSTILE } from '../../../testing/attention.ts'
import { jobWakes } from './step.ts'

const ASLEEP: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }

/** Pack `p`'s two raptors feeding round (x, 0). */
const pair = (p: number, x: number): Actor[] =>
  [0, 1].map((i) => ({ id: actorId(2 * p + i), kind: 'velociraptor', at: { x: x + i, z: 0 }, facing: 0, mode: 'feeding', timer: 0, rounds: 1, pack: packId(p), pen: null, cause: null }))

describe('a job done wakes the sleeping pairs nearest the jobs left', () => {
  const actors = [...pair(0, 0), ...pair(1, 100), ...pair(2, 300)]
  const attention = actors.map(() => ASLEEP)
  const left = [{ x: 120, z: 0 }, { x: 400, z: 0 }]

  it('wakes the nearest first, each to the job left nearest it, searching', () => {
    const one = jobWakes(actors, attention, left, 1)
    expect(one.actors.filter((a) => a.mode === 'search').map((a) => a.pack)).toEqual([packId(1), packId(1)])
    expect(one.actors[2]).toMatchObject({ mode: 'search', searchAt: { x: 120, z: 0 }, timer: JOB.wokenSeconds })
    expect(one.attention[2]).toMatchObject({ state: 'warning', by: 'relay' })
    const two = jobWakes(actors, attention, left, 2)
    expect(two.actors[4]).toMatchObject({ mode: 'search', searchAt: { x: 400, z: 0 } })
    expect(two.actors[0]?.mode).toBe('feeding')
  })

  it('wakes none that is awake to you, searching, dead or turned (a pair sent home stays home)', () => {
    const busy = actors.map((a): Actor => (a.pack === packId(1) ? { ...a, turned: { phase: 'gone', since: tickOf(0) } } : a.pack === packId(2) ? { ...a, mode: 'search' } : a))
    const woke = jobWakes(busy, attention.map((x, i) => (i === 0 ? HOSTILE : x)), left, 3)
    expect(woke.actors.filter((a, i) => a.mode !== busy[i]?.mode)).toEqual([])
  })

  it('off, or with no job left, wakes nobody', () => {
    expect(jobWakes(actors, attention, left, 0).actors).toBe(actors)
    expect(jobWakes(actors, attention, [], 2).actors).toBe(actors)
  })
})
