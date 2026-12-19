/**
 * Sound eleven (the brief: "a player with their back to it hears an uneven walk going away"; actors' beats, 12:13Z): a hurt
 * animal's feet land on the drawn limp's cycle, weak foot first, short then long, at the pace it goes, and not standing.
 */
import { describe, expect, it } from 'vitest'
import { LIMP_GAIT } from '../../core/data/sound.ts'
import { createGait, limpCycleOf, type Foot } from './gait.ts'
import type { HeardAnimal } from './scene.ts'
import type { AnimalKind } from './voices.ts'

/** The feet heard over `seconds` of an animal of `kind` going away at `pace` m/s, told every `frame` seconds. */
function walk(kind: AnimalKind, pace: number, seconds: number, frame = 1 / 60): Foot[] {
  const gait = createGait()
  const feet: Foot[] = []
  for (let t = 0; t < seconds; t += frame) {
    const a: HeardAnimal = { at: { x: 0, z: 3 + pace * t }, kind, hunts: false, key: 'actor:1', limping: true }
    feet.push(...gait.update([a], { x: 0, z: 0 }, t, t + 0.35))
  }
  return feet
}

describe('sound eleven: a limp heard on the drawn cycle', () => {
  it('a hurt triceratops walking home at 1.5 m/s: one cycle each 1.144 s (its clip at its calibrated pace), weak foot then sound foot 0.35 on', () => {
    const feet = walk('triceratops', 1.5, 8)
    const weak = feet.filter((f) => f.weak).map((f) => f.t)
    expect(weak.length).toBeGreaterThanOrEqual(6)
    for (let i = 1; i < weak.length; i++) expect(weak[i]! - weak[i - 1]!).toBeCloseTo(1.144, 2)
    for (const f of feet.filter((x) => !x.weak && x.t > weak[0]!)) expect(weak.some((w) => Math.abs(f.t - (w + LIMP_GAIT.soundAt * 1.144)) < 1e-6)).toBe(true)
  })

  it('a wounded raptor running at 5.25 m/s takes its limping run: 0.36 s a cycle, short-long', () => {
    expect(limpCycleOf('velociraptor', 5.25)).toBeCloseTo(0.36, 6)
    expect(limpCycleOf('velociraptor', 1.5)).toBeCloseTo(0.76, 6)
    const feet = walk('velociraptor', 5.25, 3)
    const times = feet.map((f) => f.t)
    const gaps = times.slice(1).map((t, i) => t - times[i]!)
    // Weak to sound foot short (0.35 of a cycle), sound to weak long (0.65): uneven every step.
    for (let i = 0; i < gaps.length; i++) expect(gaps[i]!).toBeCloseTo(feet[i]!.weak ? 0.35 * 0.36 : 0.65 * 0.36, 3)
  })

  it('a cycle scales with the pace heard, and an animal standing still makes none', () => {
    expect(limpCycleOf('triceratops', 0.75)).toBeCloseTo(2 * 1.144, 6)
    expect(walk('triceratops', 0, 4)).toEqual([])
    expect(limpCycleOf('compy', 2)).toBeNull()
  })
})
