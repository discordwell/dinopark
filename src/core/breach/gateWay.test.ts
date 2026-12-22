/**
 * The coordinating session's ruling R214 (2026-12-21; night-step-42 stood 4.1 minutes at the open town's gate taking it
 * for shut, its way out "half hidden by the red FEED platform and a barrier"): nothing the night lays stands in the town
 * gate's way and a viewing platform in it is not built under the map's night (the open gate's lamps:
 * src/assets/looks/brochure/gateOpen.test.ts). R213: walked into before it opens, it is heard locked.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { MAP_LIE, WAY_BODIES } from '../data/mapNight.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_HZ } from '../data/scale.ts'
import { referenceWayPark } from '../testing/wayParks.ts'
import { breachScenery } from '../view/firstPersonView.ts'
import { soundsFor } from '../view/sounds.ts'
import { inTheGatesWay, reachesTheGatesWay } from './gateWay.ts'

const PARKS = ['compact', 'sprawling', 'exposed'] as const

/** The act with the player against the middle of the town gate's leaves, walking into them. */
function againstTheGate(act: BreachAct): BreachAct {
  const g = act.level.way!.town.gate
  const off = WAY_BODIES.gate[0]!.thickness / 2 + PLAYER.radius + 0.05
  const at = { x: g.at.x - Math.sin(g.yaw) * off, z: g.at.z - Math.cos(g.yaw) * off }
  return { ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, at, yaw: g.yaw + Math.PI, inside: null, underground: null } } }
}

function walkInto(act: BreachAct, seconds: number): GameEvent[] {
  let s: BreachAct = act
  const events: GameEvent[] = []
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const next = advanceBreach(s, { ...IDLE_INPUT, moveZ: 1 })
    if (!next.ok || next.state.act !== 'breach') break
    events.push(...next.events)
    s = next.state
  }
  return events
}

describe("the town gate's way (R214)", () => {
  it.each(PARKS)('on %s nothing the night lays, and no viewing platform, stands in it', (park) => {
    const { act } = referenceWayPark(park)
    const way = act.level.way!
    expect(act.level.geometry.colliders.filter((c) => /^(view|signBoard:view):/.test(c.id) && reachesTheGatesWay(way, c)).map((c) => c.id)).toEqual([])
    const scenery = breachScenery(act.level, act.park)
    const laid = [...scenery.entities, ...(scenery.life?.laid ?? [])].filter((e) => !e.asset.startsWith('ground.') && !e.asset.startsWith('fence.') && !e.key.startsWith('tree:') && !e.key.startsWith('pen:') && !e.key.startsWith('station:'))
    expect(laid.filter((e) => inTheGatesWay(way, e.at)).map((e) => `${e.key} ${e.asset}`)).toEqual([])
    // The guest rail by the walk (fence.light) is laid for the look too.
    expect(scenery.entities.filter((e) => e.asset === 'fence.light' && e.key.startsWith('rail:') && inTheGatesWay(way, e.at)).map((e) => e.key)).toEqual([])
  }, 120_000)
})

describe('the open town gate walked through (R214)', () => {
  // The leaves' body stays when they open and are no longer drawn: within a metre of a pier a player pressed against
  // nothing they could see. Every straight walk into the gap, from its one pier to the other, is out.
  it.each(PARKS)('on %s, anywhere across its gap ends the night', (park) => {
    const { act } = referenceWayPark(park)
    const g = act.level.way!.town.gate
    const opened: BreachAct = { ...act, breach: { ...act.breach, opening: null, mapNight: { ...act.breach.mapNight!, gateOpens: (act.breach.tick - (MAP_LIE.gateOpenSeconds + 1) * TICK_HZ) as Tick } } }
    for (const across of [-4.85, -4.3, 0, 4.3, 4.85]) {
      const at = { x: g.at.x + Math.cos(g.yaw) * across - Math.sin(g.yaw) * 5, z: g.at.z - Math.sin(g.yaw) * across - Math.cos(g.yaw) * 5 }
      let s: BreachAct = { ...opened, breach: { ...opened.breach, player: { ...opened.breach.player, at, yaw: g.yaw + Math.PI, inside: null, underground: null } } }
      let out = false
      for (let i = 0; i < 3 * TICK_HZ && !out; i++) {
        const next = advanceBreach(s, { ...IDLE_INPUT, moveZ: 1 })
        if (!next.ok) throw new Error('the walk was refused')
        // R222: out, the night closes by itself (gateLeave.test.ts).
        out = next.state.act !== 'breach' || next.state.breach.leaving !== undefined
        if (next.state.act === 'breach') s = next.state
      }
      expect(out, `${across} m off the middle`).toBe(true)
    }
  }, 120_000)
})

// R213 as amended (2026-12-22; the cold check of candidate 84): a moat pen's concrete wall was heard as "a wire fence shaking".
describe("a pen's fence walked into (R213)", () => {
  it('is heard as the wall it is where the pen has a moat, and as wire where it has a fence', () => {
    const into = (park: 'compact' | 'sprawling', at: { x: number; z: number }, yaw: number) => {
      const { act } = referenceWayPark(park)
      const there: BreachAct = { ...act, breach: { ...act.breach, opening: null, player: { ...act.breach.player, at, yaw, inside: null, underground: null } } }
      return new Set(soundsFor(walkInto(there, 1).filter((e) => e.kind === 'blocked')).map((c) => c.sound))
    }
    expect(into('sprawling', { x: 361, z: 416.4 }, Math.PI / 2)).toEqual(new Set(['step.bump.wall']))
    expect(into('compact', { x: 190.5, z: 176.4 }, -Math.PI / 2)).toEqual(new Set(['step.bump.fence']))
  }, 120_000)
})

describe('the town gate walked into (R213)', () => {
  it.each(PARKS)('on %s, locked it is heard locked; open, it is not', (park) => {
    const { act } = referenceWayPark(park)
    const locked = walkInto(againstTheGate(act), 1).filter((e) => e.kind === 'blocked')
    expect(locked.length).toBeGreaterThan(0)
    expect(locked.every((e) => e.kind === 'blocked' && e.blocker === 'townGate' && e.locked === true)).toBe(true)
    const heard = soundsFor(locked)
    expect(new Set(heard.map((c) => c.sound))).toEqual(new Set(['step.bump.locked']))
    const night = act.breach.mapNight!
    const opened: BreachAct = { ...act, breach: { ...act.breach, mapNight: { ...night, gateOpens: (act.breach.tick - (MAP_LIE.gateOpenSeconds + 1) * TICK_HZ) as Tick } } }
    // Open, a pier's end walked into: a wall, not locked.
    const g = act.level.way!.town.gate
    const pier = { x: g.at.x + Math.cos(g.yaw) * 8.6 - Math.sin(g.yaw) * 3.2, z: g.at.z - Math.sin(g.yaw) * 8.6 - Math.cos(g.yaw) * 3.2 }
    const atPier: BreachAct = { ...opened, breach: { ...opened.breach, opening: null, player: { ...opened.breach.player, at: pier, yaw: g.yaw + Math.PI, inside: null, underground: null } } }
    const open = walkInto(atPier, 2).filter((e) => e.kind === 'blocked')
    expect(open.every((e) => e.kind === 'blocked' && e.locked !== true)).toBe(true)
  }, 120_000)
})
