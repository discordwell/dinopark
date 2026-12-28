/** 493 (playtest far-10, 2026-12-27, 2640 and 2690 to 2696): at the shore of a road "an INVISIBLE WALL stops me, 'shoulder against a wall' and nothing there". It is the water that stops him: it deepens, slows him, holds him, and bears him back. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type PlayerState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import { movePlayer, stoppedShort } from '../breach/player.ts'
import { LAND } from '../data/land.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { feetOf, groundAt } from '../ground/world.ts'
import { wades } from '../ground/wade.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { roadNight } from './road.ts'

const nights = [3, 5, 8].map((seed): BreachAct => roadNight({ seed, zones: ZONES, from: 'landing', to: [AT.stables, AT.hatchery], late: 1, bad: [1, 1], hunters: ['velociraptor'], wild: 'stegosaurus', strays: [], crossed: true } satisfies RoadSpec, oneNight('compact')))
const shores = nights.flatMap(({ level, breach }) => level.land!.ways.filter((w) => w.deep !== undefined).map((w) => ({ level, breach, w })))

/** From the dry bank straight at the middle of the water, half way along it, for so many seconds; what is heard, and where he ends. */
function goes({ level, breach, w }: (typeof shores)[number], seconds: number, then = 0): { readonly player: PlayerState; readonly heard: readonly string[]; readonly was: PlayerState } {
  const k = Math.floor(w.at.length / 2), [a, b, q] = [w.at[k - 1]!, w.at[k + 1]!, w.at[k]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = { x: -(b[1] - a[1]) / l, z: (b[0] - a[0]) / l }
  // The bank on the side of the road: where the ground is near its own level.
  const from = [1, -1].map((s): Vec2 => ({ x: q[0] + n.x * s * (w.half + 3), z: q[1] + n.z * s * (w.half + 3) })).sort((x, y) => Math.abs(groundAt(level, x)) - Math.abs(groundAt(level, y)))
  const at = from.find((p) => level.land!.runs.filter((r) => r.kind === 'deep').some((r) => distance(r.a, p) < 16)) ?? from[0]!
  let player: PlayerState = { ...breach.player, at, feet: groundAt(level, at), yaw: Math.atan2(-(q[0] - at.x), -(q[1] - at.z)), pitch: 0, stance: 'walk', underground: null, inside: null }
  const was = player, heard: string[] = []
  for (let i = 0; i < (seconds + then) * TICK_HZ; i++) {
    const input = i < seconds * TICK_HZ ? { ...IDLE_INPUT, moveZ: 1, crouch: i > (seconds - 1) * TICK_HZ } : IDLE_INPUT, next = movePlayer(level, player, input, TICK_SECONDS).player, stop = stoppedShort(level, player, next, input, TICK_SECONDS)
    if (stop.bump !== null) heard.push(stop.bump)
    const { stoppedMetres: _s, ...rest } = next
    player = { ...rest, ...(stop.stoppedMetres === undefined ? {} : { stoppedMetres: stop.stoppedMetres }) }
  }
  return { player, heard, was }
}

describe('493: where the open land ends at water', () => {
  it('there are such shores', () => expect(shores.length).toBeGreaterThan(0))
  it('he wades in to his chest and no farther, hears water and no wall, and does not duck in it', () => {
    for (const s of shores) {
      const { player, heard, was } = goes(s, 14), wet = wades(s.level, player.at, feetOf(s.level, player))
      expect(distance(player.at, was.at), 'he came some way').toBeGreaterThan(2)
      expect(wet?.deep ?? 0).toBeGreaterThan(LAND.wade.lifts)
      expect(wet!.deep).toBeLessThan(LAND.wade.holds + 0.1)
      expect(player.stance).toBe('walk')
      expect(heard.length).toBeGreaterThan(0)
      expect(new Set(heard)).toEqual(new Set(['water']))
    }
  }, 60_000)
  it('standing in it he is borne back to where it is no deeper than his waist, and can walk out', () => {
    for (const s of shores) {
      const { player } = goes(s, 14, 6), wet = wades(s.level, player.at, feetOf(s.level, player))
      expect(wet?.deep ?? 0).toBeLessThan(LAND.wade.lifts + 0.05)
      let out = { ...player, yaw: player.yaw + Math.PI }
      for (let i = 0; i < 8 * TICK_HZ; i++) out = movePlayer(s.level, out, { ...IDLE_INPUT, moveZ: 1 }, TICK_SECONDS).player
      expect(wades(s.level, out.at, feetOf(s.level, out))).toBeNull()
    }
  }, 60_000)
})
