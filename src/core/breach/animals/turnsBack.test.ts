/**
 * 2026-12-23: no animal flicks between two ways on the spot. Playtest one-4's first animal, exposed's triceratops walking off from the guard post,
 * "began to flip between two directions, side on and head on, every few frames, on the spot": it stood at a corner, sent round it one tick and
 * back the next (way.ts onRound).
 */
import { describe, expect, it } from 'vitest'
import type { Actor } from '../../../contract/breach.ts'
import { FELT } from '../../data/felt.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { distance, type Vec2 } from '../../geom/vec2.ts'
import * as exact from '../../geom/exactMath.ts'
import { levelNav } from '../../../level/geometry.ts'
import { oneNight, stepNight } from '../../testing/oneNight.ts'
import { groundAt } from '../../ground/world.ts'
import { packId, tickOf } from '../../ids.ts'
import { bigPasses } from './bigWay.ts'
import { stepAnimals, walkPointOn } from './step.ts'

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
    const from = act.breach.headline.at, door = act.level.opening.door
    // Its way home keeps off the door he came out of: on sprawling it doubled back past it and bit him in his first minute (2026-12-23).
    expect(bigPasses(act.level, from, act.breach.headline.goal!, door)).toBeGreaterThan(distance(from, door) - 8.5)
    // He stands at the door, and saw the last of it some 68 metres off (R446): its way may bend, as on sprawling, but he has it in no picture again, and in a minute it is well away.
    const facings: number[] = []
    let nearest = Infinity
    for (let i = 0; i < 60 * TICK_HZ; i++) {
      act = stepNight(act).act
      facings.push(act.breach.headline.facing)
      nearest = Math.min(nearest, distance(door, act.breach.headline.at))
    }
    expect(flips(facings)).toBeLessThan(3)
    expect(nearest).toBeGreaterThan(FELT.shown.open)
    expect(distance(door, act.breach.headline.at)).toBeGreaterThan(80)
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

// Compact, 2026-12-23: while a man died for a player who stirred, one of the other pair trod to and fro over its place every tick for three seconds.
it('through a man\'s scene a hunter stands off you and does not tread to and fro', () => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  const { level, breach: b } = act
  const you = { x: 205, z: 289.2 }
  const one = b.actors.find((a) => a.pack !== null)!
  const pack = b.prowl!.map((m) => (m.pack === one.pack ? { ...m, knows: 'coming' as const, since: b.tick, sure: 1, hadYou: b.tick } : m))
  let actors: readonly Actor[] = b.actors.map((a) => (a.id === one.id ? { ...a, mode: 'stalk' as const, timer: 0, at: { x: 205.44, z: 292.9 } } : { ...a, mode: 'dead' as const }))
  let attention = b.attention.map((x, i) => (i === (one.id as number) ? { state: 'hostile' as const, seconds: 30, by: 'sight' as const, noticed: 5 } : x))
  const [facings, gone] = [[] as number[], [] as number[]]
  for (let i = 0; i < 2.2 * TICK_HZ; i++) {
    const player = { ...b.player, at: { x: you.x, z: you.z + (i % 2) * 0.1 }, feet: groundAt(level, you), inside: null, underground: null }
    const was = actors[one.id as number]!
    const r = stepAnimals(level, { tick: tickOf((b.tick as number) + i), player, from: player.at, shotFrom: null, shotHit: null, noises: [], actors, attention, headline: b.headline, walkedCells: 0, doorGrace: false, lit: false, shielded: true, prowl: pack, scene: { man: { x: you.x + 3.5, z: you.z + 3 }, pack: packId(99) } })
    actors = r.actors
    attention = [...r.attention] as typeof attention
    const now = actors[one.id as number]!
    facings.push(now.facing)
    gone.push(distance(was.at, now.at))
  }
  expect(flips(facings)).toBe(0)
  const settled = gone.slice(TICK_HZ)
  expect(settled.reduce((x, y) => x + y, 0)).toBeLessThan(0.5)
  // Its head goes from side to side, and does not start.
  expect(Math.max(...facings.slice(TICK_HZ).map((f, i, all) => (i === 0 ? 0 : turnedBy(f, all[i - 1]!))))).toBeLessThan(0.2)
})
