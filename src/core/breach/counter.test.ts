/**
 * The coordinating session's ruling R217 (2026-12-21): a security station's counter stops a walk. A cold check of the map's
 * night walked square at the counter of every station on the three test parks, on both nights, and through it and its
 * window into the hut (R212 had left the station's front open). What a player meets now: walking at the counter stops at
 * its ledge; the door beside it still lets you in; the station still mends you and its rack is still in reach from the
 * front, and the walking grid still finds a way to every station.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { NIGHT_BODIES } from '../data/level.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { hutFootprints, levelNav } from '../../level/geometry.ts'
import { cutOff, regionAt } from './bodies.ts'
import { withWay } from './mapNight.ts'
import { insideOf } from './player.ts'
import { rackInReach, refugeDark } from './power.ts'
import { costFrom, fieldTo, nextPoint } from './way.ts'

function night(name: (typeof REFERENCE_PARK_NAMES)[number], way: boolean): BreachAct {
  const found = referencePark(name)
  const today = atTheDoor(nightOf(found.park, found.seed as Seed).act)
  const act = way ? withWay(today, 'map') : today
  // Nothing hunts and the opening is over: the station's body, not the animals'.
  return { ...act, breach: { ...act.breach, opening: null, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
}

/** Stand at `from` facing -Z (a station's front faces +Z) and walk on for `seconds`: where you end. */
function walkIn(act: BreachAct, from: Vec2, seconds: number): Vec2 {
  let s: BreachAct = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: from, yaw: 0, pitch: 0, inside: null, underground: null } } }
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const next = advanceBreach(s, { ...IDLE_INPUT, moveZ: 1 })
    if (!next.ok || next.state.act !== 'breach') break
    s = next.state
  }
  return s.breach.player.at
}

const [, , , ledge] = NIGHT_BODIES.counter ?? [0, 0, 0, 0]

describe.each(REFERENCE_PARK_NAMES.flatMap((name) => [[name, false], [name, true]] as const))('R217 on %s (the map\'s night: %s): a station\'s counter', (name, way) => {
  const act = night(name, way)
  const stations = act.level.stations.filter((s) => s.cell !== act.level.strongpoint)

  it('stops a walk square at it, along its whole length', () => {
    const through = stations.flatMap((s) => {
      const c = cellCentreWorld(s.cell, act.level.cellWorldMetres)
      return [0, 0.85, 2.3].flatMap((x) => {
        const end = walkIn(act, { x: c.x + x, z: c.z + 6 }, 4)
        return end.z - c.z < ledge ? [`station ${s.cell} at ${x}: ${(end.z - c.z).toFixed(2)} m from its middle`] : []
      })
    })
    expect(through).toEqual([])
  })

  it('leaves its door open: walking in at the door reaches the hut', () => {
    const shut = stations.flatMap((s) => {
      const c = cellCentreWorld(s.cell, act.level.cellWorldMetres)
      const end = walkIn(act, { x: c.x - 1.92, z: c.z + 6 }, 5)
      return end.z - c.z > 0.5 ? [`station ${s.cell}: stopped ${(end.z - c.z).toFixed(2)} m from its middle`] : []
    })
    expect(shut).toEqual([])
  })

  // Found by the scripted first-timer on sprawling (seed 3, the map's night): walking at the counter it slid along it into
  // the door, and inside the hut, solid to the walking grid, it found no way out and stood 43 minutes at its back wall.
  it("lets a walker of the walking grid out of the hut by its door, on its way to the night's door", () => {
    const huts = hutFootprints(act.level)
    const goal = cellCentreWorld(act.level.door, act.level.cellWorldMetres)
    const field = fieldTo(act.level, goal, 1)
    const kept = stations.flatMap((s) => {
      const c = cellCentreWorld(s.cell, act.level.cellWorldMetres)
      let b: BreachAct = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: { x: c.x - 2.3, z: c.z - 1.4 }, yaw: 0, pitch: 0, inside: null, underground: null } } }
      for (let i = 0; i < 12 * TICK_HZ; i++) {
        const p = b.breach.player.at
        const aim = nextPoint(b.level, field, p, goal)
        const next = advanceBreach({ ...b, breach: { ...b.breach, player: { ...b.breach.player, yaw: Math.atan2(-(aim.x - p.x), -(aim.z - p.z)) } } }, { ...IDLE_INPUT, moveZ: 1 })
        if (!next.ok || next.state.act !== 'breach') break
        b = next.state
      }
      const p = b.breach.player.at
      return huts.some((h) => p.x >= h.min.x && p.x <= h.max.x && p.z >= h.min.z && p.z <= h.max.z) ? [`station ${s.cell}`] : []
    })
    expect(kept).toEqual([])
  })

  // Found by the scripted first-timer on compact (seed 5): the way on from a station's middle read as no way at all, so no
  // rack was ever "on the way" and it walked past the first one (9.3 minutes became 20.3).
  it('has a way on from its middle, as a stop on the way', () => {
    const field = fieldTo(act.level, cellCentreWorld(act.level.door, act.level.cellWorldMetres), 1)
    expect(stations.filter((s) => !Number.isFinite(costFrom(act.level, field, cellCentreWorld(s.cell, act.level.cellWorldMetres)))).map((s) => s.cell)).toEqual([])
  })

  it('mends and hands out its rounds from in front of it, and the walking grid joins it to the door', () => {
    const nav = levelNav(act.level)
    const front = stations.flatMap((s) => {
      const c = cellCentreWorld(s.cell, act.level.cellWorldMetres)
      const at = { x: c.x + 0.85, z: c.z + ledge + 0.5 }
      const player = { ...act.breach.player, at, inside: insideOf(act.level, at), underground: null }
      const here = insideOf(act.level, at) === s.cell && (refugeDark(act.level, act.breach.relaysOn, s.cell) || rackInReach(act.level, { ...act.breach, player }) === s.cell)
      return here && regionAt(nav, c) >= 0 ? [] : [`station ${s.cell}`]
    })
    expect(front).toEqual([])
    expect(cutOff(act.level).filter(([what]) => what.startsWith('station') || what.startsWith('rack'))).toEqual([])
  })
})
