/**
 * Look round twenty-nine, step 1 (R173, 08 section 2.1: "we do not want a guiding arrow. It should indicate that you
 * need to look at the map."): under the map's night none of today's way-finders is in the view's output: the arrow
 * (the lead, from MapView.leads), the mark over a job and the way-out light (jobLights), the corner sign (HudView.jobs),
 * the lit way and its fill posts (lamps with `way`, litAhead), the helicopter that stands or arrives and its board.
 * The same frames of today's night carry them, so the test is not empty.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed, Tick } from '../../contract/ids.ts'
import type { FirstPersonView } from '../../contract/view.ts'
import { advanceBreach } from '../../core/acts/breach.ts'
import { withWay } from '../../core/breach/mapNight.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { nextOpeningInput } from '../../core/scripted/breachBot.ts'
import { atTheDoor } from '../../core/testing/cut.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { BEACON_PLAIN, SHELTER_PLAIN } from '../../core/data/look.ts'
import { mapShelter } from '../../assets/looks/brochure/index.ts'
import { createLead } from '../scene/lead.ts'

/** The night at the door with the opening over, `way` chosen or not. */
function outOfTheTunnel(park: 'compact' | 'sprawling' | 'exposed', way: 'map' | undefined): BreachAct {
  const found = referencePark(park)
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), way)
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 3000) throw new Error('the opening did not end')
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return act
}

function step(act: BreachAct, input: FirstPersonInput): BreachAct {
  const next = advanceBreach(act, input)
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return next.state
}

/** The same act with every relay on: the door open, the way-out light lit, the helicopter on its pad (today's night). */
const allOn = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, relaysOn: act.level.relays.map(() => true) } })

/** Each of today's way-finders the frame carries, by name. */
function wayFinders(view: FirstPersonView): string[] {
  const found: string[] = []
  if (createLead(4)(view) !== null) found.push('arrow')
  if ((view.hud.map?.leads ?? []).length > 0) found.push('leads')
  if ((view.hud.map?.route ?? []).length > 0) found.push('route')
  if (view.hud.map?.markers.some((m) => m.kind === 'player')) found.push('you on the paper')
  if (view.hud.map?.shelter !== undefined) found.push('shelter sockets on the paper')
  if (view.hud.jobs !== undefined) found.push('corner sign')
  if (view.jobLights !== undefined) found.push(view.jobLights.some((j) => j.state === 'way') ? 'way-out light' : 'job marks')
  // Look round thirty, step 3 (r29's compact-wrecks-30, a cyan lightning ring on a post by the airfield): a job's beacon.
  // Look round thirty-one (R191 (1)/(3)): under the map's night each job keeps its beacon's mast and lamp, drawn plain
  // (BEACON_PLAIN: no lightning badge); only a badged beacon points the way.
  if (view.entities.some((e) => e.asset === 'marker.relay' && e.variant !== BEACON_PLAIN)) found.push('job beacons')
  if (view.litAhead !== undefined) found.push('lit ahead')
  if (view.lamps.some((l) => l.way === true)) found.push('lit way lamps')
  if (view.entities.some((e) => e.asset === 'vehicle.helicopter')) found.push('helicopter')
  if (view.boarding !== undefined) found.push('board')
  const door = view.entities.find((e) => e.asset === 'building.strongpoint')
  // Look round thirty, step 3: under the map's night the shelter is drawn plain (SHELTER_PLAIN: no sockets, no lit board).
  if (door !== undefined && (door.variant ?? 0) !== 0 && door.variant !== SHELTER_PLAIN) found.push('sockets on the shelter')
  return found
}

describe('the map night draws nothing that points the way', () => {
  for (const park of ['compact', 'sprawling', 'exposed'] as const) {
    it(`${park}: none of the arrow, the marks, the corner sign, the lit way or the helicopter, map down, up, or every relay on`, () => {
      const map = outOfTheTunnel(park, 'map')
      const up = step(step(map, { ...IDLE_INPUT, map: true }), { ...IDLE_INPUT, map: true })
      for (const act of [map, up, allOn(map), allOn(up)]) expect(wayFinders(breachView(act, []))).toEqual([])
      // The map night's own: its view is there.
      expect(breachView(map, []).way).toBeDefined()
      expect(breachView(up, []).hud.map?.way).toBeDefined()
      // Today's night, the same moments, carries them.
      const today = outOfTheTunnel(park, undefined)
      expect(wayFinders(breachView(today, []))).toEqual(expect.arrayContaining(['corner sign', 'job marks', 'job beacons', 'sockets on the shelter']))
      expect(wayFinders(breachView(allOn(today), []))).toEqual(expect.arrayContaining(['helicopter', 'way-out light']))
    })
  }
})

describe("the map night's shelter is the kit's plain shelter", () => {
  it('SHELTER_PLAIN is the variant the kit draws with no sockets and no lit board (mapShelter)', () => {
    expect(SHELTER_PLAIN).toBe(mapShelter)
  })
})

describe('the one prompt: the folded map', () => {
  it('shows while an objective is new and the map not raised since, and is gone the moment the map is raised', () => {
    const out = outOfTheTunnel('compact', 'map')
    const night = out.breach.mapNight!
    // The checkpoint's end (way's next step sets armedAt): the rings are new and the map has not been raised.
    const armed = { ...out, breach: { ...out.breach, mapNight: { ...night, armedAt: out.breach.tick, newAt: out.breach.tick, readAt: undefined } } }
    expect(breachView(armed, []).way?.prompt).toBe(true)
    const up = step(armed, { ...IDLE_INPUT, map: true })
    expect(breachView(up, []).way?.prompt).toBe(false)
    expect(breachView(step(up, IDLE_INPUT), []).way?.prompt).toBe(false)
  })
})

describe('with the map up the gun is lowered', () => {
  it('and no sight stands over the paper', () => {
    const map = outOfTheTunnel('compact', 'map')
    const armed = { ...map, breach: { ...map.breach, armed: true } }
    expect(breachView(armed, []).hud.crosshair).toBe(true)
    const up = step(step(armed, { ...IDLE_INPUT, map: true }), { ...IDLE_INPUT, map: true })
    expect(breachView(up, []).hud.crosshair).toBe(false)
  })
})

describe("the map night's own places stand where the level puts them", () => {
  for (const park of ['compact', 'sprawling', 'exposed'] as const) {
    it(`${park}: the booth, both wrecks and the town's gate, shut until it opens; none on today's night`, () => {
      const map = outOfTheTunnel(park, 'map')
      const view = breachView(map, [])
      const way = view.way!
      const at = (asset: string) => view.entities.filter((e) => e.asset === asset).map((e) => [e.at.x, e.at.z, e.variant ?? 0])
      expect(at('station.checkpoint')).toEqual([[way.checkpoint.at.x, way.checkpoint.at.z, 0]])
      expect(at('vehicle.helicopter-wreck')).toEqual(way.wrecks.map((w, i) => [w.at.x, w.at.z, i]))
      expect(way.wrecks).toHaveLength(2)
      const gate = view.entities.filter((e) => e.asset === 'gate.containment')
      expect(gate.map((e) => [e.at.x, e.at.z, e.clip])).toEqual([[way.gate.at.x, way.gate.at.z, 'closed']])
      const opened = { ...map, breach: { ...map.breach, mapNight: { ...map.breach.mapNight!, gateOpens: (map.breach.tick - 100_000) as Tick } } }
      expect(breachView(opened, []).entities.find((e) => e.asset === 'gate.containment')?.clip).toBe('open')
      const today = breachView(outOfTheTunnel(park, undefined), [])
      expect(today.entities.filter((e) => ['station.checkpoint', 'vehicle.helicopter-wreck', 'gate.containment'].includes(e.asset))).toEqual([])
    })
  }
})

describe("the map night's pistol in the hands (art/checkpoint)", () => {
  it('the pistol and its hands play one clip; dry its slide stays back; hurt the hands are the hurt pistol hands; the map up is the night sheet alone', () => {
    let map = outOfTheTunnel('compact', 'map')
    const held = (act: BreachAct) => breachView(act, []).entities.filter((e) => e.key.startsWith('held:')).map((e) => [e.asset, e.clip, e.variant ?? 0])
    // Out of the door the map is held up a while (the opening's tail): the night sheet alone.
    expect(held(map)).toEqual([['fp.map', 'idle', 1]])
    // R206 (ruling M): then it goes down (held:map:down) before the gun is in the hands alone.
    for (let i = 0; breachView(map, []).entities.some((e) => e.key.startsWith('held:map')); i++) {
      if (i > 600) throw new Error('the map stayed up')
      map = step(map, IDLE_INPUT)
    }
    const armed = { ...map, breach: { ...map.breach, armed: true, rounds: 7 } }
    expect(breachView(armed, []).way?.gun).toBe('pistol')
    const carry = held(armed)
    expect(carry.map(([asset, , variant]) => [asset, variant])).toEqual([['fp.hands', 4], ['fp.pistol', 0]])
    expect(carry[0]![1]).toBe(carry[1]![1])
    const dry = { ...armed, breach: { ...armed.breach, rounds: 0 } }
    expect(held(dry)).toEqual([['fp.hands', 'empty', 4], ['fp.pistol', 'empty', 1]])
    // Look round thirty, step 3 (the packet's `lower`): raised with the pistol in hand, the pistol and its hand play `lower`
    // beside the rising paper, and are gone once it is up.
    let up = step(step(armed, { ...IDLE_INPUT, map: true }), { ...IDLE_INPUT, map: true })
    expect(held(up)).toEqual([['fp.map', 'idle', 1], ['fp.hands', 'lower', 4], ['fp.pistol', 'lower', 0]])
    for (let i = 0; i < 15; i++) up = step(up, { ...IDLE_INPUT, map: true })
    expect(held(up)).toEqual([['fp.map', 'idle', 1]])
    // Today's night as it was: out of the door its map in the hands; then the rifle.
    let today = outOfTheTunnel('compact', undefined)
    expect(held(today).map(([asset, , variant]) => [asset, variant])).toEqual([['fp.hands', 0], ['fp.map', 0]])
    for (let i = 0; breachView(today, []).entities.some((e) => e.key === 'held:map'); i++) {
      if (i > 600) throw new Error('the map stayed up')
      today = step(today, IDLE_INPUT)
    }
    expect(held({ ...today, breach: { ...today.breach, armed: true } }).map(([asset, , variant]) => [asset, variant])).toEqual([['fp.hands', 0], ['fp.rifle', 0]])
  })
})

describe('the first hurt of a save is told once (R181 (3))', () => {
  it('the line shows from the rules\' hurtTold while that first hurt is fresh, and not for a later hurt', async () => {
    const { hurtToldOf } = await import('./hud.ts')
    const { HURT_TOLD, BREACH_HUD } = await import('../../core/data/look.ts')
    const out = outOfTheTunnel('compact', undefined)
    const at = out.breach.tick
    const hurtAt = (b: number, told: number | undefined) => ({ ...out, breach: { ...out.breach, hurt: { at: b as Tick, by: 'headline' as const }, ...(told === undefined ? {} : { hurtTold: told }) } }) as BreachAct
    expect(hurtToldOf(breachView(hurtAt(at, at), []))).toBe(HURT_TOLD)
    // Past its seconds, gone.
    expect(hurtToldOf(breachView(hurtAt(at - Math.ceil(BREACH_HUD.hurtToldSeconds + 1) * 30, at - Math.ceil(BREACH_HUD.hurtToldSeconds + 1) * 30), []))).toBeNull()
    // A later hurt (the first was told before): no line.
    expect(hurtToldOf(breachView(hurtAt(at, at - 3000), []))).toBeNull()
    // The rules have not said: no line.
    expect(hurtToldOf(breachView(hurtAt(at, undefined), []))).toBeNull()
  })
})

// Look round thirty, step 3 (round twenty-nine's own frames: "the map raised out of the door carries no pencil circle in the
// first frames: the opening's tail holds the paper before the rules give a circle").
describe('the paper held up out of the door carries its circle from its first frame', () => {
  for (const park of ['compact', 'sprawling', 'exposed'] as const) {
    it(park, () => {
      const out = outOfTheTunnel(park, 'map')
      expect(out.breach.map?.circle ?? null).toBeNull()
      const map = breachView(out, []).hud.map!
      expect(map.circle).not.toBeNull()
      expect(map.circle!.radius * out.level.cellWorldMetres).toBeCloseTo(out.breach.mapNight!.bearings.circleMetres)
      expect(map.way).toBeDefined()
      expect(Math.hypot(map.circle!.x - map.way!.fan.x, map.circle!.y - map.way!.fan.y)).toBeLessThan(1e-9)
    })
  }
})
