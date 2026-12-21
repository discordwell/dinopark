/**
 * The HUD's facts (hud.ts), from the first stranger's night (2026-12-17): the red edge never said where
 * (F18), and the six faces first showed after a death, tied to it, though none had been lost (F19, R80).
 */
import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView, GuardScene, HudView } from '../../contract/view.ts'
import { memberId } from '../../core/ids.ts'
import { AGAIN_FILL, BREACH_HUD, EYES, NIGHT_PRINT, RED_WASH, SOCKETS, STRIKE_MARK } from '../../core/data/look.ts'
import { VOICES } from '../../core/data/sound.ts'
import { ammoOf, bearingOf, createMarks, doorPixels, facesRow, inScene, strikeMarks, strikeSvg, tellBearings } from './hud.ts'
import { brassRow } from './brass.ts'
import { guardDown } from '../../core/guardScene.ts'
import { doorPicture } from './sockets.ts'
import { youFace } from './you.ts'
import { detail } from '../../assets/looks/brochure/ui/detail.ts'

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
  hud: { detail, rounds: 0, roundsMax: 0, reloads: 0, ...hud } as unknown as HudView,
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
    const near = (x: number, z: number, headlineNear = true) => tellBearings(view([], { entities: [headline(x, z)] }, { headlineNear }), 16 / 10)[0] ?? null
    expect(near(0, -20)).toBeCloseTo(0)
    expect(near(0, -(BREACH_HUD.tellMetres + 30))).toBeNull()
    expect(near(0, -20, false)).toBeNull()
  })

  // Both strangers of round seven: the raptor pack was never on screen until one was in the air at their face.
  it('the red edge shows a raptor coming for you from out of the frame, on its side, and not one ahead or only looking', () => {
    const raptor = (x: number, z: number): EntityView => ({ ...headline(x, z), key: 'actor:4', asset: 'animal.velociraptor' })
    const tell = (x: number, z: number, kind: 'marked' | 'look' = 'marked') =>
      tellBearings(view([], { entities: [raptor(x, z)], glints: [{ key: 'actor:4', kind }] }, { headlineNear: false }), 16 / 10, true)[0] ?? null
    expect(tell(15, 0)).toBeCloseTo(90)
    expect(tell(0, 15)).toBeCloseTo(180)
    // Ahead you see its eyes; only looking, it is no tell; too far, none.
    expect(tell(0, -15)).toBeNull()
    expect(tell(15, 0, 'look')).toBeNull()
    expect(tell(EYES.showMetres + 5, 0)).toBeNull()
  })

  // Look round twenty-seven (stranger W, sprawling n164 to n168: "the red edge wash jumped sides when I turned toward it, and
  // nothing was ever there"; a raptor each side, and the edge showed only the nearer one outside 30 degrees): each animal
  // coming out of the frame has its own edge on its side, and turning to one brings it into the frame without moving the other's.
  it('each animal coming from out of the frame has its own red edge, and turning to one leaves the other where it is', () => {
    const raptor = (key: string, x: number, z: number): EntityView => ({ ...headline(x, z), key, asset: 'animal.velociraptor' })
    // Yaw 0 faces -z, +x to the right: one 12 m off at 60 degrees left, one 18 m off at 100 degrees right.
    const deg = Math.PI / 180
    const left = raptor('actor:1', -12 * Math.sin(60 * deg), -12 * Math.cos(60 * deg))
    const right = raptor('actor:2', 18 * Math.sin(100 * deg), -18 * Math.cos(100 * deg))
    const seen = (yaw: number) => {
      const v = view([], { entities: [left, right], glints: [{ key: 'actor:1', kind: 'marked' }, { key: 'actor:2', kind: 'marked' }] }, { headlineNear: false })
      return tellBearings({ ...v, camera: { ...v.camera, yaw } }, 16 / 10, true).map((b) => Math.round(b))
    }
    expect(seen(0)).toEqual([300, 100])
    // Turned 60 degrees left (yaw +60): the left one is ahead, in the frame and edgeless; the right one is now 160 degrees right.
    expect(seen(60 * deg)).toEqual([160])
    // Inside the frame's half width at 16:10 (38 degrees), no edge: one at 35 degrees right.
    const inFrame = raptor('actor:3', 10 * Math.sin(35 * deg), -10 * Math.cos(35 * deg))
    expect(tellBearings(view([], { entities: [inFrame], glints: [{ key: 'actor:3', kind: 'marked' }] }, { headlineNear: false }), 16 / 10, true)).toEqual([])
  })

  // Look round seventeen, step 4 (05 rule 4; actors' strikes.ts with 05's switches on: two of three pack hits that
  // landed began their attack 32.2 and 34.7 m off, where round seven's 30 m edge showed nothing).
  it('the red edge shows a pack coming from as far as its eyes are drawn', () => {
    const raptor = (x: number, z: number): EntityView => ({ ...headline(x, z), key: 'actor:4', asset: 'animal.velociraptor' })
    const tell = (x: number, z: number) => tellBearings(view([], { entities: [raptor(x, z)], glints: [{ key: 'actor:4', kind: 'marked' }] }, { headlineNear: false }), 16 / 10, true)[0] ?? null
    expect(tell(32.2, 0)).toBeCloseTo(90)
    expect(tell(-34.7, 0)).toBeCloseTo(270)
    expect(tell(0, 47)).toBeCloseTo(180)
  })

  // Look round twenty-eight (sound's 17:12Z; stranger W heard radio.rollCall at each park's start "and never learned what
  // they were"): each man with you lights in the row's order as his radio answers, and the face that stays dark lights
  // while the channel is left open for it.
  it('lights each man with you as he answers the roll call, in the row\'s order, then the dark face while the channel is open', () => {
    const R = VOICES.rollCall
    const marks = createMarks()
    const rows = [row(0, 'withYou'), row(1, 'dead'), row(2, 'withYou')]
    const silenceAt = R.firstAnswer + 2 * R.answerGap + R.silenceAfter
    // He fell in view (the claw's man, crossed as the grab was seen): a man lost before the first frame is not in the row.
    marks.frame(view([row(0, 'withYou'), row(1, 'withYou'), row(2, 'withYou')]), 0.1)
    marks.frame(view(rows), BREACH_HUD.detailSeconds + 0.1)
    const call = [{ sound: 'radio.rollCall', at: null, volume: 1, count: 2 }, { sound: 'radio.rollCall', at: null, volume: 1, count: 0, after: silenceAt }] as const
    const lit: number[][] = []
    // Frames 0.02 s apart from the call's own frame.
    for (let t = 0; t < silenceAt + R.open.at + R.open.seconds + 0.5; t += 0.02) lit.push([...marks.frame(view(rows, t === 0 ? { sounds: [...call] } : {}), t === 0 ? 0.1 : 0.02).calling])
    const at = (seconds: number) => lit[Math.round(seconds / 0.02)]!
    expect(at(0.1)).toEqual([])
    expect(at(R.firstAnswer + 0.02)).toEqual([0])
    expect(at(R.firstAnswer + R.answerGap + 0.02)).toEqual([2])
    expect(at(R.firstAnswer + R.answerGap - 0.04)).toEqual([])
    expect(at(silenceAt + R.open.at + 0.1)).toEqual([1])
    expect(at(silenceAt + R.open.at + R.open.seconds + 0.2)).toEqual([])
    // In the row it is the outline a face takes when it changes.
    expect(facesRow(rows, new Set(at(R.firstAnswer + 0.02)))).toContain('withYou changed')
  })

  it('a face goes dark and is outlined the frame its man is spent, and not for a hit on you', () => {
    const marks = createMarks()
    const all = [row(0, 'withYou'), row(1, 'withYou')]
    expect(marks.frame(view(all), 0.1).changed.size).toBe(0)
    // You are hit and reload: nobody lost.
    expect(marks.frame(view(all, {}, { reloads: 1 }), 0.1).changed.size).toBe(0)
    const lost = marks.frame(view([row(0, 'dead'), row(1, 'withYou')]), 0.1)
    expect([...lost.changed]).toEqual([0])
    expect(marks.frame(view([row(0, 'dead'), row(1, 'withYou')]), BREACH_HUD.detailSeconds).changed.size).toBe(0)
  })

  // Look round twenty-five (R160; stranger T at the door: "Six faces, two red-crossed" on the first frame): a man
  // already lost when the screen first draws was never seen to fall here, and is not in the row; one who falls after crosses.
  it('leaves out of the row the men already lost on its first frame, and crosses one who falls after', () => {
    const marks = createMarks()
    const first = marks.frame(view([row(0, 'dead'), row(1, 'withYou'), row(2, 'withYou')]), 0.1)
    expect([...first.unseen]).toEqual([0])
    expect(first.changed.size).toBe(0)
    const later = marks.frame(view([row(0, 'dead'), row(1, 'dead'), row(2, 'withYou')]), 0.1)
    expect([...later.unseen]).toEqual([0])
    expect([...later.changed]).toEqual([1])
  })

  // Round fifteen (05 rule 3, the brief: "a face going dark in view at the moment a man steps in"): round ten kept his
  // living face while the eye was on his fall, so the count lied for WITNESS's two seconds.
  it('his face goes dark at once though his fall is in view', () => {
    const marks = createMarks()
    marks.frame(view([row(0, 'withYou'), row(1, 'withYou')]), 0.1)
    const fall = { entities: [{ ...headline(0, -2), key: 'member:0', asset: 'person.detail' } as EntityView] }
    expect([...marks.frame(view([row(0, 'dead'), row(1, 'withYou')], fall), 0.1).changed]).toEqual([0])
  })

  // The coordinator, round two: at the grab the row read as three men lost at once. R129 (6): the view's rows cross
  // each one out as the opening takes him (src/core/view/cuts.test.ts); the row shows at each, that one marked.
  it('the opening takes the cull one at a time, that one marked, the claw\'s man first', () => {
    const marks = createMarks()
    const opening = { beat: 'dome', doorShut: null, caught: 0, mapRaised: false, moments: [] } as unknown as FirstPersonView['opening']
    const at = (crossed: readonly number[]) => view([0, 1, 2, 3].map((m) => row(m, crossed.includes(m) ? 'culled' : 'withYou')), { opening })
    expect(marks.frame(at([]), 0.1).changed.size).toBe(0)
    expect([...marks.frame(at([2]), 0.1).changed]).toEqual([2])
    expect([...marks.frame(at([2, 0]), 1).changed]).toEqual([0])
    expect([...marks.frame(at([2, 0, 3]), 1).changed]).toEqual([3])
  })

  // R129 (1), (2): a death costs a man, dark as the view comes back; with nobody left the night begins again at
  // the door, whole: again, not a fault.
  it('a man lost when you go down goes dark at once; a night begun again is the row whole', () => {
    const marks = createMarks()
    const one = [row(0, 'dead'), row(1, 'withYou')]
    marks.frame(view([row(0, 'withYou'), row(1, 'withYou')]), 0.1)
    const body = { ...headline(2, -3), key: 'member:0', asset: 'person.guard' } as unknown as EntityView
    expect([...marks.frame(view(one, { entities: [body] }, { reloads: 1 }), 0.1).changed]).toEqual([0])
    marks.frame(view([row(0, 'dead'), row(1, 'dead')], {}, { reloads: 2 }), BREACH_HUD.detailSeconds)
    const again = marks.frame(view([row(0, 'withYou'), row(1, 'withYou')], {}, { reloads: 3 }), BREACH_HUD.detailSeconds)
    expect(again).toMatchObject({ again: true })
    expect(again.changed.size).toBe(0)
    expect(marks.frame(view([row(0, 'withYou'), row(1, 'withYou')]), BREACH_HUD.detailSeconds)).toMatchObject({ again: false })
  })

  // Look round twenty-two (local-5: "NOBODY LEFT", then "three people I had watched die were alive again."): the row
  // fills again in front of you, a face at a time, so the night is seen to go back to its start.
  it('a night begun again lights the faces that come back one at a time, in the row\'s order', () => {
    const marks = createMarks()
    marks.frame(view([row(0, 'withYou'), row(1, 'withYou'), row(2, 'withYou')]), 0.1)
    marks.frame(view([row(0, 'dead'), row(1, 'withYou'), row(2, 'dead')]), 0.1)
    const first = marks.frame(view([row(0, 'withYou'), row(1, 'withYou'), row(2, 'withYou')], {}, { reloads: 1 }), 0.1)
    expect([...first.held]).toEqual([[0, 'dead'], [2, 'dead']])
    const one = marks.frame(view([row(0, 'withYou'), row(1, 'withYou'), row(2, 'withYou')]), AGAIN_FILL.from)
    expect([...one.held]).toEqual([[2, 'dead']])
    expect(marks.frame(view([row(0, 'withYou'), row(1, 'withYou'), row(2, 'withYou')]), AGAIN_FILL.step).held.size).toBe(0)
  })

  // Round fourteen (stranger J). The lost man stays outlined as long as the waking's line does (WAKE_READ, death.ts).
  it('the man a waking cost stays outlined as long as the waking line stands', () => {
    const marks = createMarks()
    marks.frame(view([row(0, 'withYou'), row(1, 'withYou')]), 0.1)
    marks.frame(view([row(0, 'dead'), row(1, 'withYou')], {}, { reloads: 1 }), 0.1, true)
    const one = [row(0, 'dead'), row(1, 'withYou')]
    for (let t = 0; t < 3 * BREACH_HUD.detailSeconds; t += 0.25) expect(marks.frame(view(one, {}, { reloads: 1 }), 0.25, true)).toMatchObject({ changed: new Set([0]) })
    expect(marks.frame(view(one, {}, { reloads: 1 }), 0.25, false).changed.size).toBe(0)
  })
})

// Look round seventeen (05 rule 3; night-local-1: "0/6 ALIVE" and still playing; round sixteen's own frame: six red
// crosses fill the corner while play goes on, which may read as game over). The row ends in your face, the life left.
describe('the row and the last life agree', () => {
  const faces = (html: string) => [...html.matchAll(/<i class="([^"]*)">/g)].map((m) => m[1])
  it('the row ends in your face, plain while a man can step in and ringed red once none can', () => {
    expect(faces(facesRow([row(0, 'withYou'), row(1, 'dead')], new Set()))).toEqual(['withYou', 'dead', 'you'])
    expect(faces(facesRow([row(0, 'dead'), row(1, 'culled')], new Set()))).toEqual(['dead', 'culled', 'you last'])
    expect(facesRow([row(0, 'dead')], new Set())).toContain(youFace(true))
    expect(youFace(true)).not.toBe(youFace(false))
    // A man who waits at a station cannot step in for you: with only him left, the next hit is yours.
    expect(faces(facesRow([row(0, 'dead'), row(1, 'waiting')], new Set())).at(-1)).toBe('you last')
  })

  // 05 rule 3 (gameplay twelve): "a face that appears in the row from nowhere" as a cut-off man joined.
  it('a man who waits at a station waits in the row whole and grey, and is outlined as he joins you', () => {
    expect(facesRow([row(0, 'waiting')], new Set())).toContain(detail[0]!.station)
    const marks = createMarks()
    marks.frame(view([row(0, 'withYou'), row(1, 'waiting')]), 0.1)
    expect(marks.frame(view([row(0, 'withYou'), row(1, 'waiting')]), 0.1).changed.size).toBe(0)
    expect([...marks.frame(view([row(0, 'withYou'), row(1, 'withYou')]), 0.1).changed]).toEqual([1])
  })
})

// Round sixteen (the four strangers at a real frame rate): the 24-round brass plate covered the bottom of the held map.
describe('the brass under the sight', () => {
  const armed = { rounds: 5, roundsMax: 24 }
  it('stands while armed and the map is down, and goes down with the map', () => {
    const down = ammoOf(view([], {}, { ...armed, map: { raisedSeconds: 0 } as HudView['map'] }).hud, false)
    expect(down.brass).not.toBeNull()
    expect(ammoOf(view([], {}, armed).hud, false).brass).not.toBeNull()
    const up = ammoOf(view([], {}, { ...armed, map: { raisedSeconds: 0.4 } as HudView['map'] }).hud, false)
    expect(up).toEqual({ brass: null, slung: null })
  })

  // R207 (the coordinating session's; night-step-31: "The pistol and its 5 rounds never showed again."): both guns' rounds.
  it("shows the slung gun's row beside the gun in hand's, in that gun's own rounds, and nothing slung without one", () => {
    const rifleInHand = { rounds: 0, roundsMax: 12, holstered: { gun: 'pistol' as const, rounds: 5, max: 7 } }
    const both = ammoOf(view([], {}, rifleInHand).hud, false, 'rifle')
    expect(both.slung).toEqual(brassRow(5, 7, false, 'pistol'))
    expect(both.brass).toEqual(brassRow(0, 12, false, 'rifle'))
    expect(ammoOf(view([], {}, { rounds: 5, roundsMax: 7 }).hud, false, 'pistol').slung).toBeNull()
    expect(ammoOf(view([], {}, { ...rifleInHand, map: { raisedSeconds: 0.4 } as HudView['map'] }).hud, false)).toEqual({ brass: null, slung: null })
  })
})

// Look round seventeen, step 3's frame of sprawling's last socket: the door shown large covered the frame's right edge
// top to bottom, and with it the lead's arrow home (behind you, on the right edge's lower half).
describe('the shelter\'s door shown large', () => {
  it('is larger than the door, and ends above the middle of the frame, where the arrow for a place behind you begins', () => {
    for (const height of [720, 800, 1080]) {
      const px = height / NIGHT_PRINT.rows
      // The reference parks: six jobs, four sockets; the cut park: four jobs, two sockets.
      for (const [k, m] of [[4, 6], [2, 4]] as const) {
        const door = doorPicture(k, 0)
        const big = doorPixels({ ...door, big: true }, px, height, (height * 16) / 9)
        expect(big).toBeGreaterThan(px * 1.2)
        // The door's top is 16 px down; the compass's behind half is below the middle (y < 0 in device coordinates).
        expect(16 + door.height * big).toBeLessThan(height / 2)
        expect(doorPixels(door, px, height, (height * 16) / 9)).toBe(px * SOCKETS.corner)
        // Look round twenty-three: at rest the four-lamp sign is under a fifth of a 16:10 frame's width (it was 29%).
        if (k === 4) expect((door.width * doorPixels(door, px, height, (height * 16) / 10)) / ((height * 16) / 10)).toBeLessThan(0.2)
        // Look round twenty-two: the kit's sign is wide; shown large it keeps to SOCKETS.bigWidth of the frame.
        expect(door.width * big).toBeLessThanOrEqual(((height * 16) / 9) * SOCKETS.bigWidth + 1e-9)
      }
    }
  })
})


// R139 (no hit comes with nothing before it): a hit whose striker told out of the frame is marked at that edge for the
// second and a half before it (the view carries the rules' tells, firstPersonView strikeTellsOf).
// Look round thirty-one, step 3: the wash and the claw are off today's night too (RED_WASH.today false); these tests hold how
// they stand when drawn (`wash` true, its undo), and 'red is blood' below holds both absent while the setting is off.
describe('the mark of a hit on its way from out of the frame', () => {
  const told = (x: number, z: number, inSeconds: number) => view([], {}, { strikeTells: [{ at: { x, z }, inSeconds }] })
  it('stands at the edge on the striker\'s side, pointing out to it: behind at the bottom, right at the right, ahead at the top', () => {
    const [behind] = strikeMarks(told(0, 6, 1.5), 16 / 9, 0, true)
    expect(behind!.x).toBeCloseTo(0.5)
    expect(behind!.y).toBeCloseTo(1)
    expect(Math.abs(behind!.turn)).toBeCloseTo(180)
    const [right] = strikeMarks(told(6, 0, 1.5), 16 / 9, 0, true)
    expect(right!.x).toBeCloseTo(1)
    expect(right!.y).toBeCloseTo(0.5)
    expect(right!.turn).toBeCloseTo(90)
  })
  it('is not drawn for a striker inside the frame, which is its own warning, and is drawn once it is past the frame\'s side', () => {
    expect(strikeMarks(told(0, -6, 1.5), 16 / 9, 0, true)).toHaveLength(0)
    expect(strikeMarks(told(4, -6, 1.5), 16 / 9, 0, true)).toHaveLength(0)
    const [past] = strikeMarks(told(6, -3, 1.5), 16 / 9, 0, true)
    expect(past!.x).toBeCloseTo(1)
  })
  it('gains a slash as the hit nears and blinks faster, one at the tell and all at the hit', () => {
    expect(strikeMarks(told(0, 6, STRIKE_MARK.leadSeconds), 1, 0, true)[0]!.slashes).toBe(1)
    expect(strikeMarks(told(0, 6, STRIKE_MARK.leadSeconds / 2), 1, 0, true)[0]!.slashes).toBe(2)
    expect(strikeMarks(told(0, 6, 0.05), 1, 0, true)[0]!.slashes).toBe(STRIKE_MARK.slashes)
    const blinks = (inSeconds: number) => {
      let n = 0
      let was = false
      for (let t = 0; t < 2; t += 0.005) {
        const lit = strikeMarks(told(0, 6, inSeconds), 1, t, true)[0]!.lit
        if (lit && !was) n++
        was = lit
      }
      return n
    }
    expect(blinks(0.1)).toBeGreaterThan(blinks(1.5))
  })
  it('is unlike the haze of an animal that has only seen you: hard slashes of red, and no haze for it', () => {
    expect(strikeSvg(3).svg.match(/<path /g)).toHaveLength(3)
    expect(strikeSvg(3).svg).not.toMatch(/gradient/i)
    expect(tellBearings(told(0, 6, 1), 16 / 10)).toEqual([])
    expect(strikeMarks(view([]), 1, 0)).toEqual([])
  })
})

// Round nineteen (05 rule 3; the coordinator's round-eighteen finding: the face went dark at the shot, two seconds before
// the man was down): the man of the scene keeps his face lit until he falls in the scene the rules began.
describe('the face of the man who saves you', () => {
  const raptor: EntityView = { key: 'actor:0', asset: 'animal.velociraptor', at: { x: 0, y: 0, z: -3 }, facing: 0, clip: 'leap', clipTime: 0, scale: 1, length: null, tint: 'none' }
  // Member 2's roster place would have played saveAhead (down at 3.35 s); the rules chose saveSide (down sooner).
  const chosen: GuardScene = { kind: 'pack', hunter: 'animal.velociraptor', clip: 'saveSide', mirror: false, fits: true }
  const scenes = new Map([['member:2', chosen]])
  const down = guardDown(chosen)
  const scene = (seconds: number) => view([row(1, 'withYou'), row(2, 'dead')], { entities: [raptor], intercept: { member: 'member:2', by: 'actor:0', seconds } })
  const state = (seconds: number, kept: ReadonlyMap<string, GuardScene> = scenes) => inScene(scene(seconds), kept).find((d) => d.member === memberId(2))?.state
  it('stays lit from the shot until he is down in the scene the rules chose, then goes dark and is outlined', () => {
    expect(down).toBeLessThan(guardDown({ ...chosen, clip: 'saveAhead' }))
    expect(state(0.2)).toBe('withYou')
    expect(state(down - 0.05)).toBe('withYou')
    expect(state(down)).toBe('dead')
    const marks = createMarks()
    const at = (s: number) => marks.frame({ ...scene(s), hud: { ...scene(s).hud, detail: inScene(scene(s), scenes) } }, 0.05)
    at(0.2)
    expect(at(down - 0.05).changed.has(2)).toBe(false)
    expect(at(down).changed.has(2)).toBe(true)
  })
  it('goes dark at once where no scene is drawn for him', () => {
    expect(state(0.2, new Map())).toBe('dead')
  })
})

// Look round twenty-nine (R177 (3), 08 section 10: "Red means blood"): under the map's night no red is laid at the screen's
// edge for an animal out of the frame, neither the wash nor the claw; today's night keeps both while RED_WASH.today holds.
describe('red is blood under the map night', () => {
  const raptor: EntityView = { ...headline(15, 0), key: 'actor:4', asset: 'animal.velociraptor' }
  const way = { way: { prompt: false } as unknown as NonNullable<FirstPersonView['way']> }
  it('draws no wash and no claw for an unseen animal under the map night', () => {
    const wash = (more: Partial<FirstPersonView>) => tellBearings(view([], { entities: [raptor], glints: [{ key: 'actor:4', kind: 'marked' }], ...more }, { headlineNear: false }), 16 / 10)
    expect(wash({})).toHaveLength(RED_WASH.today ? 1 : 0)
    expect(wash(way)).toEqual([])
    const claw = (more: Partial<FirstPersonView>) => strikeMarks(view([], more, { strikeTells: [{ at: { x: 0, z: 6 }, inSeconds: 1.5 }] }), 16 / 9, 0)
    expect(claw({})).toHaveLength(RED_WASH.today ? 1 : 0)
    expect(claw(way)).toEqual([])
  })
})
