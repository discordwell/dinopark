/**
 * 597 (playtest far-11, 2026-12-27; one who mends lifts for a living): "The great GATE of The road stands free: I walked ROUND its post, 5 m, and was already on the outer side; then it rolled open for me and I walked
 * through it the wrong way, back IN. A gate four metres high with nothing beside it. That shook me more than any raptor. Trust down." Every gate of every leg: from ten metres inside to ten metres outside there is no way
 * on foot, by climbing or through a drain but by its opening (src/core/testing/roundGates.ts); and with that open there is one. tools/play/gates.ts asks the same of many islands.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Journey } from '../../contract/journey.ts'
import type { Tick } from '../../contract/ids.ts'
import { playIsle } from '../areas/play.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { encodeNight, openNight } from '../keep/nightKeep.ts'
import { add, distance, forward, scale, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { goesRound, roundPens } from '../testing/roundGates.ts'
import { LEG_GATE } from '../data/journey.ts'
import { startJourney } from './areas.ts'
import { layLeg, legAfter } from './legs.ts'

/** The wall of a gate ends within this. */
const WITHIN = 110

describe('a gate stands in something', () => {
  let isle: Isle, j: Journey, legs: readonly (readonly [string, BreachAct])[]
  beforeAll(() => {
    isle = playIsle(1, landingZoo(1), 'sensible', 8, { desk: 'good' }).isle
    j = startJourney(isle)
    legs = j.areas.flatMap((area, k) => {
      const on: Journey = { ...j, seen: j.areas.slice(0, k + 1), done: j.areas.slice(0, k), leg: { kind: 'area', area } }
      return [[area, layLeg(isle, on)], [`the road from ${area}`, layLeg(isle, legAfter(isle, { ...on, done: j.areas.slice(0, k + 1) }, 'road'))]] as const
    })
  }, 240_000)

  it('every great gate of every area and road: nobody gets round it, and one goes through it', () => {
    const gates = legs.flatMap(([name, { level }]) => (level.road?.ends.map((e) => ({ name: `${name}, to ${e.to ?? 'where he came from'}`, level, at: e.at, yaw: e.yaw })) ?? [{ name, level, ...level.way!.town.gate }]))
    expect(gates.length).toBeGreaterThan(8)
    for (const g of gates) {
      const r = goesRound(g.level, g, WITHIN)
      expect(r.round, `${g.name}: gone round, over its line ${r.over.map((o) => o.toFixed(1)).join(', ')} m aside of its middle`).toBe(false)
      expect(r.opens, `${g.name}: gone through`).toBe(true)
    }
  }, 400_000)

  it('and every keepers’ gate, and the pen’s own beside it: nobody gets out of a pen that stands whole but by them', () => {
    const pens = legs.flatMap(([name, { level }]) => (level.road === undefined ? roundPens(level).map((p) => ({ ...p, name: `${name}, pen ${p.pen}` })) : []))
    expect(pens.length).toBeGreaterThan(4)
    expect(pens.filter((p) => p.way !== null).map((p) => p.name)).toEqual([])
  }, 400_000)

  it('a night kept from before, left outside the gate without his having gone through it, opens before it on the inside', () => {
    for (const [name, laid] of legs) {
      const { level } = laid, gate = level.way!.town.gate
      if (level.road !== undefined) continue
      const left = (at: Vec2, through?: Journey['through']): BreachAct => ({ ...laid, ground: 'as it was', journey: { ...laid.journey!, ...(through === undefined ? {} : { through }) }, breach: { ...laid.breach, phase: 'crossing', opening: null, tick: 9000 as Tick, player: { ...laid.breach.player, at, feet: groundAt(level, at), underground: null, inside: null } } })
      const outside = add(gate.at, scale(forward(gate.yaw), -6)), inside = add(gate.at, scale(forward(gate.yaw), LEG_GATE.inMetres)), opened = (a: BreachAct): Vec2 => openNight(encodeNight(a, 0), { ...laid, journey: a.journey! })!.breach.player.at
      expect(distance(opened(left(outside)), inside), `${name}: stood outside`).toBeLessThan(2)
      expect(distance(opened(left(outside, { to: 'road', at: 8990 as Tick })), outside), `${name}: had gone out`).toBeLessThan(2)
      const before = add(gate.at, scale(forward(gate.yaw), 14))
      expect(distance(opened(left(before)), before), `${name}: stood before it`).toBeLessThan(2)
    }
  }, 240_000)
})
