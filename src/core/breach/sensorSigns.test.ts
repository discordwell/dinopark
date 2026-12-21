/**
 * The coordinating session's rulings I and J (2026-12-21, R202, R203). Three step-mode players (night-step-31 to -33) set
 * out for "the sensors" at the lockdown and could not say what one looks like; they stood 13.5 to 77 m from a job's box
 * inside its ring as the paper drew it (about 50 m) and saw nothing. What a player meets now: "Sensor" printed by each
 * ring the lockdown draws; at each, a board on two posts behind the box, its letters lit from that moment, read from every
 * side; every ring 30 m to each side on the ground, centred on its sign; a raise by a lit sensor sign settles the circle.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { BEARINGS, PLACE_SIGNS } from '../data/mapNight.ts'
import { LEVEL_WORLD } from '../data/level.ts'
import { PLAYER } from '../data/breach.ts'
import { nightOf } from '../frontback/night.ts'
import { add, distance, forward, scale } from '../geom/vec2.ts'
import { signedDistance } from '../geom/shapes.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { ringsNotRead } from '../testing/wayRings.ts'
import { breachView } from '../view/firstPersonView.ts'
import { withWay } from './mapNight.ts'
import { doorRelaysOf, relayInReach } from './power.ts'
import { signFaceYaws } from './ringSight.ts'

function armed(name: (typeof REFERENCE_PARK_NAMES)[number]): BreachAct {
  const found = referencePark(name)
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  while (act.breach.opening !== null) {
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
}

/** The night with the lockdown told (its moment a tick ago) and the sensors' rings drawn, as stepLie draws them. */
function lockedDown(act: BreachAct): BreachAct {
  const night = act.breach.mapNight!
  const jobs = doorRelaysOf(act.level).map((job) => ({ kind: 'job' as const, cell: act.level.relays.find((r) => r.id === job)!.cell, job, crossed: false, since: act.breach.tick }))
  return { ...act, breach: { ...act.breach, mapNight: { ...night, lockdown: { tick: act.breach.tick, at: 'airfield' }, rings: [...night.rings, ...jobs] } } }
}

describe.each(REFERENCE_PARK_NAMES)('R202 (I) and R203 (J) on %s', (name) => {
  const start = armed(name)
  const way = start.level.way!
  const jobs = doorRelaysOf(start.level)
  const sensors = (way.signs ?? []).filter((s) => s.place === 'sensor')

  it('each sensor the gate waits for has its sign rising from the back of its box, its posts inside the case: nothing new stops a walk', () => {
    expect(sensors.map((s) => s.job)).toEqual(jobs)
    for (const s of sensors) {
      const relay = start.level.relays.find((r) => r.id === s.job)!
      // Inside the case's back face, on the box's middle line, its face to the box's front.
      expect(distance(s.at, relay.box)).toBeCloseTo(-LEVEL_WORLD.relayCase.minZ - PLACE_SIGNS.sensorInside, 6)
      const front = forward(s.yaw)
      expect((relay.box.x - s.at.x) * front.x + (relay.box.z - s.at.z) * front.z).toBeGreaterThan(0)
      // E still works its box from its front, and its posts stand in the level clear of the box.
      const before = add(relay.box, scale(front, LEVEL_WORLD.relayCase.maxZ + 1))
      expect(relayInReach(start.level, { relaysOn: start.breach.relaysOn, player: { ...start.breach.player, at: before } })?.id).toBe(s.job)
      const posts = start.level.geometry.colliders.filter((c) => c.id.startsWith(`way:sign:sensor:${s.job}:`))
      expect(posts.map((c) => c.blocksMove)).toEqual([true, true])
      for (const c of posts) expect(signedDistance(c.shape, relay.box).distance).toBeGreaterThan(PLAYER.radius)
    }
  })

  it('before the lockdown no sensor is named: the paper has no ring for it and its board stands dark', () => {
    const frame = breachView(start, [])
    expect(frame.hud.map!.way!.rings.map((r) => r.name)).toEqual([PLACE_SIGNS.names!.airfield, PLACE_SIGNS.names!.town])
    expect(frame.way!.signs.filter((s) => s.place === 'sensor').map((s) => s.lit)).toEqual(sensors.map(() => false))
    expect(frame.way!.signs.filter((s) => s.place !== 'sensor').every((s) => s.lit)).toBe(true)
  })

  it('from the lockdown each sensor\'s ring carries "Sensor", centred on its sign, and its board is lit, the same word', () => {
    const act = lockedDown(start)
    const frame = breachView(act, [])
    const m = act.level.cellWorldMetres
    const rings = frame.hud.map!.way!.rings.filter((r) => r.kind === 'job')
    expect(rings.map((r) => r.name)).toEqual(jobs.map(() => 'Sensor'))
    rings.forEach((r, i) => expect(distance({ x: r.x * m, z: r.y * m }, sensors[i]!.at)).toBeLessThan(1e-9))
    const signs = frame.way!.signs.filter((s) => s.place === 'sensor')
    expect(signs.map((s) => [s.name, s.lit, s.job])).toEqual(jobs.map((j) => ['Sensor', true, j]))
  })

  it('every ring the paper draws reaches PLACE_SIGNS.ringMetres on the ground, no wider than a sign is read from', () => {
    const frame = breachView(lockedDown(start), [])
    const m = start.level.cellWorldMetres
    const rings = frame.hud.map!.way!.rings
    expect(rings.length).toBe(2 + jobs.length)
    for (const r of rings) expect(r.radius! * m).toBe(PLACE_SIGNS.ringMetres)
    expect(PLACE_SIGNS.ringMetres).toBeLessThanOrEqual(PLACE_SIGNS.readMetres)
  })

  it('a board sign carries its words on four faces, a quarter turn apart, the town on four (R208), and each ring\'s sign is read from enough of its ring', () => {
    for (const s of sensors) expect(signFaceYaws(way, s).length).toBe(4)
    const view = breachView(start, []).way!.signs
    expect(view.map((s) => s.faces.length)).toEqual(view.map(() => 4))
    expect(ringsNotRead(start)).toEqual([])
  })

  it('a raise within BEARINGS.signMetres of a sensor\'s sign settles the circle once the lockdown has named it, not before', () => {
    // A sensor's sign with no other named thing by it (compact's first carries the airfield's box on its mast, which settles it before the lockdown).
    const s = sensors.find((x) => way.named.every((n) => n.kind === 'sensor' || distance(n.at, add(x.at, scale(forward(x.yaw), 2))) > BEARINGS.signMetres))!
    const near = add(s.at, scale(forward(s.yaw), 2))
    const loose = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at: near, inside: null, underground: null }, mapNight: { ...act.breach.mapNight!, bearings: { ...act.breach.mapNight!.bearings, circleMetres: BEARINGS.loosest.circleMetres } } } })
    const raised = (act: BreachAct): number => {
      const up = advanceBreach(loose(act), { ...IDLE_INPUT, map: true })
      if (!up.ok || up.state.act !== 'breach') throw new Error('left the breach')
      return up.state.breach.mapNight!.bearings.circleMetres
    }
    // Clear of every other named thing, so only the sensor's sign can settle it.
    expect(way.named.filter((n) => n.kind !== 'sensor' && distance(n.at, near) <= BEARINGS.signMetres)).toEqual([])
    expect(raised(start)).toBeGreaterThan(BEARINGS.tightestStanding.circleMetres)
    expect(raised(lockedDown(start))).toBe(BEARINGS.tightestStanding.circleMetres)
  })
})
