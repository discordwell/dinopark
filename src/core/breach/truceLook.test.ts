/**
 * R89 (2026-12-17): "From the door to the first station the route on the map passes one feeding animal
 * near enough to see whole, in the light of something, that does the same: looks, and lets you pass."
 * A truce pack (`LevelPack.truce`) that sees you looks once (`animalLooks`) and never turns for it; the
 * same pack without the truce warns and comes (R59). What it hears still moves it.
 */
import { describe, expect, test } from 'vitest'
import type { AnimalTickInput, AnimalTickResult, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { TRUCE } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, tickOf } from '../ids.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { cell } from '../../testing/parks.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { IGNORING, stepAnimals } from './animals/step.ts'

const corridor = corridorLevel()
const m = corridor.cellWorldMetres
/** A raptor pack feeding on the walk at (8, 10), out of reach of the relay. */
const raptors = (truce: boolean): BreachLevel => ({
  ...corridor,
  packs: corridor.packs.map((p) => ({ ...p, cell: cell(8, 10), species: 'velociraptor' as const, ...(truce ? { truce: true as const } : {}) })),
})

function stand(level: BreachLevel, seconds: number): AnimalTickResult[] {
  const start = corridorBreachState(level).player
  // 12 m from them, on the walk, in plain sight.
  const at: PlayerState = { ...start, at: { x: cellCentreWorld(cell(8, 10), m).x + 12, z: cellCentreWorld(cell(8, 10), m).z } }
  const actors = spawnActors(level)
  let i: AnimalTickInput = {
    tick: tickOf(0), player: at, shotFrom: null, shotHit: null, flareThrown: null, noises: [], actors,
    attention: actors.map(() => IGNORING), headline: startHeadline(level), activeFlares: [], walkedCells: 0,
    doorGrace: false, lit: false, companion: null,
  }
  const out: AnimalTickResult[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const r = stepAnimals(level, { ...i, tick: tickOf(t) })
    out.push(r)
    i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline, activeFlares: r.activeFlares }
  }
  return out
}

describe('R89: the animal on the way looks, and lets you pass', () => {
  test('a truce pack that sees you looks once and never turns', () => {
    const run = stand(raptors(true), 20)
    const looks = run.flatMap((r) => r.events.filter((e) => e.kind === 'animalLooks'))
    expect(looks).toHaveLength(1)
    expect(looks[0]).toMatchObject({ kind: 'animalLooks', seconds: TRUCE.lookSeconds })
    expect(run.every((r) => r.attention.every((a) => a.state === 'ignoring'))).toBe(true)
    expect(run.flatMap((r) => r.hits)).toEqual([])
  })

  test('the same pack without the truce warns and comes (R59)', () => {
    const run = stand(raptors(false), 20)
    expect(run.some((r) => r.attention.some((a) => a.state === 'hostile'))).toBe(true)
    expect(run.flatMap((r) => r.events).some((e) => e.kind === 'animalLooks')).toBe(false)
  })
})
