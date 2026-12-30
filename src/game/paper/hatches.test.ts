/**
 * Playtest far-5, 2026-12-24 (1650 to 1770): the stables' map had a keepers' hatch at the south-east corner of the second barn, and he looked for it there for two minutes
 * and twenty seconds. It lay in the barn's stall, twenty-six metres off. What the map draws is there and can be used, and what is there the map draws. (Till 2026-12-30 a hatch in every pen; now the round doors of his tunnels and one way down to the hall.)
 */
import { onFoot } from '../../core/breach/roomPlace.ts'
import { describe, expect, it } from 'vitest'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { playIsle } from '../../core/areas/play.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { usableOf } from '../../core/breach/usable.ts'
import { HEARTS } from '../../core/data/areas.ts'
import { distance } from '../../core/geom/vec2.ts'
import { yawOf } from '../../core/breach/animals/prowlRounds.ts'
import { isReached, openNear, PERSON, reached } from '../../core/ground/ways.ts'
import { groundAt } from '../../core/ground/world.ts'
import { hallMarks } from '../../core/paper/hallMarks.ts'
import { WAY_OF } from '../../core/data/waysIn.ts'
import { legInto } from '../../core/testing/isleWith.ts'

const SEED = 7
const owned = playIsle(SEED, landingZoo(SEED), 'sensible', 22, { breeds: 'none' }).isle

describe.each(HEARTS)('%s: the ways down on its map', (area) => {
  const { act } = legInto(owned, area), { level, breach } = act
  const pens = level.rooms!.flatMap((r) => r.pens), onGround = (p: Vec2) => ({ ...p, y: groundAt(level, p) })

  it('are the round doors there are, each once, and the way down to the hall is one he can use', () => {
    const order = (ps: readonly Vec2[]) => ps.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`).sort(), marks = level.rooms!.map((r) => hallMarks(level, r)), way = WAY_OF[area]
    expect(order(marks.flatMap((m) => m.hatches))).toEqual(order(pens.filter((h) => h.comesUp === true).map((h) => h.gate.at)))
    expect(marks.map((m) => m.way)).toEqual(marks.map(() => way))
    for (const [z, m] of marks.entries()) {
      if (m.way === 'cable') expect(level.own!.lines!.some((l) => l.stations.some((s) => distance(s.at, m.stair) < 0.01))).toBe(true)
      else expect(level.rooms![z]!.ways.some((w) => distance(w.door.at, m.stair) < 0.01)).toBe(true)
    }
  })

  it('can each be walked up to and opened, and so can the gate of every pen', () => {
    const at = (p: Vec2, to: Vec2) => usableOf(level, { ...breach, opening: null, player: { ...breach.player, at: p, feet: groundAt(level, p), underground: null, inside: null, yaw: yawOf(p, to) } } as never)
    const shut = pens.filter((h) => h.fence === 'whole' && h.hold !== 'out')
    for (const h of shut) expect(at(onFoot(h).outside, onFoot(h).at)?.kind, `the gate of ${h.pen}`).toBe('gate')
    const start = [level.way!.town.at, level.way!.airfield.at].map((p) => openNear(level, 'person', onGround(p), 4)).find((p) => p !== null)!
    const seen = reached(level, PERSON, start, shut.map((h) => [onGround(onFoot(h).outside), onGround(onFoot(h).inside)] as const))
    for (const h of shut) expect(isReached(level, seen, onGround(onFoot(h).outside), 0.8), `before the gate of ${h.pen}`).toBe(true)
    // A hall's door in one of his tunnels is come to from below (breach/downAndOut.test.ts).
    if (level.land?.below === undefined) for (const w of level.rooms!.flatMap((r) => r.ways)) expect(isReached(level, seen, onGround(w.door.before), 0.8) && at(w.door.before, w.door.at)?.kind === 'way', `the door ${w.id} at ${w.door.at.x},${w.door.at.z}`).toBe(true)
  })
}, 60_000)
