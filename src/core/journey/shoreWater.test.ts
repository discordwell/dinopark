/** 493 (playtest far-10, 2026-12-27, 2640 and 2690 to 2696): at the shore of a road "an INVISIBLE WALL stops me, 'shoulder against a wall' and nothing there". It is the water that stops him: it deepens, slows him, and turns him back (breach/turnedBack.ts). */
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
function goes({ level, breach, w }: (typeof shores)[number], seconds: number): { readonly player: PlayerState; readonly heard: readonly string[]; readonly path: readonly PlayerState[] } {
  const k = Math.floor(w.at.length / 2), [a, b, q] = [w.at[k - 1]!, w.at[k + 1]!, w.at[k]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = { x: -(b[1] - a[1]) / l, z: (b[0] - a[0]) / l }
  // The bank on the side of the road: where the ground is near its own level.
  const from = [1, -1].map((s): Vec2 => ({ x: q[0] + n.x * s * (w.half + 3), z: q[1] + n.z * s * (w.half + 3) })).sort((x, y) => Math.abs(groundAt(level, x)) - Math.abs(groundAt(level, y)))
  const at = from.find((p) => level.land!.runs.filter((r) => r.kind === 'deep').some((r) => distance(r.a, p) < 16)) ?? from[0]!
  let player: PlayerState = { ...breach.player, at, feet: groundAt(level, at), yaw: Math.atan2(-(q[0] - at.x), -(q[1] - at.z)), pitch: 0, stance: 'walk', underground: null, inside: null }
  const heard: string[] = [], path: PlayerState[] = []
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const input = { ...IDLE_INPUT, moveZ: 1, crouch: i > (seconds - 1) * TICK_HZ }, next = movePlayer(level, player, input, TICK_SECONDS).player, stop = next.turnedBack !== undefined ? { bump: null, stoppedMetres: undefined } : stoppedShort(level, player, next, input, TICK_SECONDS)
    if (stop.bump !== null) heard.push(stop.bump)
    const { stoppedMetres: _s, ...rest } = next
    player = { ...rest, ...(stop.stoppedMetres === undefined ? {} : { stoppedMetres: stop.stoppedMetres }) }
    path.push(player)
  }
  return { player, heard, path }
}

describe('493: where the open land ends at water', () => {
  it('there are such shores', () => expect(shores.length).toBeGreaterThan(0))
  // 2027-01-01 (the night played by hand, C 938, D 1249: five metres along an unseen wall, 32 splashes, a name shining over it: "I was not sure it could be crossed; I waded it").
  it('over his waist the ground goes from under him, and in two seconds he has come round to the bank by himself: no wall is heard, nor one splash after another', () => {
    for (const s of shores) {
      const { path, heard } = goes(s, 14), from = path.findIndex((p) => p.turnedBack !== undefined), to = path.findIndex((p, i) => i > from && p.turnedBack === undefined)
      expect(from, 'the water has him').toBeGreaterThan(0)
      expect((to - from) / TICK_HZ).toBeLessThanOrEqual(2.05)
      const wet = wades(s.level, path[from]!.at, feetOf(s.level, path[from]!))!, back = path[to]!, looks = { x: -Math.sin(back.yaw), z: -Math.cos(back.yaw) }
      expect(wet.deep, 'not before it is over his waist').toBeGreaterThan(LAND.wade.lifts)
      expect(looks.x * wet.out.x + looks.z * wet.out.z, 'his face is to the bank').toBeLessThan(-0.3)
      expect(wades(s.level, back.at, feetOf(s.level, back))?.deep ?? 0).toBeLessThan(LAND.wade.lifts)
      expect(path.every((p) => p.stance === 'walk' || wades(s.level, p.at, feetOf(s.level, p)) === null), 'he does not duck in it').toBe(true)
      expect(heard.filter((h) => h === 'solid')).toEqual([])
      expect(heard.length).toBeLessThan(3)
    }
  }, 60_000)
  it('the key held on, he walks out of it', () => {
    for (const s of shores) { const { player } = goes(s, 14); expect(wades(s.level, player.at, feetOf(s.level, player))).toBeNull() }
  }, 60_000)
})
