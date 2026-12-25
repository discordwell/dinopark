/**
 * lane/way, 2026-12-19: 08 section 2.2 and 2.3 under the map's night (R173), a test for each sentence. The numbers are
 * BEARINGS' (src/core/data/mapNight.ts), his side's starts; these tests read them from the table, not as literals.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed, Tick } from '../../contract/ids.ts'
import type { Bearings } from '../../contract/way.ts'
import { advanceBreach } from '../acts/breach.ts'
import { BEARINGS } from '../data/mapNight.ts'
import { PLAYER } from '../data/breach.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance } from '../geom/vec2.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { drawnBearings, firstBearings, stepBearings, withWay, type BearingsTick } from './mapNight.ts'
import { breachView } from '../view/firstPersonView.ts'
import { wrapAngle } from './player.ts'

const TIGHT: Bearings = firstBearings(17)
const LOOSE: Bearings = { ...TIGHT, circleMetres: BEARINGS.loosest.circleMetres, fanDegrees: BEARINGS.loosest.fanDegrees }
const still = (tick: number, up: boolean, more: Omit<Partial<BearingsTick>, 'seed'> = {}): BearingsTick => ({ tick: tick as Tick, up, metres: 0, turned: 0, running: false, struck: false, nearSign: false, seed: 17, ...more })

/** `ticks` ticks of `each`, from `from`. */
function run(from: Bearings, ticks: number, each: (i: number) => BearingsTick): Bearings {
  let b = from
  for (let i = 0; i < ticks; i++) b = stepBearings(b, each(i), TICK_SECONDS)
  return b
}

describe('08 section 2.3: the circle and the fan', () => {
  it('close from the loosest to the standing tightest in five seconds held up, and not before', () => {
    const ticks = Math.round(BEARINGS.tightenSeconds * TICK_HZ)
    const almost = run(LOOSE, ticks - 3, (i) => still(i, true))
    expect(almost.circleMetres).toBeGreaterThan(BEARINGS.tightestStanding.circleMetres)
    expect(almost.fanDegrees).toBeGreaterThan(BEARINGS.tightestStanding.fanDegrees)
    const there = run(LOOSE, ticks + 1, (i) => still(i, true))
    expect([there.circleMetres, there.fanDegrees]).toEqual([BEARINGS.tightestStanding.circleMetres, BEARINGS.tightestStanding.fanDegrees])
  })

  it('walking with the map up, close only to the walking tightest', () => {
    const walking = run(LOOSE, 60 * TICK_HZ, (i) => still(i, true, { metres: 3 * TICK_SECONDS }))
    expect([walking.circleMetres, walking.fanDegrees]).toEqual([BEARINGS.tightestWalking.circleMetres, BEARINGS.tightestWalking.fanDegrees])
    // R205 (L): the circle closes by no more than walkingUp.closesPerMetre for each metre walked, so its middle goes on with you.
    const walked = run(LOOSE, 10 * TICK_HZ, (i) => still(i, true, { metres: 3 * TICK_SECONDS }))
    expect(LOOSE.circleMetres - walked.circleMetres).toBeCloseTo(BEARINGS.walkingUp!.closesPerMetre * 30, 6)
    // R205 (L): tight from standing, a step with the map up loosens it as a walk loosens it, not to the walking tightest at once.
    const stepped = stepBearings(TIGHT, still(1, true, { metres: 0.1 }), TICK_SECONDS)
    expect(stepped.circleMetres).toBeCloseTo(TIGHT.circleMetres + (BEARINGS.circleGrowsMetres * 0.1) / BEARINGS.metresWalked, 9)
    const set = run(TIGHT, 30 * TICK_HZ, (i) => still(i, true, { metres: 3 * TICK_SECONDS }))
    expect([set.circleMetres, set.fanDegrees]).toEqual([BEARINGS.tightestWalking.circleMetres, BEARINGS.tightestWalking.fanDegrees])
  })

  it('with the map down, the circle grows 1 m for each 8 m walked and the fan 10 degrees for each quarter turn', () => {
    const walked = run(TIGHT, 80, () => still(1, false, { metres: 0.5 }))
    expect(walked.circleMetres).toBeCloseTo(TIGHT.circleMetres + (BEARINGS.circleGrowsMetres * 40) / BEARINGS.metresWalked, 9)
    expect(walked.fanDegrees).toBe(TIGHT.fanDegrees)
    const turned = run(TIGHT, 2, () => still(1, false, { turned: Math.PI / 2 }))
    expect(turned.fanDegrees).toBeCloseTo(TIGHT.fanDegrees + 2 * BEARINGS.fanGrowsDegrees, 9)
    expect(turned.circleMetres).toBe(TIGHT.circleMetres)
    // Standing still with the map down, nothing grows: the night does not loosen what you have not done.
    expect(run(TIGHT, 300, () => still(1, false))).toEqual(TIGHT)
  })

  it('on a run, and for a while after a hit or a grab, loosen four times as fast', () => {
    const walk = stepBearings(TIGHT, still(1, false, { metres: 8, turned: Math.PI / 2 }), TICK_SECONDS)
    const ran = stepBearings(TIGHT, still(1, false, { metres: 8, turned: Math.PI / 2, running: true }), TICK_SECONDS)
    expect(ran.circleMetres - TIGHT.circleMetres).toBeCloseTo(BEARINGS.shakenRate * (walk.circleMetres - TIGHT.circleMetres), 9)
    expect(ran.fanDegrees - TIGHT.fanDegrees).toBeCloseTo(BEARINGS.shakenRate * (walk.fanDegrees - TIGHT.fanDegrees), 9)
    const hit = stepBearings(TIGHT, still(10, false, { struck: true }), TICK_SECONDS)
    expect(hit.shakenUntil).toBe(10 + Math.round(BEARINGS.shakenSeconds * TICK_HZ))
    const after = stepBearings(hit, still(11, false, { metres: BEARINGS.metresWalked }), TICK_SECONDS)
    expect(after.circleMetres - TIGHT.circleMetres).toBeCloseTo(BEARINGS.shakenRate * BEARINGS.circleGrowsMetres, 9)
    const later = stepBearings(hit, still(10 + Math.round(BEARINGS.shakenSeconds * TICK_HZ), false, { metres: BEARINGS.metresWalked }), TICK_SECONDS)
    expect(later.circleMetres - TIGHT.circleMetres).toBeCloseTo(BEARINGS.circleGrowsMetres, 9)
    expect(later.shakenUntil).toBeUndefined()
  })

  it('never loosen past the loosest', () => {
    const lost = run(TIGHT, 600, () => still(1, false, { metres: 6 * TICK_SECONDS, turned: 0.3, running: true }))
    expect([lost.circleMetres, lost.fanDegrees]).toEqual([BEARINGS.loosest.circleMetres, BEARINGS.loosest.fanDegrees])
  })

  it('R182 (4): close at half speed in the dark and full speed under a working lamp', () => {
    const lit = stepBearings(LOOSE, still(1, true, { lit: true }), TICK_SECONDS)
    const dark = stepBearings(LOOSE, still(1, true, { lit: false }), TICK_SECONDS)
    expect(LOOSE.circleMetres - dark.circleMetres).toBeCloseTo(BEARINGS.darkRate * (LOOSE.circleMetres - lit.circleMetres), 9)
    expect(LOOSE.fanDegrees - dark.fanDegrees).toBeCloseTo(BEARINGS.darkRate * (LOOSE.fanDegrees - lit.fanDegrees), 9)
  })

  it('a sign settles it: up within 5 m of a named thing, they are as tight as you can be at once', () => {
    expect(stepBearings(LOOSE, still(1, true, { nearSign: true }), TICK_SECONDS)).toMatchObject({ circleMetres: BEARINGS.tightestStanding.circleMetres, fanDegrees: BEARINGS.tightestStanding.fanDegrees })
    expect(stepBearings(LOOSE, still(1, true, { nearSign: true, metres: 0.1 }), TICK_SECONDS)).toMatchObject({ circleMetres: BEARINGS.tightestWalking.circleMetres })
    // With the map down a sign does nothing: the circle is settled the moment the map is raised, not before.
    expect(stepBearings(LOOSE, still(1, false, { nearSign: true }), TICK_SECONDS)).toMatchObject({ circleMetres: LOOSE.circleMetres })
  })

  it('R174: the truth lies inside the circle and the fan, off their middles, after any walk, turn, run, hit and reading', () => {
    const at = { x: 100, z: 50 }
    const yaw = 0.7
    const offs = new Set<string>()
    let b = TIGHT
    for (let i = 0; i < 4000; i++) {
      const phase = Math.floor(i / 90) % 4
      b = stepBearings(b, still(i, phase === 3, { metres: phase === 3 ? 0 : 0.15 * (phase + 1), turned: phase === 1 ? 0.05 : 0, running: phase === 2, struck: i % 700 === 0 }), TICK_SECONDS)
      const d = drawnBearings(b, at, yaw)
      const off = distance(d.centre, at)
      expect(off).toBeGreaterThanOrEqual(BEARINGS.truthLeast * b.circleMetres - 1e-9)
      expect(off).toBeLessThanOrEqual(BEARINGS.truthMost * b.circleMetres + 1e-9)
      const turn = Math.abs(wrapAngle(yaw - d.yaw))
      // 152: a fan wide open is still no farther off than one of facingOffDegrees.
      const wide = Math.min(d.halfAngle, (BEARINGS.facingOffDegrees * Math.PI) / 180)
      expect(turn).toBeGreaterThanOrEqual(BEARINGS.truthLeast * wide - 1e-9)
      expect(turn).toBeLessThanOrEqual(BEARINGS.truthMost * wide + 1e-9)
      offs.add(`${Math.round((d.centre.x - at.x) / b.circleMetres * 10)},${Math.round((d.centre.z - at.z) / b.circleMetres * 10)}`)
    }
    // It wanders over the whole of the circle in a long night, not one place in it.
    expect(offs.size).toBeGreaterThan(40)
  })

  // The coordinating session's ruling E (2026-12-20, R198). Three step-mode players saw the circle and the fan jump at
  // each raise: each loosening drew a fresh error (tools/play/bearings.ts: a median 11.8 m jump of the middle after
  // walking under a metre).
  it('R198 (E): held up or standing, where the truth lies inside them never moves; the middle closes on the truth as the circle tightens', () => {
    const up = run(LOOSE, 30 * TICK_HZ, (i) => still(i, true))
    expect([up.off, up.turn]).toEqual([LOOSE.off, LOOSE.turn])
    const at = { x: 10, z: 10 }
    let was = Infinity
    let b = LOOSE
    for (let i = 0; i < 12 * TICK_HZ; i++) {
      b = stepBearings(b, still(i, true), TICK_SECONDS)
      const d = distance(drawnBearings(b, at, 0).centre, at)
      expect(d).toBeLessThanOrEqual(was + 1e-12)
      was = d
    }
    const down = run(LOOSE, 300, (i) => still(i, false))
    expect([down.off, down.turn]).toEqual([LOOSE.off, LOOSE.turn])
  })

  it('R198 (E): it wanders with walking and turning unseen, a little for a little, more for more', () => {
    const angles = (metres: number) => Array.from({ length: 40 }, (_, k) => {
      const from = firstBearings(k + 1)
      const walked = run(from, Math.round(metres / 0.1), (i) => ({ ...still(i, false, { metres: 0.1 }), seed: k + 1 }))
      return Math.abs(wrapAngle(walked.off.angle - from.off.angle))
    })
    const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length
    const one = mean(angles(1))
    const eighty = mean(angles(80))
    expect(one).toBeLessThan((5 * Math.PI) / 180)
    expect(eighty).toBeGreaterThan(3 * one)
    expect(eighty).toBeGreaterThan((5 * Math.PI) / 180)
    // Turning moves the fan's share, walking does not.
    const turned = run(TIGHT, 90, (i) => still(i, false, { turned: 0.05 }))
    expect(turned.turn).not.toBe(TIGHT.turn)
    expect(turned.off).toEqual(TIGHT.off)
  })
})

/** The compact park's night under the map's night, at the door with the opening over: the map in your hands. */
function mapInHand(): BreachAct {
  const found = referencePark('compact')
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 2000) throw new Error('the opening did not end')
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return act
}

function step(act: BreachAct, input: FirstPersonInput) {
  const next = advanceBreach(act, input)
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { act: next.state, events: next.events }
}

describe('08 section 2.2: holding the map, in the night', () => {
  const start = mapInHand()
  const up: FirstPersonInput = { ...IDLE_INPUT, map: true }

  it('with the map up the gun is lowered and does not fire; a click shows the points of interest, and another hides them', () => {
    const armed = { ...start, breach: { ...start.breach, armed: true, rounds: 5 } }
    let s = step(armed, up).act
    expect(s.breach.mapNight?.pointsAsked).toBeUndefined()
    const click = step(s, { ...up, fire: true })
    expect(click.events.map((e) => e.kind)).not.toContain('shot')
    expect(click.events.filter((e) => e.kind === 'points')).toEqual([{ kind: 'points', shown: true }])
    expect([click.act.breach.rounds, click.act.breach.mapNight?.pointsShown]).toEqual([5, true])
    // Look's ask (01:59Z): the click is kept as used for the night, hidden again or not.
    expect(click.act.breach.mapNight?.pointsAsked).toBe(true)
    s = step(click.act, up).act
    expect(step(s, { ...up, fire: true }).act.breach.mapNight?.pointsShown).toBeUndefined()
    expect(step(s, { ...up, fire: true }).act.breach.mapNight?.pointsAsked).toBe(true)
    // Down, the same press fires.
    const down = step(step(armed, IDLE_INPUT).act, { ...IDLE_INPUT, fire: true })
    expect(down.events.map((e) => e.kind)).toContain('shot')
  })

  it('with the map up you walk and cannot run', () => {
    let s = step(start, up).act
    const before = s.breach.player.at
    for (let i = 0; i < TICK_HZ; i++) s = step(s, { ...up, moveZ: 1, sprint: true }).act
    expect(s.breach.player.stance).not.toBe('sprint')
    expect(distance(before, s.breach.player.at)).toBeLessThanOrEqual(3 + 1e-6)
    expect(distance(before, s.breach.player.at)).toBeGreaterThan(1)
  })

  it('the night does not pause: ticks run and the animals move with the map up', () => {
    let s = start
    for (let i = 0; i < 5 * TICK_HZ; i++) s = step(s, up).act
    expect(s.breach.tick - start.breach.tick).toBe(5 * TICK_HZ)
    expect(s.breach.actors.some((a, i) => distance(a.at, start.breach.actors[i]!.at) > 0.5)).toBe(true)
  })

  it("R56's circle is the bearings circle: it shows from the first tick the map is up, with the truth inside it", () => {
    // No sign in reach (the checkpoint's desk is beside you at the door, and settles it: the next test).
    const loose = { ...start, level: { ...start.level, way: { ...start.level.way!, named: [] } }, breach: { ...start.breach, mapNight: { ...start.breach.mapNight!, bearings: { ...LOOSE, grewAt: start.breach.tick } } } }
    const first = step(loose, up)
    const circle = first.act.breach.map?.circle
    expect(circle).not.toBeNull()
    expect(circle!.radiusMetres).toBeLessThan(BEARINGS.loosest.circleMetres)
    expect(circle!.radiusMetres).toBeGreaterThan(BEARINGS.tightestWalking.circleMetres)
    expect(distance(circle!.at, first.act.breach.player.at)).toBeLessThan(circle!.radiusMetres)
    expect(first.events.map((e) => e.kind)).toContain('mapUp')
    const down = step(first.act, IDLE_INPUT)
    expect(down.act.breach.map?.circle).toBeNull()
    expect(down.events.map((e) => e.kind)).toContain('mapDown')
  })

  it('at the door the checkpoint is a named thing: raised there, the circle is tight at once', () => {
    const loose = { ...start, breach: { ...start.breach, mapNight: { ...start.breach.mapNight!, bearings: { ...LOOSE, grewAt: start.breach.tick } } } }
    expect(step(loose, up).act.breach.map?.circle?.radiusMetres).toBe(BEARINGS.tightestStanding.circleMetres)
  })

  it('R182 (2): vague, never wrong: over a walk that runs, turns and reads, the circle always holds the true place and the fan the true facing', () => {
    let s = start
    let checked = 0
    for (let i = 0; i < 90 * TICK_HZ; i++) {
      const phase = Math.floor(i / (4 * TICK_HZ)) % 3
      const input: FirstPersonInput = phase === 2 ? { ...IDLE_INPUT, map: true, moveZ: i % 7 === 0 ? 1 : 0 } : { ...IDLE_INPUT, moveZ: 1, sprint: phase === 1, yawDelta: (i % 90 < 45 ? 1 : -1) * 0.04 }
      const next = advanceBreach(s, input)
      if (!next.ok || next.state.act !== 'breach') break
      s = next.state
      const view = breachView(s, [])
      const map = view.hud.map
      if (map?.circle == null || map.way === undefined) continue
      const m = s.level.cellWorldMetres
      const truth = { x: s.breach.player.at.x / m, y: s.breach.player.at.z / m }
      expect(Math.hypot(truth.x - map.circle.x, truth.y - map.circle.y)).toBeLessThan(map.circle.radius)
      expect(Math.abs(wrapAngle(s.breach.player.yaw - map.way.fan.yaw))).toBeLessThan(map.way.fan.halfAngle)
      expect([map.way.fan.x, map.way.fan.y]).toEqual([map.circle.x, map.circle.y])
      checked++
    }
    expect(checked).toBeGreaterThan(20 * TICK_HZ)
  })

  // R198 (E): the picture's own circle and fan (the frame's hud.map), against the truth, from one raise to the next.
  it('R198 (E): raised again after a step or a turn with it down, the circle and the fan stand where they stood against you', () => {
    const loose = { ...start, level: { ...start.level, way: { ...start.level.way!, named: [] } }, breach: { ...start.breach, mapNight: { ...start.breach.mapNight!, bearings: { ...start.breach.mapNight!.bearings, circleMetres: 40, fanDegrees: 60 } } } }
    const drawn = (act: BreachAct) => {
      const map = breachView(act, []).hud.map!
      const m = act.level.cellWorldMetres
      const p = act.breach.player
      // As shares of the radius and the half angle: where the truth lies inside them, which tightening does not change.
      const r = map.circle!.radius * m
      return { x: (map.circle!.x * m - p.at.x) / r, z: (map.circle!.y * m - p.at.z) / r, fan: wrapAngle(map.way!.fan.yaw - p.yaw) / Math.min(map.way!.fan.halfAngle, (BEARINGS.facingOffDegrees * Math.PI) / 180) }
    }
    const moved = (between: FirstPersonInput, ticks: number) => {
      let s = step(loose, up).act
      for (let i = 0; i < TICK_HZ; i++) s = step(s, up).act
      const first = drawn(s)
      for (let i = 0; i < ticks; i++) s = step(s, between).act
      s = step(s, up).act
      const again = drawn(s)
      return { circle: Math.hypot(again.x - first.x, again.z - first.z), fan: Math.abs(again.fan - first.fan) }
    }
    const still = moved(IDLE_INPUT, TICK_HZ)
    expect(still.circle).toBeLessThan(1e-9)
    expect(still.fan).toBeLessThan(1e-9)
    // A step of about 2 m: where the truth lies inside the circle wanders a little (before E: drawn afresh, anywhere in it).
    const stepped = moved({ ...IDLE_INPUT, moveZ: 1 }, Math.round((2 / PLAYER.walk) * TICK_HZ))
    expect(stepped.circle).toBeLessThan(0.1)
    expect(stepped.fan).toBeLessThan(1e-9)
    // A quarter turn with it down: the fan's share wanders a little and the circle's not at all.
    const turned = moved({ ...IDLE_INPUT, yawDelta: Math.PI / 2 / TICK_HZ }, TICK_HZ)
    expect(turned.circle).toBeLessThan(1e-9)
    expect(turned.fan).toBeLessThan(0.3)
  })

  it('walking with the map down loosens the bearings, by the table', () => {
    let s = start
    const from = s.breach.mapNight!.bearings.circleMetres
    const at = s.breach.player.at
    for (let i = 0; i < 4 * TICK_HZ; i++) s = step(s, { ...IDLE_INPUT, moveZ: 1 }).act
    const walked = distance(at, s.breach.player.at)
    expect(walked).toBeGreaterThan(4)
    expect(s.breach.mapNight!.bearings.circleMetres).toBeGreaterThan(from)
  })
})
