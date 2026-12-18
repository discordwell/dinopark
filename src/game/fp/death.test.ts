/**
 * Regression (2026-12-17, the first stranger's night, deaths 1 to 6): a death reloaded the save on
 * the same tick, so the last thing seen was the frame before the hit; a compy leaping from about
 * three metres was below the bottom of the frame, and nobody saw what killed them. R80: the last
 * sight is held, turned to the animal that hit you, then one red beat, then the restart.
 */
import { describe, expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView, FirstPersonView, HudView } from '../../contract/view.ts'
import { WAKE } from '../../core/data/breach.ts'
import { DEATH_BEAT, NIGHT_PRINT, WAKE_LINES, WAKE_READ, WAKE_TURN } from '../../core/data/look.ts'
import { aimAt, createDeathBeat, killerOf, thrownTo, wakeLine } from './death.ts'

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

/** Degrees below (negative) or above the frame's centre line that the middle of `e` lies, seen with `pitch`. */
const offCentre = (pitch: number, e: EntityView) => {
  const d = Math.hypot(e.at.x, e.at.z)
  const middle = assetSpec(e.asset).size[1] * DEATH_BEAT.aimHeight
  return (Math.atan2(middle - 1.65, d) - pitch) * (180 / Math.PI)
}

describe('R80: you see what kills you', () => {
  it('the compy landing at 2.2 m was below the level frame, and the beat puts it at the centre', () => {
    const half = NIGHT_PRINT.fovDegrees / 2
    // The bug: at eye height the compy's whole body is below the bottom of the frame.
    expect(offCentre(0, { ...compy, scale: 1 })).toBeLessThan(-half)
    expect(killerOf(before)?.key).toBe('actor:3')
    // The stand scene's charge (2026-12-17): compies crouched at your feet were taken for the killer of a triceratops' charge.
    const crouched = entity('actor:6', 'animal.compy', 0.2, -0.1, 'attack')
    const charging = entity('actor:1', 'animal.triceratops', 0, -2.1, 'charge')
    expect(killerOf({ ...before, entities: [crouched, charging] })?.key).toBe('actor:1')
    const aim = aimAt(before.camera.at, compy)
    expect(Math.abs(offCentre(aim.pitch, compy))).toBeLessThan(0.01)
  })

  // Round four's replay: the killer was guessed from clips; the rules now name it (the hit's `by`).
  it('the beat turns to the animal the rules name, though another is surer by its clip', () => {
    const feeding = entity('actor:9', 'animal.compy', -5, -6, 'eat')
    expect(killerOf(before, 'actor:9')).toEqual(feeding)
    expect(killerOf(before, 'actor:77')?.key).toBe('actor:3')
    const beat = createDeathBeat()
    beat.frame(before, 1 / 30)
    let frame = beat.frame({ ...restart, killedBy: 'actor:9' }, 1 / 30)
    for (let t = 0; t < DEATH_BEAT.turnSeconds + 0.1; t += 1 / 30) frame = beat.frame(restart, 1 / 30)
    expect(frame.view.camera.yaw).toBeCloseTo(aimAt(thrownTo(before, feeding), feeding).yaw, 5)
  })

  // The charge at arm's length (2026-12-17, the stand scene): the turn to a triceratops 1 m off was a grey wall.
  it('the eye is thrown back until a large animal fits the frame, and stays where it is for a small one', () => {
    const tri = entity('actor:5', 'animal.triceratops', 0, -1, 'charge')
    const to = thrownTo(before, tri)
    const d = Math.hypot(to.x - tri.at.x, to.z - tri.at.z)
    const height = assetSpec('animal.triceratops').size[1]
    // Its whole height inside the frame's.
    expect(2 * Math.atan(height / 2 / d) * (180 / Math.PI)).toBeLessThan(NIGHT_PRINT.fovDegrees)
    expect(thrownTo(before, compy)).toEqual(before.camera.at)
  })

  it('a death holds the last sight turned to the killer, then a red beat on the restart, then the restart alone', () => {
    const beat = createDeathBeat()
    expect(beat.frame(before, 1 / 30)).toEqual({ view: before, red: 0, beat: false, line: null, woke: false })
    const first = beat.frame(restart, 1 / 30)
    expect(first.beat).toBe(true)
    expect(first.view.entities.map((e) => e.key)).toContain('actor:3')
    expect(first.view.entities.some((e) => e.key.startsWith('held:'))).toBe(false)
    let frame = first
    for (let t = 0; t < DEATH_BEAT.turnSeconds + 0.1; t += 1 / 30) frame = beat.frame(restart, 1 / 30)
    const aim = aimAt(before.camera.at, compy)
    expect(frame.view.camera.pitch).toBeCloseTo(aim.pitch, 5)
    expect(frame.view.camera.yaw).toBeCloseTo(aim.yaw, 5)
    // The leap runs on, so it lands in view.
    expect(frame.view.entities.find((e) => e.key === 'actor:3')!.clipTime).toBeGreaterThan(compy.clipTime + DEATH_BEAT.turnSeconds)
    while (frame.beat) frame = beat.frame(restart, 1 / 30)
    expect(frame.view).toBe(restart)
    // The rules hold your input for as long (WAKE): the screen's beat is theirs.
    const timed = createDeathBeat()
    timed.frame(before, 1 / 30)
    let frames = 1
    while (timed.frame(restart, 1 / 30).beat) frames++
    expect(frames / 30).toBeCloseTo(WAKE.holdSeconds, 1)
    expect(frame.red).toBeGreaterThan(0.9)
    for (let t = 0; t < WAKE.redSeconds; t += 1 / 30) frame = beat.frame(restart, 1 / 30)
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
    expect(still(24).every((f) => f.line === WAKE_LINES.station && f.woke)).toBe(true)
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
    for (let t = 0; t < DEATH_BEAT.turnSeconds + 0.1; t += 1 / 30) frame = beat.frame({ ...grab, opening: opening(0.5) }, 1 / 30)
    expect(frame.view.camera.yaw).toBeCloseTo(aimAt(running.camera.at, raptor).yaw, 5)
    while (frame.beat) frame = beat.frame({ ...grab, opening: opening(0) }, 1 / 30)
    expect(frame.red).toBeGreaterThan(0.9)
    expect(frame.line).toBe(WAKE_LINES.caught)
  })

  // Stranger H (breach-h finding 9): "red screen then a new place"; the save's yaw left the bunker door straight behind
  // the waking eye on all four nights (tools/look/follow.ts, round twelve). The first second of waking looks at it.
  it('the waking looks at what you woke at, then turns to your own aim within the first second', () => {
    const door = { x: 0, y: 1.5, z: 12 }
    const woke = { ...restart, wakeAt: door }
    const beat = createDeathBeat()
    beat.frame(before, 0)
    beat.frame(woke, 0)
    const back = beat.frame(woke, WAKE.holdSeconds)
    expect(back.beat).toBe(false)
    expect(Math.abs(Math.atan2(Math.sin(back.view.camera.yaw - Math.PI), Math.cos(back.view.camera.yaw - Math.PI)))).toBeLessThan(1e-6)
    expect(back.view.camera.pitch).toBeCloseTo(Math.atan2(1.5 - 1.65, 12), 5)
    // Half way through the turn, half way round (the short way), then your own aim.
    const turning = beat.frame(woke, WAKE_TURN.holdSeconds + WAKE_TURN.turnSeconds / 2)
    expect(Math.abs(turning.view.camera.yaw)).toBeCloseTo(Math.PI / 2, 5)
    expect(beat.frame(woke, WAKE_TURN.turnSeconds / 2).view).toBe(woke)
    expect(WAKE_TURN.holdSeconds + WAKE_TURN.turnSeconds).toBeLessThanOrEqual(1)
  })

  // R129 (2): with nobody left, going down loses the night and it begins again at the door, whole. It must read as again,
  // not as a fault: the eye holds on the bunker door while it swings shut behind you, as it did in the opening.
  it('a night begun again holds on the bunker door as it swings shut, and only then gives the view back', () => {
    const row = (member: number, state: string) => ({ member, name: `M${member}`, state })
    const door = entity('opening:door', 'opening.door', 0, 12, 'closed')
    const last = { ...before, hud: { ...before.hud, detail: [row(0, 'dead'), row(1, 'dead')] } } as unknown as FirstPersonView
    const whole = { ...restart, entities: [...restart.entities, { ...door, clipTime: 3 }], wakeAt: { x: 0, y: 1.5, z: 12 }, again: true, hud: { ...restart.hud, detail: [row(0, 'withYou'), row(1, 'withYou')] } } as unknown as FirstPersonView
    const beat = createDeathBeat()
    beat.frame(last, 0)
    beat.frame(whole, 0)
    const shut = (f: { view: FirstPersonView }) => f.view.entities.find((e) => e.key === 'opening:door')!.clipTime
    const opened = beat.frame(whole, WAKE.holdSeconds)
    expect(shut(opened)).toBe(0)
    const half = beat.frame(whole, WAKE_TURN.againSeconds / 2)
    expect(shut(half)).toBeCloseTo(0.5, 5)
    expect(Math.abs(Math.sin(half.view.camera.yaw - Math.PI))).toBeLessThan(1e-6)
    expect(shut(beat.frame(whole, WAKE_TURN.againSeconds / 2))).toBe(1)
    const done = beat.frame(whole, WAKE_TURN.turnSeconds)
    expect(done.view).toBe(whole)
    // A plain waking at the door, though a reload brings back the men who fell since the save, does not swing it.
    const plain = createDeathBeat()
    const woke = { ...whole, again: undefined }
    plain.frame(last, 0)
    plain.frame(woke, 0)
    expect(shut(plain.frame(woke, WAKE.holdSeconds + 0.1))).toBe(3)
  })
})
