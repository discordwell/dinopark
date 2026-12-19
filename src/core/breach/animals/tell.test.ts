// R139: no hit comes with nothing before it. Round sixteen (the owner's since 2026-12-19, "if the player doesn't see it
// it doesn't matter"; the coordinator's (c)): a hit lands only if its striker stood in your frame the whole of the last
// second. One out of your frame tells where it is, and holds until you have seen it.
import { describe, expect, it } from 'vitest'
import type { AnimalTickInput, AnimalTickResult, Framed } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { STRIKE_WARNING } from '../../data/animals.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { tickOf } from '../../ids.ts'
import { HOSTILE } from '../../../testing/attention.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../../testing/levels.ts'
import { spawnActors, startHeadline } from './spawn.ts'
import { stepAnimals } from './step.ts'

const base = corridorLevel()
const raptors: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
const at = corridorPoint(9, 10)

/** One raptor east of you, 4 m off crouched to leap or 6 m off stalking; you face `yaw`. Returns each tick's result. */
function night(yaw: number, seconds: number, crouched: boolean, from = 0, framed?: Framed): AnimalTickResult[] {
  const you = { ...corridorBreachState(raptors).player, at, yaw }
  const actors = spawnActors(raptors).map((x, k) => ({ ...x, at: { x: at.x + (crouched ? 4 : 6) + k * 40, z: at.z }, mode: crouched ? ('crouch' as const) : ('stalk' as const), timer: crouched ? 0.1 : 0, ...(k === 0 && framed ? { framed } : {}) }))
  let i: AnimalTickInput = { tick: tickOf(0), player: you, shotFrom: null, shotHit: null, flareThrown: null, noises: [], actors, attention: actors.map(() => HOSTILE), headline: startHeadline(raptors), activeFlares: [], walkedCells: 0, doorGrace: false, lit: false }
  const out: AnimalTickResult[] = []
  for (let t = from; t < from + seconds * TICK_HZ; t++) {
    const r = stepAnimals(raptors, { ...i, tick: tickOf(t) })
    out.push(r)
    i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline }
  }
  return out
}

const firstTick = (rs: readonly AnimalTickResult[], f: (r: AnimalTickResult) => boolean): number => rs.findIndex(f)

describe('R139: a warning before every hit', () => {
  // Facing east is yaw -pi/2 (forward(yaw) runs along atan2(-x, -z)).
  it('a raptor behind you tells where it is, and holds: no hit lands while you never see it', () => {
    const rs = night(Math.PI / 2, 8, true)
    const tell = firstTick(rs, (r) => r.events.some((e) => e.kind === 'tell' && e.by === 0))
    expect(tell).toBeGreaterThanOrEqual(0)
    expect(rs[tell]?.events).toContainEqual({ kind: 'tell', by: 0, at: expect.any(Object), inSeconds: STRIKE_WARNING.tellSeconds })
    expect(rs.some((r) => r.hits.length > 0)).toBe(false)
  })

  it('three seconds in your frame two and a half seconds ago is not a second just now: it tells and holds', () => {
    // A frame clock that ran down at half the pace kept 1.75 s here, and the hit landed bare (sprawling, the first-timer).
    const rs = night(Math.PI / 2, 4, true, 75, { seconds: 3, at: tickOf(0) })
    expect(firstTick(rs, (r) => r.events.some((e) => e.kind === 'tell' && e.by === 0))).toBeGreaterThanOrEqual(0)
    expect(rs.some((r) => r.hits.length > 0)).toBe(false)
  })

  it('a raptor that left your frame a moment ago, after a second in it, holds until it is back in it a whole second', () => {
    const rs = night(Math.PI / 2, 4, true, 3, { seconds: 1.5, at: tickOf(0) })
    expect(rs.some((r) => r.hits.length > 0)).toBe(false)
  })

  it('a raptor stalking in front of you gives no tell; you saw it come', () => {
    const rs = night(-Math.PI / 2, 8, false)
    expect(rs.some((r) => r.hits.length > 0)).toBe(true)
    expect(rs.some((r) => r.events.some((e) => e.kind === 'tell'))).toBe(false)
  })
})
