/**
 * lane/way, 2026-12-19: R175 (1), (2) and 08 section 3 under the map's night: the checkpoint where the tunnel comes out,
 * its scene, the pistol, the lesson's line, and the rifle at a weapon station (the owner, 23:10Z).
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { AMMO } from '../data/breach.ts'
import { CHECKPOINT, LESSON, PISTOL } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance } from '../geom/vec2.ts'
import { rackPoint } from './power.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { withWay } from './mapNight.ts'
import { nightLost } from './hits.ts'
import { openingPoint } from './opening.ts'
import { wrapAngle } from './player.ts'

const door = (way: boolean): BreachAct => {
  const found = referencePark('compact')
  const at = atTheDoor(nightOf(found.park, found.seed as Seed).act)
  return way ? withWay(at, 'map') : at
}

function step(act: BreachAct, input: FirstPersonInput) {
  const next = advanceBreach(act, input)
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { act: next.state, events: next.events }
}

/** From the door, walking forward with the map key held, until the opening ends; every event and the ticks it took. */
function outOfTheTunnel(way: boolean) {
  let act = door(way)
  const events: { tick: number; e: GameEvent }[] = []
  const from = act.breach.player.at
  let maxAway = 0
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 60 * TICK_HZ) throw new Error('the opening did not end')
    const s = step(act, { ...IDLE_INPUT, moveZ: 1, yawDelta: 0.01 })
    for (const e of s.events) events.push({ tick: s.act.breach.tick, e })
    act = s.act
    if (act.breach.opening !== null) maxAway = Math.max(maxAway, distance(from, act.breach.player.at))
  }
  return { act, events, maxAway }
}

describe('R175 (1), 08 section 3.2: the checkpoint and its scene', () => {
  const today = outOfTheTunnel(false)
  const map = outOfTheTunnel(true)

  it('holds you at the checkpoint: from the door to the scene\'s end you do not walk, whatever you press', () => {
    expect(map.maxAway).toBe(0)
    // Today's night: the park is under your feet at the map's beat.
    expect(today.maxAway).toBeGreaterThan(1)
  })

  it('plays its beats in order, the pistol at pistolAt and the map at mapAt, and gives control back CHECKPOINT.seconds after today\'s armed moment', () => {
    const beats = map.events.filter(({ e }) => e.kind === 'checkpoint')
    expect(beats.map(({ e }) => (e.kind === 'checkpoint' ? e.beat : null))).toEqual(['begins', 'pistol', 'map', 'ends'])
    const at = (beat: string) => beats.find(({ e }) => e.kind === 'checkpoint' && e.beat === beat)!.tick
    expect((at('pistol') - at('begins')) / TICK_HZ).toBeCloseTo(CHECKPOINT.pistolAt, 1)
    expect((at('map') - at('begins')) / TICK_HZ).toBeCloseTo(CHECKPOINT.mapAt, 1)
    expect((at('ends') - at('begins')) / TICK_HZ).toBeCloseTo(CHECKPOINT.seconds, 1)
    expect(map.act.breach.tick - today.act.breach.tick).toBe(Math.round(CHECKPOINT.seconds * TICK_HZ))
    expect(today.events.some(({ e }) => e.kind === 'checkpoint')).toBe(false)
  })

  it("gives control back at the booth's counter, where the scene's eye is (actors' ask, asks/way.md 23:44Z), facing out past the booth's front (round three, step 1; tools/way-facing.test.ts)", () => {
    const { level, breach: b } = map.act
    expect(distance(b.player.at, openingPoint(level, CHECKPOINT.back!))).toBeLessThan(1e-9)
    expect(Math.abs(wrapAngle(b.player.yaw - level.opening.outward))).toBeLessThanOrEqual((CHECKPOINT.face!.mostDegrees * Math.PI) / 180 + 1e-9)
    expect(CHECKPOINT.pistolAt - CHECKPOINT.walkSeconds).toBeCloseTo(0.5, 9)
  })

  it('ends with the pistol and its seven rounds and the map in your hands, and the two rings drawn', () => {
    const b = map.act.breach
    expect([b.armed, b.rounds, b.mapNight?.gun, b.map !== null]).toEqual([true, PISTOL.rounds, 'pistol', true])
    expect(b.mapNight?.rings.map((r) => [r.kind, r.crossed])).toEqual([['airfield', false], ['town', false]])
    expect(b.mapNight?.armedAt).toBe(b.tick)
    expect(map.events.filter(({ e }) => e.kind === 'rings').map(({ e }) => e)).toEqual([{ kind: 'rings', why: 'start' }])
    // Today's: the dead man's rifle, its door load.
    expect([today.act.breach.rounds, today.act.breach.mapNight]).toEqual([AMMO.doorRifle.rounds, undefined])
    expect(breachView(map.act, []).hud.roundsMax).toBe(PISTOL.holds)
    expect(breachView(today.act, []).hud.roundsMax).toBe(AMMO.doorRifle.holds)
  })

  it('draws no map at your feet under the map\'s night; the checkpoint stands in the frame', () => {
    const at = door(true)
    const frame = breachView(at, [])
    expect(frame.entities.some((e) => e.key === 'opening:map')).toBe(false)
    expect(frame.way?.checkpoint).toBeDefined()
    expect(breachView(door(false), []).entities.some((e) => e.key === 'opening:map')).toBe(true)
  })

  it('shows the scene to the view while it plays', () => {
    let act = door(true)
    let scenes = 0
    while (act.breach.opening !== null) {
      act = step(act, IDLE_INPUT).act
      const scene = breachView(act, []).way?.scene
      if (scene) {
        scenes++
        expect(scene.of).toBe(CHECKPOINT.seconds)
      }
    }
    expect(scenes).toBeGreaterThan(CHECKPOINT.seconds * TICK_HZ - 3)
    expect(breachView(act, []).way?.scene).toBeNull()
  })
})

describe('08 section 2.5: the lesson', () => {
  // The owner, 2026-12-19: his line, word for word (R175 (1)).
  it('is his line, word for word', () => {
    expect(LESSON.line).toBe("You built this park... you do remember how to find your way around, don't you? If you ever get lost, you can look at the map for a bit to get your bearings.")
    // R186 (1): then, on its own line, his side's wording of his instruction.
    expect(LESSON.key).toBe('Press M to bring up the map.')
  })

  // 286, 304, 318, 328 (day-4, far-7): what the ring is they learnt after two, five and ten minutes, and one of them learnt it wrong.
  it('has his pen\'s words by the ring once more on a later raise, and then no more', () => {
    let act = outOfTheTunnel(true).act
    const up = { ...IDLE_INPUT, map: true }, shows = (): boolean | undefined => breachView(act, []).hud.map?.way?.lesson
    const wait = (): void => { for (let i = 0; i <= LESSON.secondAfter * TICK_HZ; i++) act = step(act, IDLE_INPUT).act }
    act = step(act, up).act
    wait()
    act = step(act, up).act
    expect(shows()).toBe(true)
    wait()
    act = step(act, up).act
    expect(shows()).toBe(false)
  })

  it('shows on the first raise after the checkpoint, and not on one straight after it', () => {
    let act = outOfTheTunnel(true).act
    const up = { ...IDLE_INPUT, map: true }
    act = step(act, up).act
    expect(act.breach.mapNight?.lessonAt).toBe(act.breach.tick)
    expect(breachView(act, []).hud.map?.way?.lesson).toBe(true)
    act = step(step(act, IDLE_INPUT).act, up).act
    expect(breachView(act, []).hud.map?.way?.lesson).toBe(false)
  })
})

describe('08 section 3.3, R179: the rifle at a weapon station', () => {
  it("a station's rack gives the pistol's holder the rifle with the rack's rounds; the pistol is holstered with its own", () => {
    const out = outOfTheTunnel(true).act
    const station = out.level.stations.find((s) => s.rounds > 0)!
    const rack = station.rounds
    const atRack = { ...out, breach: { ...out.breach, rounds: 5, player: { ...out.breach.player, at: rackPoint(out.level, station.cell), inside: null } } }
    const asked = step(atRack, { ...IDLE_INPUT, use: true })
    expect(asked.events.find((e) => e.kind === 'rifleTaken')).toEqual({ kind: 'rifleTaken', rounds: Math.min(AMMO.doorRifle.holds, rack) })
    expect([asked.act.breach.mapNight?.gun, asked.act.breach.rounds, asked.act.breach.mapNight?.holstered]).toEqual(['rifle', Math.min(AMMO.doorRifle.holds, rack), { gun: 'pistol', rounds: 5 }])
    expect(breachView(asked.act, []).hud.roundsMax).toBe(AMMO.doorRifle.holds)
    // R207 (was R179 (1)'s press): the rifle dry, the hands take the pistol by themselves (src/core/breach/hands.test.ts).
    const dry = { ...asked.act, breach: { ...asked.act.breach, rounds: 0 } }
    const drew = step(dry, IDLE_INPUT)
    expect(drew.events.filter((e) => e.kind === 'drawn' || e.kind === 'shot' || e.kind === 'dryFire')).toEqual([{ kind: 'drawn', gun: 'pistol', rounds: 5 }])
    expect([drew.act.breach.mapNight?.gun, drew.act.breach.rounds, drew.act.breach.mapNight?.holstered]).toEqual(['pistol', 5, { gun: 'rifle', rounds: 0 }])
    // Sound's ask (2026-12-20 00:11Z): a shot carries the rounds left after it, so the last plays the slide locking.
    const last = { ...asked.act, breach: { ...asked.act.breach, rounds: 1 } }
    const fired = step(step(last, IDLE_INPUT).act, { ...IDLE_INPUT, fire: true })
    expect(fired.events.find((e) => e.kind === 'shot')).toMatchObject({ gun: 'rifle', rounds: 0 })
    // A night lost and begun again: the door's pistol again, nothing holstered (R131 (3)).
    const again = nightLost(asked.act.breach, asked.act.level)
    expect([again.mapNight?.gun, again.rounds, again.mapNight?.holstered]).toEqual(['pistol', PISTOL.rounds, undefined])
  })
})
