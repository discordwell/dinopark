/**
 * Playtest far-5, 2026-12-24 (1650 to 1770): the stables' map had a keepers' hatch at the south-east corner of the second barn, and he looked for it there for two minutes
 * and twenty seconds. It lay in the barn's stall, twenty-six metres off. What the map draws is there and can be used, and what is there the map draws.
 */
import { describe, expect, it } from 'vitest'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { playIsle } from '../../core/areas/play.ts'
import { newArea } from '../../core/areas/site.ts'
import { areaOf } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { usableOf } from '../../core/breach/usable.ts'
import { HEARTS } from '../../core/data/areas.ts'
import { ROOM } from '../../core/data/room.ts'
import { add, distance, forward, scale } from '../../core/geom/vec2.ts'
import { yawOf } from '../../core/breach/animals/prowlRounds.ts'
import { isReached, openNear, PERSON, reached } from '../../core/ground/ways.ts'
import { groundAt } from '../../core/ground/world.ts'
import { hallMarks } from '../../core/paper/hallMarks.ts'
import { WAY_OF } from '../../core/data/waysIn.ts'
import { startJourney } from '../../core/journey/areas.ts'
import { layLeg } from '../../core/journey/legs.ts'

const SEED = 7
const owned = playIsle(SEED, landingZoo(SEED), 'sensible', 22, { breeds: 'none' }).isle

describe.each(HEARTS)('%s: the hatches on its map', (area) => {
  const isle = areaOf(owned, area) === undefined ? { ...owned, areas: [...owned.areas, newArea(SEED, area, 0)] } : owned
  const j = startJourney(isle), first = j.areas[0]!
  const act = layLeg(isle, area === first ? j : { ...j, areas: [first, area], seen: [first, area], done: [first], leg: { kind: 'area', area } }), { level, breach } = act
  const hatches = level.rooms!.flatMap((r) => r.hatches), onGround = (p: Vec2) => ({ ...p, y: groundAt(level, p) })

  it('are the hatches there are, each once, and the way down to the hall is one he can use', () => {
    const order = (ps: readonly Vec2[]) => ps.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`).sort(), marks = level.rooms!.map((r) => hallMarks(level, r)), way = WAY_OF[area]
    const lift = marks.filter((m) => m.way === 'cable')
    expect(order(marks.flatMap((m) => [...m.hatches, ...(m.way === 'cable' ? [] : [m.stair])]))).toEqual(order(hatches.map((h) => h.at)))
    expect(marks.map((m) => m.way)).toEqual(marks.map(() => way))
    for (const m of lift) expect(level.own!.lines!.some((l) => l.stations.some((s) => distance(s.at, m.stair) < 0.01))).toBe(true)
  })

  it('can each be walked up to, its gate opened and its wheel turned', () => {
    const at = (p: Vec2, to: Vec2) => usableOf(level, { ...breach, opening: null, player: { ...breach.player, at: p, feet: groundAt(level, p), underground: null, inside: null, yaw: yawOf(p, to) } } as never)
    const shut = hatches.filter((h) => h.fence === 'whole' && h.hold !== 'out')
    for (const h of shut) expect(at(h.gate.outside, h.gate.at)?.kind, `the gate of ${h.pen}`).toBe('gate')
    const start = [level.way!.town.at, level.way!.airfield.at].map((p) => openNear(level, 'person', onGround(p), 4)).find((p) => p !== null)!
    const seen = reached(level, PERSON, start, shut.map((h) => [onGround(h.gate.outside), onGround(h.gate.inside)] as const))
    for (const h of hatches) {
      const stands = [0, 0.5, -0.5, 1, -1].map((turn) => add(h.at, scale(forward(h.facing + turn), ROOM.wheelStandMetres)))
      expect(stands.some((p) => isReached(level, seen, onGround(p), 0.8) && at(p, h.at)?.kind === 'wheel'), `the lid of ${h.pen} at ${h.at.x},${h.at.z}`).toBe(true)
    }
  })
}, 60_000)
