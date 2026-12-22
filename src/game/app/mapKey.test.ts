/**
 * Regression (lane/mapfix, the coordinator's frames of 2026-12-20 01:37Z on the live door's `&way=map`: "pressed M ... the
 * pistol lowered out of the frame and no paper appeared ... pressing M again changed nothing I could see"): 08 section 2.2
 * and R186 (1) have M raise the map and M lower it, and the keys held it up only while M was down, so a person who pressed
 * M and let go saw it fall again before they could look. Played through the session as the page plays it: keys pressed and
 * let go between ticks, the rules stepped, the view drawn from what they leave.
 */
import { describe, expect, it } from 'vitest'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../../core/acts/breach.ts'
import { withWay } from '../../core/breach/mapNight.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { nightOf } from '../../core/frontback/night.ts'
import { nextOpeningInput } from '../../core/scripted/breachBot.ts'
import { atTheDoor } from '../../core/testing/cut.ts'
import { referencePark } from '../../core/testing/referenceParks.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { saidOf } from '../../core/view/said.ts'
import { lineLow } from '../fp/hud.ts'
import { createSession, type Session } from './session.ts'

/** The night at the door on compact with the opening over, `way` chosen or not. */
function outOfTheTunnel(way: 'map' | undefined): BreachAct {
  const found = referencePark('compact')
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), way)
  for (let i = 0; act.breach.opening !== null; i++) {
    if (i > 3000) throw new Error('the opening did not end')
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return act
}

const breach = (session: Session): BreachAct => {
  if (session.game.act !== 'breach') throw new Error(`left the breach for ${session.game.act}`)
  return session.game
}
const ticks = (session: Session, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * TICK_HZ); i++) session.tick()
}
/** A press of M and its release, both between two ticks (a tap on a slow frame). */
const tap = (session: Session) => {
  session.input.press('KeyM', false)
  session.input.release('KeyM')
}
const held = (session: Session) => breachView(breach(session), []).entities.filter((e) => e.key.startsWith('held:')).map((e) => e.key)

describe('the map key under the map night', () => {
  const start = outOfTheTunnel('map')

  it('a press raises the map and it stays up after the key is let go; the next press lowers it and the gun comes back', () => {
    const session = createSession(start)
    ticks(session, 1 / TICK_HZ)
    expect(held(session)).not.toContain('held:map')
    tap(session)
    ticks(session, 3)
    expect(breach(session).breach.map?.raisedSeconds).toBeGreaterThan(2.9)
    expect(held(session)).toEqual(['held:map'])
    tap(session)
    ticks(session, 1 / TICK_HZ)
    expect(breach(session).breach.map?.raisedSeconds).toBe(0)
    expect(held(session)).not.toContain('held:map')
    expect(held(session).some((k) => k === 'held:pistol' || k === 'held:rifle')).toBe(true)
  })

  // Regression (R206, ruling M, the coordinating session's of 2026-12-21; night-step-31 to -33): out of the checkpoint's
  // scene the paper it handed up was the rules' first raise, so "Press M to bring up the map." stood on screen with the map
  // up and the first press lowered it. Now control comes back with the map down, the line asks for M, and M raises it.
  it('out of the door the map is down and the lesson asks for M; the first press raises it, and the key line goes', () => {
    const session = createSession(start)
    ticks(session, 1)
    expect(held(session)).not.toContain('held:map')
    expect(breach(session).breach.map?.raisedSeconds).toBe(0)
    const before = breachView(breach(session), []).hud.map!.way!
    expect([before.pressM, before.lesson]).toEqual([true, false])
    tap(session)
    ticks(session, 1 / TICK_HZ)
    expect(breach(session).breach.map?.raisedSeconds).toBeGreaterThan(0)
    const after = breachView(breach(session), []).hud.map!.way!
    expect([after.pressM, after.lesson]).toEqual([false, true])
    ticks(session, 1)
    expect(held(session)).toEqual(['held:map'])
    tap(session)
    ticks(session, 1)
    expect(breachView(breach(session), []).hud.map!.way!.pressM).toBe(false)
  })

  // R206 (ruling M), the picture's half: the paper the scene put in the hands is seen going down as control comes back,
  // and the key's line waits until it is down (on its first frames going down it is all but up, look-shots base/435).
  it("as control comes back the scene's paper goes down, and the key's line waits until it is down", () => {
    const session = createSession(start)
    const paper = () => breachView(breach(session), []).entities.find((e) => e.key === 'held:map:down')
    const asks = () => breachView(breach(session), []).hud.map!.way!.pressM
    ticks(session, 1 / TICK_HZ)
    const first = paper()?.clipTime ?? null
    expect(first).not.toBeNull()
    expect(asks()).toBe(false)
    ticks(session, 0.2)
    expect(paper()?.clipTime ?? Infinity).toBeLessThan(first!)
    expect(asks()).toBe(false)
    ticks(session, 0.4)
    expect(paper()).toBeUndefined()
    expect(asks()).toBe(true)
  })

  // Actors round twenty-one (Addendum 33 items 9 and 11, held as an `it.fails` on lane/actors): the first press after the
  // checkpoint's scene, at any moment, is seen to do something. R206 (ruling M): it raises the map, as the lesson's key line says.
  it("the first press after the checkpoint's scene, at any moment, is seen to do something: it raises the map", () => {
    // From the tick after the door's: on the door's own tick the picture still shows the scene's paper (mapRaisedFor).
    for (const after of [1 / TICK_HZ, 0.5, 1, 2, 2.9, 3.5]) {
      const session = createSession(start)
      ticks(session, after)
      expect(held(session).includes('held:map'), `${after} s after the scene, before the press`).toBe(false)
      tap(session)
      ticks(session, 0.2)
      expect(held(session).includes('held:map'), `${after} s after the scene`).toBe(true)
    }
  })

  it('a key held down across many ticks, its repeats included, is one press', () => {
    const session = createSession(start)
    ticks(session, 1 / TICK_HZ)
    session.input.press('KeyM', false)
    for (let i = 0; i < TICK_HZ; i++) {
      session.input.press('KeyM', true)
      session.tick()
    }
    session.input.release('KeyM')
    ticks(session, 1)
    expect(breach(session).breach.map?.raisedSeconds).toBeGreaterThan(1.9)
  })

  it("today's night keeps the hold: let go, the map is down", () => {
    const session = createSession(outOfTheTunnel(undefined))
    session.input.press('KeyM', false)
    ticks(session, 1)
    expect(breach(session).breach.map?.raisedSeconds).toBeGreaterThan(0.9)
    session.input.release('KeyM')
    ticks(session, 1 / TICK_HZ)
    expect(breach(session).breach.map?.raisedSeconds).toBe(0)
  })

  // Regression (R225, the coordinating session's, 2026-12-22; night-step-52's 068.jpg, night-step-51's 113.jpg): the
  // character's line about the sensors stood low in the middle, over the raised map and the sensors it names, for as long
  // as it lasted ("I held the map up nearly seven seconds and the box did not go").
  it("stands the character's line about the sensors above the map while the map is up, and low while it is down", () => {
    const toGate = { ...start, breach: { ...start.breach, actors: start.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
    const session = createSession(toGate)
    // The lesson's raise is over before he comes to the gate.
    tap(session)
    ticks(session, 2)
    tap(session)
    ticks(session, 1)
    const there = createSession({ ...breach(session), breach: { ...breach(session).breach, player: { ...breach(session).breach.player, at: start.level.way!.town.at, inside: null, underground: null } } })
    const low = () => {
      const view = breachView(breach(there), [])
      expect(saidOf(view.way).map((l) => l.by)).toEqual(['you'])
      return lineLow(view, view.hud.map?.way?.lesson === true, true)
    }
    ticks(there, 1)
    expect(low()).toBe(true)
    tap(there)
    for (let i = 0; i < 3 * TICK_HZ; i++) {
      there.tick()
      expect(low(), `${i + 1} ticks after M`).toBe(false)
    }
    tap(there)
    ticks(there, 1)
    expect(low()).toBe(true)
  })
})
