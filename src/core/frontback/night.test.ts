import { describe, expect, it } from 'vitest'
import type { Seed } from '../../contract/ids.ts'
import { walkCheck } from '../park/facts.ts'
import { signedDistance } from '../geom/shapes.ts'
import { cellCentreWorld } from '../ids.ts'
import { nightOf, parkStateOf } from './night.ts'
import type { FbPark } from './park.ts'
import { playNight } from '../testing/night.ts'
import { parkAtRound, playGame } from './play.ts'
import { PLAYERS, type PlayerName } from './players.ts'

/** Each scripted player's park when Series B opens, and at the end. */
function parks(seed: number): { label: string; park: FbPark }[] {
  return PLAYERS.flatMap((player) => [
    { label: `${player} after Series A`, park: parkAtRound(seed, player, 2) },
    { label: `${player} at the end`, park: playGame(seed, player).park },
  ])
}

/** The night on a scripted player's park when Series B opens: the builder's cut. */
const cutAfterTwo = (player: PlayerName, seed: number) => {
  const cut = nightOf(parkAtRound(seed, player, 2), seed as Seed)
  if (cut.act.act !== 'breach') throw new Error('no breach')
  return cut.act
}

describe('the new park at night (the generator as it is today)', () => {
  it('writes a park as a walk the old rules accept, every seen pen a stop', () => {
    for (const { label, park } of parks(4)) {
      const state = parkStateOf(park)
      expect(walkCheck(state).ok, label).toBe(true)
      expect(state.stops.length, label).toBe(state.views.length)
    }
  })

  it('cuts to a night with relays to throw, after two rounds as after six', () => {
    for (const seed of [2, 7]) {
      for (const { label, park } of parks(seed)) {
        const cut = nightOf(park, seed as Seed)
        expect(cut.act.act, label).toBe('breach')
        // Found by converting: shared spots and lanes across the river once left a night with no relay.
        // Rule 141 (the band) decides how many of the park's stops hold a relay; a night always has the lead and an errand.
        expect(cut.act.level.relays.length, label).toBeGreaterThanOrEqual(Math.min(2, cut.act.park.views.length))
      }
    }
  })

  it('writes no way over water: a bridge is dry ground at night', () => {
    // Found by the builder's batch (optimiser and careful seed 2): 04 lets the path cross the river;
    // the night walled the water under it and the walker pressed into the wall for an hour.
    for (const seed of [2, 5]) {
      for (const { label, park } of parks(seed)) {
        const state = parkStateOf(park)
        expect(state.walk.filter((c) => state.terrain[c] === 'water'), label).toEqual([])
      }
    }
    expect(playNight(cutAfterTwo('optimiser', 2), 'skilled').ending).not.toBeNull()
  })

  it('stands a building the park lacks where its door opens onto the walk', () => {
    // Found by the builder's batch (optimiser seed 8): the strongpoint supplied between the visitor
    // center and the lab opened onto a pocket at the map's edge; the night had no relay and no end.
    const act = cutAfterTwo('optimiser', 8)
    expect(act.level.relays.some((r) => r.kind === 'lead')).toBe(true)
    expect(act.level.relays.some((r) => r.kind !== 'lead')).toBe(true)
    expect(playNight(act, 'skilled').ending).not.toBeNull()
  })

  it('leaves every step of the walk open to a walker: a viewing spot is a deck the walk passes through', () => {
    // Found by look's first minute on careful seed 1 (09:50Z): a platform's stairs stand across a walk
    // that runs along the pen's side, as 04's paths do, and the walker out of the door stopped at them.
    for (const { label, park } of parks(1)) {
      const walk = parkStateOf(park).walk
      const cut = nightOf(park, 1 as Seed)
      if (cut.act.act !== 'breach') throw new Error('no breach')
      const { geometry: g, cellWorldMetres: m } = cut.act.level
      const solid = g.colliders.filter((c) => c.blocksMove)
      const blocked: string[] = []
      for (let i = 0; i + 1 < walk.length; i++) {
        const a = cellCentreWorld(walk[i]!, m), b = cellCentreWorld(walk[i + 1]!, m)
        for (let t = 0; t <= 1; t += 0.05) {
          const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
          const hit = solid.find((c) => signedDistance(c.shape, p).distance < g.agentRadius)
          if (hit) { blocked.push(`${walk[i]}->${walk[i + 1]} ${hit.id}`); break }
        }
      }
      expect(blocked, label).toEqual([])
    }
  })
})
