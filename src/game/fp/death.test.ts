/**
 * Regression (2026-12-17, the first stranger's night, deaths 1 to 6): a death reloaded the save on
 * the same tick, so the last thing seen was the frame before the hit; a compy leaping from about
 * three metres was below the bottom of the frame, and nobody saw what killed them. R80: the last
 * sight is held, then one red beat, then the restart. R143 (2026-12-19): nothing but the player's hand moves the
 * eye; the beat no longer throws the eye back and turns it to the killer, nor turns the waking to the door.
 */
import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView, HudView } from '../../contract/view.ts'
import { WAKE } from '../../core/data/breach.ts'
import { NIGHT_PRINT, WAKE_LINES, WAKE_READ } from '../../core/data/look.ts'
import { createDeathBeat, createLastHearing, wakeLine, type Hearing } from './death.ts'

const entity = (key: string, asset: EntityView['asset'], x: number, z: number, clip: EntityView['clip']): EntityView =>
  ({ key, asset, at: { x, y: 0, z }, facing: 0, clip, clipTime: 0.2, scale: 1, length: null, tint: 'none' })

// You walk north (yaw 0 faces -z), eye level; a compy lands at you 2.2 m ahead and a little right,
// another feeds further off, and a lamp post stands nearer than both.
const compy = entity('actor:3', 'animal.compy', 0.5, -2.2, 'leap')
const view = (reloads: number, entities: readonly EntityView[]): FirstPersonView => ({
  camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: 0, pitch: 0, fovDegrees: NIGHT_PRINT.fovDegrees, walked: 0, hitSecondsAgo: null },
  entities,
  lamps: [],
  lighting: 'breachNight',
  rain: false,
  hud: { reloads, prompt: null, hold: null, caption: null, map: null, detail: [] } as unknown as HudView,
  sounds: [],
  moments: [],
  glints: [],
  opening: null,
})
const before = view(0, [entity('lamp:1', 'prop.lamp', 0.5, -1, 'on'), entity('actor:9', 'animal.compy', -5, -6, 'eat'), compy, entity('held:hands', 'fp.hands', 0, 0, 'idle')])
const restart = view(1, [entity('held:hands', 'fp.hands', 0, 0, 'idle')])

describe('R80: you see what kills you', () => {
  it('a death holds the last sight still as you saw it, then a red beat on the restart, then the restart alone', () => {
    const beat = createDeathBeat()
    expect(beat.frame(before, 1 / 30)).toEqual({ view: before, red: 0, beat: false, line: null, woke: false })
    const first = beat.frame(restart, 1 / 30)
    expect(first.beat).toBe(true)
    expect(first.view.entities.map((e) => e.key)).toContain('actor:3')
    let frame = first
    for (let t = 0; t < 0.5; t += 1 / 30) {
      frame = beat.frame(restart, 1 / 30)
      // R143: the eye stays where it was, at your own aim, through the whole beat.
      expect(frame.view.camera).toMatchObject({ at: before.camera.at, yaw: before.camera.yaw, pitch: before.camera.pitch })
    }
    // The leap runs on.
    expect(frame.view.entities.find((e) => e.key === 'actor:3')!.clipTime).toBeGreaterThan(compy.clipTime + 0.4)
    while (frame.beat) frame = beat.frame(restart, 1 / 30)
    expect(frame.view).toBe(restart)
    // The rules hold your input for as long (WAKE): the screen's beat is theirs.
    const timed = createDeathBeat()
    timed.frame(before, 1 / 30)
    let frames = 1
    while (timed.frame(restart, 1 / 30).beat) frames++
    expect(frames / 30).toBeCloseTo(WAKE.holdSeconds, 1)
    expect(frame.red).toBeGreaterThan(0.9)
    // R385: wholly dark for a while first, so that nothing of what he wakes to is seen under his death.
    for (let t = 0; t < WAKE.darkSeconds - 2 / 30; t += 1 / 30) expect((frame = beat.frame(restart, 1 / 30)).red).toBe(1)
    for (let t = 0; t < WAKE.redSeconds + 3 / 30; t += 1 / 30) frame = beat.frame(restart, 1 / 30)
    expect(frame).toMatchObject({ view: restart, red: 0, beat: false })
  })

  // R119 (2026-12-18): stranger A died twice with "no screen, no word" and read the door plaza as the page starting again.
  // Round fourteen (stranger J, twice: "back at the bunker door, every relay red, with no word on screen"): the line stood
  // through the red beat alone, WAKE.redSeconds, two frames at four a second. It stands until it has been read.
  it('one line of at most six words says where you wake, from the red beat until you have moved two seconds and four have passed', () => {
    const beat = createDeathBeat()
    beat.frame(before, 0)
    const woke = { ...restart, hud: { ...restart.hud, caption: 'You died. Reloading at the last station.' } }
    const lines = [beat.frame(woke, 0), beat.frame(restart, WAKE.holdSeconds - 0.01), beat.frame(restart, 0.02)]
    expect(lines.map((f) => [f.red > 0, f.line])).toEqual([[false, null], [false, null], [true, WAKE_LINES.station]])
    // Standing still, the line stays past the red beat and past four seconds.
    const still = (n: number) => Array.from({ length: n }, () => beat.frame(restart, 0.25))
    expect(still(12).every((f) => f.line === WAKE_LINES.station && f.woke)).toBe(true)
    // Moving: two seconds of it end the line (four have passed).
    const walk = (n: number, from: number) => Array.from({ length: n }, (_, i) => beat.frame({ ...restart, camera: { ...restart.camera, at: { ...restart.camera.at, x: from + 0.3 * (i + 1) } } }, 0.25))
    const walking = walk(8, 0)
    expect(walking.slice(0, 7).every((f) => f.line === WAKE_LINES.station)).toBe(true)
    expect(walking[7]).toMatchObject({ line: null, woke: false })
    // Walking from the first frame, the line still stands four seconds.
    const again = createDeathBeat()
    again.frame(before, 0)
    again.frame(woke, 0)
    // The first red frame shows it, and the frames after it, a quarter second each, until four seconds are up.
    expect(again.frame(restart, WAKE.holdSeconds).line).toBe(WAKE_LINES.station)
    let shown = 1
    for (let i = 0; i < 40; i++) if (again.frame({ ...restart, camera: { ...restart.camera, at: { ...restart.camera.at, x: 0.3 * (i + 1) } } }, 0.25).line !== null) shown++
    expect(shown * 0.25).toBeCloseTo(WAKE_READ.seconds, 5)
    expect(wakeLine('You died. Back outside the bunker door.')).toBe(WAKE_LINES.door)
    for (const line of Object.values(WAKE_LINES)) expect(line.split(' ').length).toBeLessThanOrEqual(6)
  })

  // Look round twenty (stranger O: "NOBODY LEFT. THE NIGHT BEGINS AGAIN" stood 30 s and more while he aimed and did not walk).
  it('a line goes by WAKE_READ.mostSeconds though the player never walks', () => {
    const beat = createDeathBeat()
    beat.frame(before, 0)
    beat.frame({ ...restart, again: true as const }, 0)
    let shown = 0
    for (let i = 0; i < 200; i++) if (beat.frame({ ...restart, again: true as const }, i === 0 ? WAKE.holdSeconds : 0.25).line !== null) shown++
    expect(shown * 0.25).toBeCloseTo(WAKE_READ.mostSeconds, 5)
  })

  // Round fourteen (stranger J: "the game reset itself"): a night begun again says so, not "you wake at the door".
  it('a night begun again says the night begins again, and keeps no lost man in the row', () => {
    const beat = createDeathBeat()
    beat.frame(before, 0)
    const whole = { ...restart, again: true as const }
    beat.frame({ ...whole, hud: { ...restart.hud, caption: 'You died. Back outside the bunker door.' } }, 0)
    beat.frame(whole, WAKE.holdSeconds)
    const f = beat.frame(whole, 0.25)
    expect(f.line).toBe(WAKE_LINES.again)
    expect(f.woke).toBe(false)
  })

  // Round ten (gameplay's 07:50Z ask): the tunnel's catch cut straight to red at the grab, so it read as the scene restarting, not as being caught.
  it('the tunnel\'s catch holds the raptor\'s lunge as the last sight, then the red beat says where you start again', () => {
    const raptor = entity('opening:raptor', 'animal.velociraptor', -1.5, 2, 'leap')
    const opening = (caught: number) => ({ beat: 'tunnel', doorShut: null, caught, mapRaised: false, moments: [] }) as const
    const running = { ...view(0, [raptor]), opening: opening(0) }
    const grab = { ...view(0, []), opening: opening(1) }
    const beat = createDeathBeat()
    beat.frame(running, 1 / 30)
    const held = beat.frame(grab, 1 / 30)
    expect(held.beat).toBe(true)
    expect(held.view.entities.some((e) => e.key === 'opening:raptor')).toBe(true)
    let frame = held
    for (let t = 0; t < 0.4; t += 1 / 30) frame = beat.frame({ ...grab, opening: opening(0.5) }, 1 / 30)
    expect(frame.view.camera.yaw).toBe(running.camera.yaw)
    while (frame.beat) frame = beat.frame({ ...grab, opening: opening(0) }, 1 / 30)
    expect(frame.red).toBeGreaterThan(0.9)
    expect(frame.line).toBe(WAKE_LINES.caught)
  })

  // R446: at the shutters he is thrown as in any other death, and it begins again with no word on it.
  it('one who is killed at the shutters is thrown as anywhere else, and nothing is written over what follows', () => {
    const opening = (caught: number) => ({ beat: 'dome', doorShut: null, caught, unsaid: true, mapRaised: false, moments: [] }) as const
    const stands = { ...view(0, [entity('opening:breaker', 'animal.apex', 0, 3, 'attack')]), opening: opening(0) }
    const taken: NonNullable<FirstPersonView['taken']> = { by: 'opening:breaker', way: 'great', head: { x: 0, y: 0, z: 1.2 }, toFeet: 0, stands: 0 }
    const beat = createDeathBeat()
    beat.frame(stands, 1 / 30)
    beat.frame({ ...view(0, []), opening: opening(1), taken }, 1 / 30)
    const after = { ...view(0, []), opening: opening(0.5) }
    let frame = beat.frame(after, 1 / 30), low = Infinity, lines = 0
    for (let t = 0; t < 6; t += 1 / 30) { frame = beat.frame(after, 1 / 30); if (frame.beat) low = Math.min(low, frame.view.camera.at.y); if (frame.line !== null) lines++ }
    expect(low).toBeLessThan(stands.camera.at.y - 0.8)
    expect(frame.beat).toBe(false)
    expect(lines).toBe(0)
  })

  // R143 (2026-12-19): the waking used to look at the door or station you woke at, then turn to your aim (WAKE_TURN), and a
  // night begun again held on the bunker door swinging shut; the view is yours from the restart's first frame.
  it('the waking gives the view back as the rules have it, at once, a night begun again too', () => {
    for (const again of [undefined, true] as const) {
      const woke = { ...restart, camera: { ...restart.camera, yaw: 2 }, ...(again ? { again } : {}) }
      const beat = createDeathBeat()
      beat.frame(before, 0)
      beat.frame(woke, 0)
      const back = beat.frame(woke, WAKE.holdSeconds)
      expect(back.beat).toBe(false)
      expect(back.view).toBe(woke)
    }
  })
})

// Regression (2026-12-26, playtest far-7's first death: "the picture of my last second stays frozen 1.5 s with the hall's sounds under it").
describe('R385: he hears where he died until it is dark, and then where he wakes', () => {
  type Scene = { readonly where: string; readonly animals: readonly string[] }
  const cue = (sound: 'player.thrown' | 'player.die' | 'player.wake' | 'animal.sniff' | 'hall.warm' | 'step.walk', upon?: true) => ({ sound, at: null, volume: 1, ...(upon ? { upon } : {}) }) as const
  const path: Hearing<Scene, string> = { cues: [cue('step.walk')], listener: 'path', scene: { where: 'path', animals: ['raptor'] } }
  const hall: Hearing<Scene, string> = { cues: [cue('hall.warm')], listener: 'hall', scene: { where: 'hall', animals: [] } }
  const taken = { by: 'actor:3', way: 'pack', head: { x: 0, y: 0, z: 1 }, toFeet: 0, stands: 0 } as const

  it('nothing of the place he wakes in is heard before the dark is over', () => {
    const hears = createLastHearing<Scene, string>((s) => ({ ...s, animals: [] }))
    expect(hears(before, path, 0.02)).toBe(path)
    const dies = hears({ ...restart, taken }, { ...hall, cues: [cue('player.thrown'), cue('animal.sniff', true), cue('player.die'), cue('player.wake'), cue('hall.warm')] }, 0.02)
    expect(dies.scene).toEqual({ where: 'path', animals: [] })
    expect(dies.listener).toBe('path')
    expect(dies.cues.map((c) => c.sound)).toEqual(['player.thrown', 'animal.sniff', 'player.die', 'player.wake'])
    let t = 0
    for (; t < WAKE.holdSeconds + WAKE.darkSeconds - 0.03; t += 0.02) {
      const now = hears(restart, hall, 0.02)
      expect([now.scene.where, now.cues.length]).toEqual(['path', 0])
    }
    hears(restart, hall, 0.02)
    expect(hears(restart, hall, 0.02)).toBe(hall)
  })
})
