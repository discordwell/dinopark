/**
 * The HUD's facts (hud.ts), from the first stranger's night (2026-12-17): the red edge never said where
 * (F18), and the six faces first showed after a death, tied to it, though none had been lost (F19, R80).
 */
import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView, HudView } from '../../contract/view.ts'
import { memberId } from '../../core/ids.ts'
import { BREACH_HUD, WITNESS } from '../../core/data/look.ts'
import { bearingOf, createBoard, createMarks, tellBearing } from './hud.ts'

type Row = HudView['detail'][number]
const row = (member: number, state: Row['state']): Row => ({ member: memberId(member), name: `M${member}`, state })
const headline = (x: number, z: number): EntityView =>
  ({ key: 'headline', asset: 'animal.apex', at: { x, y: 0, z }, facing: 0, clip: 'walk', clipTime: 0, scale: 1, length: null, tint: 'none' })
const view = (detail: readonly Row[], more: Partial<FirstPersonView> = {}, hud: Partial<HudView> = {}): FirstPersonView => ({
  camera: { at: { x: 0, y: 1.65, z: 0 }, yaw: 0, pitch: 0, fovDegrees: 52, walked: 0, hitSecondsAgo: null },
  entities: [],
  lamps: [],
  lighting: 'breachNight',
  rain: false,
  hud: { detail, rounds: 0, roundsMax: 0, flares: 0, reloads: 0, ...hud } as unknown as HudView,
  sounds: [],
  moments: [],
  glints: [],
  opening: null,
  ...more,
})

describe('the HUD says where and only what was lost', () => {
  it('the red tell is on the side the headline is: ahead, right, behind, left', () => {
    // Yaw 0 faces -z; +x is to the right.
    const at = (x: number, z: number) => bearingOf(view([], { entities: [headline(x, z)] }), 'headline')
    expect(at(0, -10)).toBeCloseTo(0)
    expect(at(10, 0)).toBeCloseTo(90)
    expect(at(0, 10)).toBeCloseTo(180)
    expect(at(-10, 0)).toBeCloseTo(270)
    expect(bearingOf(view([]), 'headline')).toBeNull()
  })

  // The second stranger's finding 9: a red edge for two minutes, twice, with nothing in a full turn.
  it('the red tell shows only while the hunting headline is near enough to turn and find', () => {
    const near = (x: number, z: number, headlineNear = true) => tellBearing(view([], { entities: [headline(x, z)] }, { headlineNear }))
    expect(near(0, -20)).toBeCloseTo(0)
    expect(near(0, -(BREACH_HUD.tellMetres + 30))).toBeNull()
    expect(near(0, -20, false)).toBeNull()
  })

  // Both strangers of round seven: the raptor pack was never on screen until one was in the air at their face.
  it('the red edge shows a raptor coming for you from out of the frame, on its side, and not one ahead or only looking', () => {
    const raptor = (x: number, z: number): EntityView => ({ ...headline(x, z), key: 'actor:4', asset: 'animal.velociraptor' })
    const tell = (x: number, z: number, kind: 'marked' | 'look' = 'marked') =>
      tellBearing(view([], { entities: [raptor(x, z)], glints: [{ key: 'actor:4', kind }] }, { headlineNear: false }))
    expect(tell(15, 0)).toBeCloseTo(90)
    expect(tell(0, 15)).toBeCloseTo(180)
    // Ahead you see its eyes; only looking, it is no tell; too far, none.
    expect(tell(0, -15)).toBeNull()
    expect(tell(15, 0, 'look')).toBeNull()
    expect(tell(BREACH_HUD.tellMetres + 5, 0)).toBeNull()
  })

  it('the faces show when a member is lost, that one marked, and not for a hit on you', () => {
    const marks = createMarks()
    const all = [row(0, 'withYou'), row(1, 'withYou')]
    expect(marks.frame(view(all), 0.1).members).toBe(false)
    // You are hit and reload: nobody lost.
    expect(marks.frame(view(all, {}, { reloads: 1 }), 0.1).members).toBe(false)
    const lost = marks.frame(view([row(0, 'dead'), row(1, 'withYou')]), 0.1)
    expect(lost.members).toBe(true)
    expect([...lost.changed]).toEqual([0])
  })

  // R116, round ten: both strangers of the morning read the row as their lives, and one never saw a member
  // take a hit (it fell between two frames at 6 fps). The lives are there to look at, and the spend is a moment.
  it('the lives show while the map is up; one spent keeps his living face while the eye is on him, then is crossed', () => {
    const marks = createMarks()
    const all = [row(0, 'withYou'), row(1, 'withYou')]
    const map = { entities: [{ ...headline(0, 0), key: 'held:map', asset: 'fp.map' } as EntityView] }
    expect(marks.frame(view(all), 0.1).members).toBe(false)
    expect(marks.frame(view(all, map), 0.1).members).toBe(true)
    expect(marks.frame(view(all), 0.1).members).toBe(false)
    const spent = [row(0, 'dead'), row(1, 'withYou')]
    // His fall is in view (his scene).
    const now = marks.frame(view(spent, { entities: [{ ...headline(0, -2), key: 'member:0', asset: 'person.detail' } as EntityView] }), 0.1)
    expect(now.members).toBe(true)
    expect([...now.changed]).toEqual([0])
    expect([...now.untold]).toEqual([0])
    const turnedBack = marks.frame(view(spent), WITNESS.holdUntilSeconds)
    expect(turnedBack.untold.size).toBe(0)
    expect([...turnedBack.changed]).toEqual([0])
    expect(marks.frame(view(spent), BREACH_HUD.detailSeconds).members).toBe(false)
  })

  // The coordinator, round two: at the grab the row read as three men lost at once. R129 (6): the view's rows cross
  // each one out as the opening takes him (src/core/view/cuts.test.ts); the row shows at each, that one marked.
  it('the row shows each one the opening takes as it takes him, that one marked, the claw\'s man first', () => {
    const marks = createMarks()
    const opening = { beat: 'dome', doorShut: null, caught: 0, mapRaised: false, moments: [] } as unknown as FirstPersonView['opening']
    const at = (crossed: readonly number[]) => view([0, 1, 2, 3].map((m) => row(m, crossed.includes(m) ? 'culled' : 'withYou')), { opening })
    expect(marks.frame(at([]), 0.1).members).toBe(false)
    const grab = marks.frame(at([2]), 0.1)
    expect(grab.members).toBe(true)
    expect([...grab.changed]).toEqual([2])
    expect(grab.untold.size).toBe(0)
    expect([...marks.frame(at([2, 0]), 1).changed]).toEqual([0])
    const last = marks.frame(at([2, 0, 3]), 1)
    expect([...last.changed]).toEqual([3])
    expect(last.members).toBe(true)
  })

  // R129 (1), (2): a death costs a man, crossed as the view comes back; with nobody left the night begins again at
  // the door, whole, and the row shows whole: again, not a fault.
  it('a man lost when you go down is crossed at once; a night begun again shows the row whole', () => {
    const marks = createMarks()
    const one = [row(0, 'dead'), row(1, 'withYou')]
    marks.frame(view([row(0, 'withYou'), row(1, 'withYou')]), 0.1)
    // Round fourteen: his body lay in view where the player woke (at the station he waited at), and the row drew him
    // living for WITNESS.holdUntilSeconds, "1/6 ALIVE" over a waking that had cost him (tools/look/wake.ts at 4 fps).
    const body = { ...headline(2, -3), key: 'member:0', asset: 'person.guard' } as unknown as EntityView
    const lost = marks.frame(view(one, { entities: [body] }, { reloads: 1 }), 0.1)
    expect([...lost.changed]).toEqual([0])
    expect(lost.untold.size).toBe(0)
    marks.frame(view([row(0, 'dead'), row(1, 'dead')], {}, { reloads: 2 }), BREACH_HUD.detailSeconds)
    const again = marks.frame(view([row(0, 'withYou'), row(1, 'withYou')], {}, { reloads: 3 }), BREACH_HUD.detailSeconds)
    expect(again).toMatchObject({ members: true, again: true })
    expect(again.changed.size).toBe(0)
    expect(marks.frame(view([row(0, 'withYou'), row(1, 'withYou')]), BREACH_HUD.detailSeconds)).toMatchObject({ members: false, again: false })
  })

  // Round fourteen (stranger J: "every one of my six deaths came with the row already at 0/6 ... no face was left to cross
  // out"; the cost showed for BREACH_HUD.detailSeconds whatever the line said). The row stands, the lost man marked, as
  // long as the waking's line does (WAKE_READ, death.ts), and fades when it goes.
  it('the man a waking cost stays marked as long as the waking line stands', () => {
    const marks = createMarks()
    marks.frame(view([row(0, 'withYou'), row(1, 'withYou')]), 0.1)
    marks.frame(view([row(0, 'dead'), row(1, 'withYou')], {}, { reloads: 1 }), 0.1, true)
    const one = [row(0, 'dead'), row(1, 'withYou')]
    for (let t = 0; t < 3 * BREACH_HUD.detailSeconds; t += 0.25) expect(marks.frame(view(one, {}, { reloads: 1 }), 0.25, true)).toMatchObject({ members: true, changed: new Set([0]) })
    expect(marks.frame(view(one, {}, { reloads: 1 }), 0.25, false)).toMatchObject({ members: false })
  })

  // R114, round ten: "a count on screen goes up each time one is done" (stranger A). Round twelve, stranger H (finding
  // 4): "the numbered dots show only right after the map pickup and after a job is done; in between I could not see
  // how many jobs were left". The board is up all night, a job crossed out the frame it is done, large for a moment then.
  it('the board is up all night, numbered as the map numbers them, a job crossed out the moment it is done', () => {
    const board = createBoard()
    const marker = (n: number, on: boolean) => ({ kind: on ? 'relayOn' : 'relay', x: 0, y: 0, label: String(n), board: n }) as const
    const at = (on: readonly number[]) => view([], {}, { map: { markers: [marker(2, on.includes(2)), marker(1, on.includes(1)), { kind: 'relay', x: 0, y: 0, label: '' }] } as unknown as HudView['map'] })
    expect(board.frame(view([], {}, { map: null }), 0.1)).toBeNull()
    expect(board.frame(at([]), 0.1)).toEqual({ lamps: [{ board: 1, done: false }, { board: 2, done: false }], big: true })
    expect(board.frame(at([]), BREACH_HUD.boardSeconds)).toEqual({ lamps: [{ board: 1, done: false }, { board: 2, done: false }], big: false })
    expect(board.frame(at([]), 600)).toMatchObject({ big: false })
    expect(board.frame(at([2]), 0.1)).toEqual({ lamps: [{ board: 1, done: false }, { board: 2, done: true }], big: true })
    expect(board.frame(at([2]), BREACH_HUD.boardSeconds)).toMatchObject({ lamps: [{ done: false }, { done: true }], big: false })
  })
})
