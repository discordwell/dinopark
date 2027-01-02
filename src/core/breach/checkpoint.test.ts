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
import { distance, type Vec2 } from '../geom/vec2.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { rackPoint } from './power.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { withWay } from './mapNight.ts'
import { guardPostTimes } from './ownHands.ts'
import { withOneNight } from './oneNight.ts'
import { nightLost } from './hits.ts'
import { openingPoint } from './opening.ts'
import { wrapAngle } from './player.ts'

const found = referencePark('compact')
const door = (): BreachAct => withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')

function step(act: BreachAct, input: FirstPersonInput) {
  const next = advanceBreach(act, input)
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { act: next.state, events: next.events }
}

/** As he has control again after the guard post. */
function armed(): BreachAct {
  let act = door()
  while (act.breach.opening !== null) act = step(act, IDLE_INPUT).act
  return act
}

describe('R175 (1), 08 section 3.2: the guard post and its scene, on the one night', () => {
  /** From the first tick of the scene till it is over, with `input` held; where he is in each, and every event with its tick. */
  const scene = (input: FirstPersonInput) => {
    let act = withOneNight(nightOf(found.park, found.seed as Seed).act as BreachAct)
    const events: { tick: number; e: GameEvent }[] = [], at: Vec2[] = [], frames: BreachAct[] = []
    const begun = (): boolean => events.some(({ e }) => e.kind === 'checkpoint')
    for (let i = 0; act.breach.opening !== null; i++) {
      if (i > 120 * TICK_HZ) throw new Error('the opening did not end')
      const s = step(act, begun() ? input : nextOpeningInput(act))
      for (const e of s.events) events.push({ tick: s.act.breach.tick, e })
      act = s.act
      if (begun()) { at.push(act.breach.player.at); frames.push(act) }
    }
    return { act, events, at, frames }
  }
  const held = scene({ ...IDLE_INPUT, moveZ: 1, yawDelta: 0.01 }), stood = scene(IDLE_INPUT), times = guardPostTimes(held.frames[0]!.breach)

  it('holds you there: till the scene is over you do not walk, whatever you press', () => {
    expect(held.at).toEqual(stood.at)
  })

  it('plays its beats in order, the pistol and the map at their seconds, and gives control back at its end', () => {
    const beats = held.events.filter(({ e }) => e.kind === 'checkpoint')
    expect(beats.map(({ e }) => (e.kind === 'checkpoint' ? e.beat : null))).toEqual(['begins', 'pistol', 'map', 'ends'])
    const at = (beat: string): number => (beats.find(({ e }) => e.kind === 'checkpoint' && e.beat === beat)!.tick - beats[0]!.tick) / TICK_HZ
    expect(at('pistol')).toBeCloseTo(times.pistolAt, 1)
    expect(at('map')).toBeCloseTo(times.mapAt, 1)
    expect(at('ends')).toBeCloseTo(times.seconds, 1)
  })

  it("gives control back at the booth's counter, where the scene's eye is, facing out past the booth's front (round three, step 1; tools/way-facing.test.ts)", () => {
    const { level, breach: b } = held.act
    expect(distance(b.player.at, openingPoint(level, CHECKPOINT.back!))).toBeLessThan(1e-9)
    expect(Math.abs(wrapAngle(b.player.yaw - level.opening.outward))).toBeLessThanOrEqual((CHECKPOINT.face!.mostDegrees * Math.PI) / 180 + 1e-9)
    expect(CHECKPOINT.pistolAt - CHECKPOINT.walkSeconds).toBeCloseTo(0.5, 9)
  })

  it('ends with a loaded gun and the map in your hands', () => {
    const b = held.act.breach
    expect([b.armed, b.rounds > 0, b.mapNight?.gun, b.map !== null]).toEqual([true, true, 'pistol', true])
    expect(b.mapNight?.armedAt).toBe(b.tick)
    expect(held.events.filter(({ e }) => e.kind === 'rings').map(({ e }) => e)).toEqual([{ kind: 'rings', why: 'start' }])
  })

  it('is shown to the view while it plays, its booth in the frame', () => {
    const shown = held.frames.map((a) => breachView(a, []).way!).filter((w) => w.scene)
    expect(shown.every((w) => w.checkpoint !== undefined && w.scene!.of === times.seconds)).toBe(true)
    expect(shown.length).toBeGreaterThan(times.seconds * TICK_HZ - 3)
    expect(breachView(held.act, []).way?.scene).toBeNull()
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
    let act = armed()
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
    let act = armed()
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
    const out = armed()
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
