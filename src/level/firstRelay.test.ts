/**
 * R95(a) (2026-12-17): "The first relay is seen from where the map is picked up: within about 40 m of
 * the door, in the open on its own pad beside a walk, its red light in plain view, never under or among
 * another structure; its hold is short, about ten seconds." And every relay's box stands on such a pad
 * (look's asks of 18:20Z and 22:04Z: the careful park's first relay was 128 m off, the thrill park's
 * walled in by a platform and its stairs). Measured over the five test parks and economy's larger parks,
 * by distance and by a ray through the level's own collision.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT } from '../contract/breach.ts'
import type { BreachAct } from '../contract/game.ts'
import type { BreachLevel } from '../contract/level.ts'
import type { PublicPark, RiskRecord } from '../contract/park.ts'
import { advanceBreach } from '../core/acts/breach.ts'
import { openingPoint } from '../core/breach/opening.ts'
import { holdSecondsOf } from '../core/breach/power.ts'
import { insideOf } from '../core/breach/player.ts'
import { HOLDS } from '../core/data/breach.ts'
import { RELAY_PAD } from '../core/data/level.ts'
import { OPENING_PLAN } from '../core/data/opening.ts'
import { TICK_HZ } from '../core/data/scale.ts'
import { collidersIn } from '../core/geom/colliders.ts'
import { lineOfSight } from '../core/geom/ray.ts'
import { signedDistance } from '../core/geom/shapes.ts'
import { distance } from '../core/geom/vec2.ts'
import { cellCentreWorld, cellOfWorld, cellX, cellY, seedOf } from '../core/ids.ts'
import { runToBreach } from '../core/scripted/run.ts'
import type { Persona } from '../core/scripted/personas.ts'
import { corridorBreachState, corridorLevel } from '../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../testing/parks.ts'
import { generateBreachLevel } from './generate.ts'
import { levelColliders } from './geometry.ts'
import { relayCaseColliders } from './pads.ts'
import { neighbours } from '../core/park/footprint.ts'

interface Night {
  readonly name: string
  readonly park: PublicPark
  readonly risk: RiskRecord
  readonly level: BreachLevel
}

const testParks = (): Night[] =>
  Object.values(PLANS).flatMap((plan) =>
    [1, 941131843, 20261217].map((s) => {
      const park = buildPark(plan)
      const risk = riskOf(plan)
      return { name: `${plan.name} ${s}`, park, risk, level: generateBreachLevel(park, risk, seedOf(s)) }
    }),
  )

/** Economy's larger parks, as the scripted players build them: the strangers' two seed-2 parks and the two that once never ended. */
const ECONOMY: readonly (readonly [Persona, number])[] = [['careful', 2], ['thrillSeeker', 2], ['followerLinear', 7], ['twistAware', 2]]
const economyParks = (): Night[] =>
  ECONOMY.flatMap(([persona, seed]) => {
    const s = runToBreach({ seed: seedOf(seed), persona, maxInputs: 400_000 }).final
    return s.act === 'breach' ? [{ name: `${persona} ${seed}`, park: s.park, risk: s.risk, level: s.level }] : []
  })

function checkLead(n: Night): void {
  const { level } = n
  const lead = level.relays[0]
  expect(lead?.kind, n.name).toBe('lead')
  expect(level.relays.filter((r) => r.kind === 'lead'), n.name).toHaveLength(1)
  expect(level.tour.waypoints[0], n.name).toEqual({ relay: lead?.id })
  const map = openingPoint(level, OPENING_PLAN.map)
  const box = lead?.box ?? map
  expect(distance(map, box), n.name).toBeLessThanOrEqual(RELAY_PAD.leadReachMetres)
  expect(lineOfSight(levelColliders(level), map, box), `${n.name}: the map's spot sees the lead relay`).toBe(true)
  expect(cellOfWorld(box, level.cellWorldMetres), n.name).toBe(lead?.cell)
  // Found by proof's r1 (2026-12-18): a lead relay in a station's cell was held from inside that refuge,
  // unseen, and the walk away along the cell's edge went in and out of the station 69 times.
  for (const r of level.relays) expect(insideOf(level, r.box), `${n.name}: relay ${r.id} held from inside a refuge`).toBeNull()
  // R95(c): it wakes a station, the first rifle's, the tour's next stop.
  const woken = level.stations.find((s) => s.poweredBy === lead?.id)
  if (level.stations.some((s) => !s.dark)) expect(level.tour.waypoints[1], n.name).toEqual({ station: woken?.cell })
}

/** The lead relay's bearing from the map's spot, in degrees off the line from the door through it. */
function offTheLine(level: BreachLevel): number {
  const map = openingPoint(level, OPENING_PLAN.map)
  const box = level.relays.find((r) => r.kind === 'lead')?.box ?? map
  const way = Math.atan2(map.x - level.opening.door.x, map.z - level.opening.door.z)
  const to = Math.atan2(box.x - map.x, box.z - map.z)
  return Math.abs(((((to - way) * 180) / Math.PI + 540) % 360) - 180)
}

/** Every relay's box: in a corner of its own cell, with nothing that blocks within `RELAY_PAD.clearMetres`. */
function checkPads(n: Night): void {
  const { level } = n
  const set = levelColliders(level)
  const r = RELAY_PAD.clearMetres
  for (const relay of level.relays) {
    const where = `${n.name}: relay ${relay.id} (${cellX(relay.cell)}, ${cellY(relay.cell)})`
    const centre = cellCentreWorld(relay.cell, level.cellWorldMetres)
    expect([Math.abs(relay.box.x - centre.x), Math.abs(relay.box.z - centre.z)], where).toEqual([RELAY_PAD.cornerMetres, RELAY_PAD.cornerMetres])
    // Its own case stands there, solid (look's ask of 2026-12-18 01:06Z); nothing else within 2.5 m.
    const own = `relay:${relay.id}:case`
    expect(level.geometry.colliders.filter((c) => c.id.startsWith(`${own}:`)).map((c) => c.shape), where).toEqual(relayCaseColliders(relay).map((c) => c.shape))
    const near = collidersIn(set, { min: { x: relay.box.x - r, z: relay.box.z - r }, max: { x: relay.box.x + r, z: relay.box.z + r } }, (c) => c.blocksMove && !c.id.startsWith(`${own}:`))
    for (const c of near) expect(signedDistance(c.shape, relay.box).distance, `${where} against ${c.id}`).toBeGreaterThanOrEqual(r)
  }
}

/** R95(e): the strongpoint's door faces the walk the route arrives by. */
function checkStep(n: Night): void {
  const { level, park } = n
  const cells = level.tour.cells
  expect(cells[cells.length - 1], n.name).toBe(level.strongpoint)
  expect(cells[cells.length - 2], `${n.name}: the route arrives at the door`).toBe(level.strongpointStep)
  expect(neighbours(level.strongpoint), n.name).toContain(level.strongpointStep)
  if (neighbours(level.strongpoint).some((c) => park.walk.includes(c))) expect(park.walk, `${n.name}: on the public walk`).toContain(level.strongpointStep)
  // Its walls leave that side open.
  expect(level.geometry.colliders.map((c) => c.id), n.name).not.toContain(`strongpoint:wall:${level.strongpointStep}`)
}

describe('R95(a): the first relay is seen from where the map is picked up; R95(e): the strongpoint\'s door faces the walk the route arrives by', () => {
  test('in the five test parks: within 40 m of the map, seen from it, the tour\'s first stop, waking the next', () => {
    for (const n of testParks()) {
      checkLead(n)
      checkPads(n)
      checkStep(n)
    }
  })

  test('in economy\'s larger parks too', () => {
    const nights = economyParks()
    expect(nights).toHaveLength(ECONOMY.length)
    for (const n of nights) {
      checkLead(n)
      checkPads(n)
      checkStep(n)
    }
  }, 300_000)

  // The fifth stranger (2026-12-18): "In the thrill park the box was 90 degrees to the right of the
  // player's facing at the map and out of the first frame; 45 s were lost."
  test('in the strangers\' two parks the lead relay is ahead when the map comes down', () => {
    for (const n of economyParks().filter((x) => x.name === 'careful 2' || x.name === 'thrillSeeker 2')) {
      expect(offTheLine(n.level), n.name).toBeLessThanOrEqual(RELAY_PAD.leadFrontDegrees)
    }
  }, 300_000)

  test('its hold is short: ten seconds of use turn the lead relay on; a moment\'s relay keeps its 45', () => {
    const corridor = corridorLevel()
    const relay = corridor.relays[0]
    if (!relay) throw new Error('the corridor has a relay')
    for (const kind of ['lead', 'moment'] as const) {
      const level: BreachLevel = { ...corridor, relays: [{ ...relay, kind }] }
      const start = corridorBreachState(level)
      // Beside the box, facing it (yaw -pi/2 faces east).
      const b = { ...start, player: { ...start.player, at: { x: relay.box.x - 1.5, z: relay.box.z }, yaw: -Math.PI / 2 } }
      let act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: b }
      let onAt = -1
      for (let t = 0; t < 60 * TICK_HZ && onAt < 0; t++) {
        const next = advanceBreach(act, { ...IDLE_INPUT, use: true })
        if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
        if (next.events.some((e) => e.kind === 'relayOn')) onAt = (t + 1) / TICK_HZ
        act = next.state
      }
      expect(onAt, kind).toBeCloseTo(holdSecondsOf({ kind }), 1)
    }
    expect(holdSecondsOf({ kind: 'lead' })).toBe(HOLDS.leadSeconds)
    expect(HOLDS.leadSeconds).toBeLessThan(HOLDS.relaySeconds)
  })
})
