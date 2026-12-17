/**
 * R87 (2026-12-17): a relay is loud when it comes on, not while you hold it. The packs that hear it go
 * to `warning` and come to the relay, to the noise and not to the player (mode `search`); a player who
 * has left the platform and is out of their sight when they arrive is not hunted: they search it for
 * `RELAY_SEARCH.seconds` and go back to their food. A player who stays is found, warning first (R81).
 */
import { describe, expect, test } from 'vitest'
import type { AnimalTickInput, AnimalTickResult, Noise, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { HUNTER_SIGHT, RELAY_SEARCH, TRUCE } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { cellCentreWorld, tickOf } from '../ids.ts'
import { distance } from '../geom/vec2.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { cell } from '../../testing/parks.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { IGNORING, stepAnimals } from './animals/step.ts'

const corridor = corridorLevel()
const m = corridor.cellWorldMetres
const box = cellCentreWorld(corridor.relays[0]!.cell, m)
// The relay's raptors feed two cells north of its box, out of sight of a player holding it.
const level: BreachLevel = { ...corridor, packs: corridor.packs.map((p) => ({ ...p, cell: cell(12, 8), species: 'velociraptor' as const })) }
const player = corridorBreachState(level).player
const horn: Noise = { kind: 'relay', at: box, cells: TRUCE.noise.relay.cells }

function play(at: PlayerState, lit: boolean, seconds: number): AnimalTickResult[] {
  const actors = spawnActors(level)
  let i: AnimalTickInput = {
    tick: tickOf(0),
    player: at,
    shotFrom: null,
    shotHit: null,
    flareThrown: null,
    noises: [horn],
    actors,
    attention: actors.map(() => IGNORING),
    headline: startHeadline(level),
    activeFlares: [],
    walkedCells: 0,
    doorGrace: false,
    lit,
    companion: null,
  }
  const out: AnimalTickResult[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const r = stepAnimals(level, { ...i, tick: tickOf(t), ...(t === 0 ? {} : { noises: [] }) })
    out.push(r)
    i = { ...i, actors: r.actors, attention: r.attention, headline: r.headline, activeFlares: r.activeFlares }
  }
  return out
}

const raptors = (r: AnimalTickResult) => r.actors.filter((a) => a.pack !== null)

describe('R87: the relay\'s packs come to the noise, not to you', () => {
  test('on the horn they warn and come to the relay; a player gone into the dark is not hunted, and they go back to their food', () => {
    const away = { ...player, at: { x: box.x, z: box.z + 30 } }
    const run = play(away, false, 60)
    const first = run[0]!
    for (const a of raptors(first)) {
      expect(first.attention[a.id]).toMatchObject({ state: 'warning', by: 'relay' })
      expect(a.mode).toBe('search')
    }
    // They reach the platform, and never come for the player beyond it.
    expect(run.some((r) => raptors(r).every((a) => distance(a.at, box) <= RELAY_SEARCH.circleMetres + 1))).toBe(true)
    for (const r of run) {
      for (const a of raptors(r)) expect(r.attention[a.id]?.state).not.toBe('hostile')
      expect(r.hits).toEqual([])
    }
    // The search ends within its time and the walk there; then they feed again, ignoring you.
    const last = run.at(-1)!
    for (const a of raptors(last)) {
      expect(a.mode).toBe('feeding')
      expect(last.attention[a.id]?.state).toBe('ignoring')
    }
    const searched = run.filter((r) => raptors(r).some((a) => a.mode === 'search')).length / TICK_HZ
    expect(searched).toBeGreaterThanOrEqual(RELAY_SEARCH.seconds)
  })

  test('a player who stays on the lit platform is found by sight, warned first, and taken', () => {
    const run = play({ ...player, at: { x: box.x + 1, z: box.z } }, true, 60)
    const hit = run.findIndex((r) => r.hits.length > 0)
    expect(hit).toBeGreaterThan(0)
    const found = run.findIndex((r) => raptors(r).some((a) => r.attention[a.id]?.by === 'sight'))
    expect(found).toBeGreaterThan(0)
    expect(run[found]!.attention.find((a) => a.by === 'sight')?.state).toBe('warning')
    expect((hit - found) / TICK_HZ).toBeGreaterThanOrEqual(TRUCE.warnBeforeAttackSeconds)
    expect((hit - found) / TICK_HZ).toBeGreaterThanOrEqual(HUNTER_SIGHT.hostileSeconds - HUNTER_SIGHT.warnSeconds - 1 / TICK_HZ)
  })

  test('the small ones still only scatter from the horn (R72)', () => {
    // The corridor's own pack: compies feeding at the relay.
    const actors = spawnActors(corridor)
    const r = stepAnimals(corridor, {
      tick: tickOf(0),
      player: { ...player, at: { x: box.x, z: box.z + 30 } },
      shotFrom: null,
      shotHit: null,
      flareThrown: null,
      noises: [horn],
      actors,
      attention: actors.map(() => IGNORING),
      headline: startHeadline(corridor),
      activeFlares: [],
      walkedCells: 0,
      doorGrace: false,
      lit: false,
      companion: null,
    })
    const compies = r.actors.filter((a) => a.pack !== null)
    expect(compies.length).toBeGreaterThan(0)
    for (const a of compies) expect([a.mode, r.attention[a.id]?.state]).toEqual(['flee', 'ignoring'])
  })
})
