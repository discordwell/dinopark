/**
 * 2026-12-23: no animal flicks between two ways on the spot. Playtest one-4's first animal, exposed's triceratops walking off from the guard post,
 * "began to flip between two directions, side on and head on, every few frames, on the spot": it stood at a corner, sent round it one tick and
 * back the next (way.ts onRound).
 */
import { describe, expect, it } from 'vitest'
import { TICK_HZ } from '../../data/scale.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import * as exact from '../../geom/exactMath.ts'
import { levelNav } from '../../../level/geometry.ts'
import { oneNight, stepNight } from '../../testing/oneNight.ts'
import { walkPointOn } from './step.ts'

const PARKS = ['compact', 'sprawling', 'exposed'] as const
const turnedBy = (a: number, b: number): number => Math.abs(exact.atan2(exact.sin(a - b), exact.cos(a - b)))

/** Ticks a body turned more than half about, having done so within the half second before. */
function flips(facings: readonly number[]): number {
  let [last, n] = [-99, 0]
  for (let i = 1; i < facings.length; i++) {
    if (turnedBy(facings[i]!, facings[i - 1]!) < Math.PI / 2) continue
    if (i - last <= TICK_HZ / 2) n++
    last = i
  }
  return n
}

describe.each(PARKS)('%s', (park) => {
  it('the big one walks off from the guard post and gets away', () => {
    let act = oneNight(park)
    while (act.breach.opening !== null) act = stepNight(act).act
    const from = act.breach.headline.at
    const facings: number[] = []
    let farthest = 0
    for (let i = 0; i < 40 * TICK_HZ; i++) {
      act = stepNight(act).act
      facings.push(act.breach.headline.facing)
      farthest = Math.max(farthest, distance(from, act.breach.headline.at))
    }
    expect(flips(facings)).toBeLessThan(3)
    expect(farthest).toBeGreaterThan(40)
  })

  it('a body sent across the park from any open place goes on and does not turn back and forth', () => {
    const { level } = oneNight(park)
    const nav = levelNav(level)
    const open: Vec2[] = []
    for (let k = 0; k < nav.blocked.length; k += 997) if (!nav.blocked[k]) open.push({ x: nav.origin.x + ((k % nav.cols) + 0.5) * nav.cellSize, z: nav.origin.z + (Math.floor(k / nav.cols) + 0.5) * nav.cellSize })
    const stuck: string[] = []
    open.forEach((from, i) => {
      // Toward the open place nearest thirty metres off, another way each time.
      const to = open.filter((p) => p !== from).sort((a, b) => Math.abs(distance(a, from) - 30) - Math.abs(distance(b, from) - 30))[i % 3]
      if (to === undefined) return
      let at = from
      const facings: number[] = []
      for (let k = 0; k < 25 * TICK_HZ; k++) {
        const on = walkPointOn(level, at, to, 3)
        if (on === null || distance(at, to) < 1) break
        at = on.at
        facings.push(on.facing)
      }
      if (flips(facings) > 2) stuck.push(`${from.x},${from.z} to ${to.x},${to.z}: ${flips(facings)} at ${at.x.toFixed(2)},${at.z.toFixed(2)}`)
    })
    expect(stuck).toEqual([])
  })
})
