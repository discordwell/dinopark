/**
 * R371, 144: as the wires come out, the round door he came by is bolted for the night, and he leaves by another or by an arch. Done wrong it is a dead end: from every hall, by whatever door of a pen he came, there is a
 * way out that no bolt holds. (Till 2026-12-30 it was the hall's own door that was bolted.)
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { add, scale } from '../geom/vec2.ts'
import { tunnelMetres } from '../ground/tunnelNet.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { beforeDoor, sillOf } from './roomPlace.ts'
import { usableOf } from './usable.ts'

const zones = [5, 6].flatMap((seed) => {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', 14, { keepers: 'tunnel' }).isle, j = startJourney(isle)
  return j.areas.map((area, n): BreachAct => layLeg(isle, { ...j, seen: j.areas.slice(0, n + 1), done: j.areas.slice(0, n), leg: { kind: 'area', area } })).filter((a) => a.level.land?.below !== undefined && a.level.rooms !== undefined)
})

describe('the round door he came by, once the wires are out', () => {
  it('is no dead end: every door of the hall leads to an arch, whose bars he can wind up', () => {
    let asked = 0
    expect(zones.length).toBeGreaterThan(6)
    for (const { level } of zones) for (const w of level.rooms![0]!.ways) {
      // One in a yard's own house lies over the ground.
      if (w.own !== undefined || (beforeDoor(level, w) ?? 0) > -1) continue
      asked++
      expect(Math.min(...level.land!.below!.mouths.map((m) => tunnelMetres(level, w.door.before, add(m.at, scale(m.out, -1))))), `the hall's door ${w.id}`).toBeLessThan(2000)
    }
    expect(asked).toBeGreaterThan(6)
  })

  it('holds him from either side, and no other does, nor the small door in that pen\'s big gate', () => {
    let asked = 0
    for (const { level, breach } of zones) {
      const room = level.rooms![0]!, doors = room.pens.flatMap((h, n) => (h.comesUp === true && h.hold !== 'out' ? [{ h, n }] : []))
      for (const { h, n } of doors.slice(0, 3)) for (const shut of [n, undefined]) {
        const at = (p: { readonly x: number; readonly z: number }, to: { readonly x: number; readonly z: number }, feet: number) => usableOf(level, { ...breach, rooms: { ...breach.rooms!, zones: breach.rooms!.zones.map((z, i) => (i === 0 && shut !== undefined ? { ...z, shut } : z)) }, player: { ...breach.player, at: p, feet, yaw: Math.atan2(-(to.x - p.x), -(to.z - p.z)), pitch: 0, underground: null, inside: null } })?.kind
        asked++
        for (const p of [h.gate.inside, h.gate.outside]) expect(at(p, h.gate.at, sillOf(level, h)), `pen ${h.pen}, the bolt ${shut === undefined ? 'back' : 'home'}`).toBe(shut === undefined ? 'gate' : 'locked')
        if (h.front !== undefined) expect(at(h.front.outside, h.front.at, 0)).toBe('gate')
      }
    }
    expect(asked).toBeGreaterThan(20)
  })
})
