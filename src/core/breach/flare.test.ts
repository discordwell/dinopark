// Round twenty-four (Addendum 25: flares come back, red, built anew and small; behind FLARE.on until look draws one).
import { afterEach, describe, expect, it } from 'vitest'
import type { AnimalTickInput, AnimalTickResult, BreachState, Flare } from '../../contract/breach.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { FLARE } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { tickOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { HOSTILE } from '../../testing/attention.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { IGNORING, stepAnimals } from './animals/step.ts'
import { takeFlares, throwFlare } from './flare.ts'

const base = corridorLevel()
const raptors: BreachLevel = { ...base, packs: base.packs.map((p) => ({ ...p, species: 'velociraptor' as const })) }
const was = { on: FLARE.on, effect: FLARE.effect }
afterEach(() => {
  FLARE.on = was.on
  FLARE.effect = was.effect
})

describe('the flare in your hand', () => {
  it('off (FLARE.on false), a rack gives none and F throws nothing', () => {
    FLARE.on = false
    const b = corridorBreachState(raptors)
    const events: GameEvent[] = []
    expect(takeFlares(b, base.stations[0]!.cell, events).flares).toBeUndefined()
    expect(throwFlare(raptors, { ...b, flares: 1 }, { ...IDLE_INPUT, flare: true }, events).flare).toBeUndefined()
    expect(events).toEqual([])
  })

  it('a rack gives FLARE.atRack the first time, up to FLARE.carryMost; F throws one FLARE.throwMetres where you look and it burns FLARE.burnSeconds', () => {
    FLARE.on = true
    const station = base.stations[0]!.cell
    const events: GameEvent[] = []
    const b: BreachState = { ...corridorBreachState(raptors), player: { ...corridorBreachState(raptors).player, at: corridorPoint(9, 10), yaw: -Math.PI / 2, inside: null, underground: null } }
    const took = takeFlares(b, station, events)
    expect(took.flares).toBe(Math.min(FLARE.carryMost, FLARE.atRack))
    expect(events).toContainEqual({ kind: 'flaresTaken', count: took.flares, carried: took.flares })
    // A rack taken from before gives none.
    expect(takeFlares({ ...took, racksTaken: [station] }, station, []).flares).toBe(took.flares)
    const thrown = throwFlare(raptors, took, { ...IDLE_INPUT, flare: true }, events)
    expect(thrown.flares).toBe(took.flares! - 1)
    expect(distance(thrown.flare!.at, b.player.at)).toBeCloseTo(FLARE.throwMetres, 1)
    expect(((thrown.flare!.until as number) - (b.tick as number)) / TICK_HZ).toBeCloseTo(FLARE.burnSeconds, 5)
    expect(events.at(-1)).toMatchObject({ kind: 'flareThrown', seconds: FLARE.burnSeconds })
    // Burnt out, it goes.
    expect(throwFlare(raptors, { ...thrown, tick: thrown.flare!.until }, IDLE_INPUT, []).flare).toBeUndefined()
  })
})

/** A raptor 7 m east of you stalking, you facing it; a flare burns 10 m north-east of you from tick 0 for `burn` seconds. */
function withFlare(seconds: number, burn: number): { rs: AnimalTickResult[]; flare: Flare } {
  const at = corridorPoint(9, 10)
  const you = { ...corridorBreachState(raptors).player, at, yaw: -Math.PI / 2 }
  const flare: Flare = { at: { x: at.x + 8, z: at.z - 6 }, until: tickOf(Math.round(burn * TICK_HZ)) }
  // Its pack's others feed far off, minding nothing.
  const actors = spawnActors(raptors).map((x, k) => ({ ...x, mode: k === 0 ? ('stalk' as const) : ('feeding' as const), timer: 0, at: { x: at.x + 7 + k * 40, z: at.z } }))
  let i: AnimalTickInput = { tick: tickOf(0), player: you, shotFrom: null, shotHit: null, noises: [], actors, attention: actors.map((_, k) => (k === 0 ? HOSTILE : IGNORING)), headline: startHeadline(raptors), walkedCells: 0, doorGrace: false, lit: false }
  const rs: AnimalTickResult[] = []
  for (let t = 1; t < seconds * TICK_HZ; t++) {
    const r = stepAnimals(raptors, { ...i, tick: tickOf(t), ...(t < (flare.until as number) ? { flare } : {}) })
    rs.push(r)
    i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline, ...(r.hits.length > 0 ? { lastBite: tickOf(t) } : {}) }
  }
  return { rs, flare }
}

describe('what a hunter does about a flare it sees burning', () => {
  it("'draw': it goes to the flare and searches there; no growl and no bite while it burns, and it hunts you again after", () => {
    FLARE.on = true
    FLARE.effect = 'draw'
    const burn = 8
    const { rs, flare } = withFlare(burn + 12, burn)
    const during = rs.slice(0, burn * TICK_HZ - 1)
    expect(during.some((r) => r.hits.length > 0 || r.events.some((e) => e.kind === 'tell' && e.by === 0))).toBe(false)
    expect(distance(during.at(-1)!.actors[0]!.at, flare.at)).toBeLessThan(distance(rs[0]!.actors[0]!.at, flare.at))
    expect(during.at(-1)!.actors[0]).toMatchObject({ mode: 'search', searchAt: flare.at })
    expect(rs.slice(burn * TICK_HZ).some((r) => r.events.some((e) => e.kind === 'tell' && e.by === 0))).toBe(true)
  })

  it("'hold': it stands where it is, facing you, and starts no strike while it burns; after, it growls and may bite", () => {
    FLARE.on = true
    FLARE.effect = 'hold'
    const burn = 8
    const { rs } = withFlare(burn + 8, burn)
    const during = rs.slice(0, burn * TICK_HZ - 1)
    expect(during.some((r) => r.hits.length > 0 || r.events.some((e) => e.kind === 'tell' && e.by === 0) || r.actors[0]!.mode === 'crouch')).toBe(false)
    expect(distance(during.at(-1)!.actors[0]!.at, rs[0]!.actors[0]!.at)).toBeLessThan(0.5)
    expect(rs.slice(burn * TICK_HZ).some((r) => r.events.some((e) => e.kind === 'tell' && e.by === 0))).toBe(true)
  })

  it('off, the same flare does nothing: it growls and bites in the burn', () => {
    FLARE.on = false
    const { rs } = withFlare(8, 8)
    expect(rs.some((r) => r.hits.length > 0)).toBe(true)
  })
})
