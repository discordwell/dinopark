import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { JOB_LIGHT, LEAD_GROWS, LEAD_HANDOVER, LEAD_ONE, LEAD_POINTER, MARK_REACH, NIGHT_PRINT, ONE_LEAD } from '../../core/data/look.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { signalPrint, type Signal } from '../../assets/looks/brochure/signals.ts'
import { arrowPixels, chevronCells, createLeadMark, createMarks, edgePointer, leadArm, markShows, markShowsAtNight, oneWindow, rackRound, stemPixels, behindAnimal, type LeadMark, WAY_OUT } from './marks.ts'
import type { Lead } from './lead.ts'
import type { NightPrint } from './print.ts'
import { underLid } from '../horror/storm.ts'

/** The camera's planes in the mist, as the frame's print has them. */
const planes = { near: { value: NIGHT_PRINT.near }, far: { value: NIGHT_PRINT.far } }

describe('which marks a frame draws', () => {
  // Found by both strangers through the test door (round nine): the fence's red dashes on the horizon in
  // every direction read as eyes watching, and one shot at them. Far fences show no mark; near ones do.
  it('shows a fence only near, and the other kinds as far as the kit prints them', () => {
    expect(markShows('fence', MARK_REACH.fenceMetres - 1)).toBe(true)
    expect(markShows('fence', 60)).toBe(false)
    expect(markShows('fault', 100)).toBe(true)
    expect(markShows('walk', 100)).toBe(true)
  })
})

// Found by a fresh player (one-1, 590, 2026-12-23): white lamp dots on the inside of the hatch's lid over his eyes.
describe("under a hatch's lid", () => {
  it('a lamp is seen through the gap and not through the steel', () => {
    const viewport = new T.Vector2(320, 200)
    const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, 1.6, NIGHT_PRINT.near, NIGHT_PRINT.far)
    camera.updateMatrixWorld()
    const marks = createMarks({ viewport, depth: new T.Texture(), over: new T.Scene(), clip: planes } as unknown as NightPrint)
    const lamp = (y: number) => [0, y, -30, 8, 'walk'] as const
    const drawn = (y: number, lid: number): number => {
      marks.set([lamp(y)], camera, 0, { covered: (x, v) => underLid(lid, x, v) })
      return marks.counted().walk ?? 0
    }
    expect([drawn(0, 1), drawn(8, 1), drawn(-8, 1)]).toEqual([1, 0, 0])
    // Climbing out it slides away.
    expect([drawn(8, 0), drawn(-8, 0)]).toEqual([1, 1])
    marks.dispose()
  })
})

describe("a light's mast (look round twenty-six, stranger U: \"A relay 30 m off and one 3 m off look the same\")", () => {
  const [W, H] = [320, 180]
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
  camera.position.set(0, PLAYER.eyeHeight, 0)
  camera.updateMatrixWorld()
  const mast = (metres: number) => stemPixels(0.5, JOB_LIGHT.height, -metres, camera, W, H)
  it('tells near from far: a near light stands on a long mast whose foot is low in the frame, a far one on a short mast at the horizon', () => {
    const [near, far] = [mast(6), mast(30)]
    const footOf = (m: ReturnType<typeof mast>) => m.find((p) => p.foot)!
    expect(footOf(near).y).toBeLessThan(footOf(far).y - 20)
    expect(near.length).toBeGreaterThan(far.length)
    // Each pixel carries its own depth, so what stands in front of the foot hides the foot.
    expect(footOf(near).depth).toBeCloseTo(6, 0)
  })
  it('draws nothing behind the eye, and no foot when the foot is behind you', () => {
    expect(stemPixels(0, JOB_LIGHT.height, 10, camera, W, H)).toEqual([])
    expect(mast(0.05).some((p) => p.foot)).toBe(false)
  })
})

describe('the V over a place with an animal in front (look round twenty-eight; pack\'s frame wounded-008)', () => {
  const [W, H] = [320, 180]
  const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
  camera.position.set(0, PLAYER.eyeHeight, 0)
  camera.updateMatrixWorld()
  const v: LeadMark = { form: 'v', rects: [{ left: 159, bottom: 70, w: 2, h: 2, c: [1, 1, 1], depth: -1e6 }], x: 160, y: 70, ux: 0, uy: -1, round: false }
  const raptor = (metres: number, clip = 'walk') => ({ key: 'r', asset: 'animal.velociraptor', at: { x: 0, y: 0, z: -metres }, facing: 0, scale: 1, clip }) as never
  it('is hidden by a living animal nearer than the place that stands across it, and shows otherwise', () => {
    expect(behindAnimal(v, [raptor(10)], { x: 0, z: -20 }, camera, W, H)).toBe(true)
    expect(behindAnimal(v, [raptor(30)], { x: 0, z: -20 }, camera, W, H)).toBe(false)
    expect(behindAnimal(v, [raptor(10, 'death')], { x: 0, z: -20 }, camera, W, H)).toBe(false)
    expect(behindAnimal(v, [], { x: 0, z: -20 }, camera, W, H)).toBe(false)
    // Off to the side of the V's point, the raptor does not hide it.
    expect(behindAnimal({ ...v, x: 20, rects: [{ ...v.rects[0]!, left: 19 }] }, [raptor(10)], { x: 0, z: -20 }, camera, W, H)).toBe(false)
  })
})

describe('the one lead', () => {
  // Found by stranger B through the test door (round nine): the red diamond hid whenever the relay was off the
  // frame or far, for minutes. R126 (a) (strangers E and F): one chevron, over the place in the frame and at
  // the edge off it, and the same at every distance, so it is never one mark near and another far.
  it('is a V over its place in the frame, pointing down at it', () => {
    expect(edgePointer(0.2, 0.1)).toMatchObject({ x: 0.2, uy: -1, behind: false })
    expect(edgePointer(0.2, 0.1).y).toBeCloseTo(0.1 + LEAD_POINTER.above)
  })

  // R126 (a): "red and white ◆⚡, red and white ∨, a red bracket, a lamp with a beam": a place that cannot be
  // used hangs nothing in the air, and the lead's chevron is one colour, not red.
  it('draws no mark for a relay, the command center, the visitor center or the searchlight, and keeps the rest', () => {
    // Round twelve (stranger H, "red diamonds over relays", read as animals): nor a dead relay's beacon on its mast top.
    for (const kind of ['live', 'fault', 'holding', 'command', 'visitor', 'rescue', 'staffed'] as const) expect(markShowsAtNight(kind)).toBe(false)
    for (const kind of ['walk', 'fence', 'shelter'] as const) expect(markShowsAtNight(kind)).toBe(true)
    expect(ONE_LEAD.colour[0]).toBeLessThan(1.5 * ONE_LEAD.colour[1])
  })
})

describe('what a mark is', () => {
  const strokesOf = (kind: Signal, metres: number) => {
    const out: [number, number, number, number, number, boolean][] = []
    signalPrint(kind, metres, 0, (...s) => out.push(s))
    return out
  }
  // Found by stranger A through the test door (round nine): a staffed station's two lit panes read as a pair
  // of white eyes; round nine's lintel over them was, to stranger H (round twelve), "a white bar over two squares"
  // in the air near the stations. The station's mark is the one lit window the panes are, where they are.
  it('draws a station\'s panes as one lit window where they are', () => {
    for (const metres of [20, 60, 110]) {
      const panes = strokesOf('staffed', metres).filter((s) => s[4] > 0)
      const window = oneWindow(panes)
      expect(window).toHaveLength(1)
      const [[x, y, w, h]] = window as [[number, number, number, number, number, boolean]]
      expect(x - w / 2).toBeCloseTo(Math.min(...panes.map(([px, , pw]) => px - pw / 2)), 0)
      expect(x + w / 2).toBeCloseTo(Math.max(...panes.map(([px, , pw]) => px + pw / 2)), 0)
      expect(h).toBeLessThanOrEqual(Math.max(...panes.map(([, , , ph]) => ph)) + 1)
      expect(y).toBeCloseTo(panes[0]![1], 0)
    }
  })

  // Round fourteen (stranger J: the edge form "read to me as a corner marker for minutes"): two arms meeting at a point,
  // turned on the frame's border, are a bracket. At the edge the lead is an arrow: a filled head and a shaft behind it,
  // solid at any angle (squares stepped along a slant broke into a splat on the built page).
  it('at the edge the lead is a solid arrow with a shaft, which reads one way only; over its place it is the V', () => {
    for (const [back, across] of chevronCells(leadArm(40))) expect(Math.abs(across)).toBe(back)
    for (const angle of [0, 0.4, Math.PI / 4, 2, -2.6]) {
      const [ux, uy] = [Math.sin(angle), Math.cos(angle)]
      const on = new Set(arrowPixels(100, 100, ux, uy).map(([x, y]) => `${x},${y}`))
      // Solid: every pixel whose middle lies within half a pixel of the arrow's spine, behind its point, is in it.
      const reach = LEAD_POINTER.headPixels + LEAD_POINTER.shaftPixels
      for (let y = 80; y < 120; y++)
        for (let x = 80; x < 120; x++) {
          const [dx, dy] = [x + 0.5 - 100, y + 0.5 - 100]
          const back = -(dx * ux + dy * uy)
          if (back >= 1 && back <= reach && Math.abs(-dx * uy + dy * ux) <= 0.5) expect(on.has(`${x},${y}`)).toBe(true)
        }
      // Wider at the head's back than along the shaft, and nothing ahead of the point: turned end for end it is not itself.
      const width = (d: number) => [...on].filter((k) => { const [x, y] = k.split(',').map(Number) as [number, number]; return Math.abs(-(x + 0.5 - 100) * ux - (y + 0.5 - 100) * uy - d) <= 0.5 }).length
      expect(width(LEAD_POINTER.headPixels - 1)).toBeGreaterThan(2 * width(LEAD_POINTER.headPixels + 2))
      expect([...on].some((k) => { const [x, y] = k.split(',').map(Number) as [number, number]; return (x + 0.5 - 100) * ux + (y + 0.5 - 100) * uy > 0.5 })).toBe(false)
    }
  })
})


// Look round seventeen (stranger K, s-273: "The sprawling station sits unlit in a dark field; its chevron hardly grows
// in 28 s of sprinting"): the V is the same size at 160 m and at 15 m, and a lit station is a white dash past 60 m and
// nothing past 120 m.
describe('a place you walk to is seen to near', () => {
  it('the lead\'s V grows as its place nears', () => {
    expect(leadArm(LEAD_GROWS.farMetres + 100)).toBe(LEAD_GROWS.armFar)
    expect(leadArm(LEAD_GROWS.nearMetres)).toBe(LEAD_GROWS.armNear)
    for (let d = 10; d < 300; d += 5) expect(leadArm(d)).toBeGreaterThanOrEqual(leadArm(d + 5))
    expect(chevronCells(leadArm(20)).length).toBeGreaterThan(chevronCells(leadArm(150)).length)
  })
})

// Look round twenty-one (gameplay's ask of 05:34Z: "please mark the arrow as leading to rounds"; 05 rule 6): the lead to a
// rack is told from the lead to a job by the brass row's own live round beside its mark, away from where it points.
describe('the lead to a rack', () => {
  it('carries the brass row\'s live round beside the mark, on the side away from its point', () => {
    const right = rackRound(100, 50, 1)
    const left = rackRound(100, 50, -1)
    expect(right.length).toBeGreaterThan(3)
    expect(Math.max(...right.map((p) => p.left + p.w))).toBeLessThanOrEqual(100)
    expect(Math.min(...left.map((p) => p.left))).toBeGreaterThanOrEqual(100)
    // Brass and copper: the live round's, not the white of the V.
    expect(right.some((p) => p.c[0] > 0.8 && p.c[2] < 0.4)).toBe(true)
    // Standing round the mark's height.
    expect(Math.min(...right.map((p) => p.bottom))).toBeLessThan(50)
    expect(Math.max(...right.map((p) => p.bottom + p.h))).toBeGreaterThan(50)
  })
})

// Look round twenty-two (three players at full speed, docs/play/night-local-5 to -7): "The guiding arrow takes three
// forms."; "The floor arrow sitting right under the rifle and the flare, so 'straight on' looked like 'no arrow'."; "It
// kept switching sides. When I turned toward it, it moved away." The lead is one arrow in one place that turns there.
describe('the one arrow', () => {
  const [W, H] = [320, 180]
  const eye = (yawDegrees = 0) => {
    const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
    camera.position.set(0, PLAYER.eyeHeight, 0)
    camera.rotation.set(0, (yawDegrees * Math.PI) / 180, 0, 'YXZ')
    camera.updateMatrixWorld()
    return camera
  }
  /** A lead whose walk's next point lies `degrees` round from straight ahead (positive to the right), 20 m off; its place far beyond, not clear. */
  const way = (degrees: number, over: Partial<Lead> = {}): Lead => {
    const a = (degrees * Math.PI) / 180
    return { x: 0, z: 400, kind: 'fault', toward: { x: Math.sin(a) * 20, z: -Math.cos(a) * 20 }, clear: false, here: false, ...over }
  }
  const reads = (m: LeadMark) => (Math.atan2(m.ux, m.uy) * 180) / Math.PI
  const home = { x: ((LEAD_ONE.x + 1) / 2) * W, y: ((LEAD_ONE.y + 1) / 2) * H }

  // Stranger Q (docs/play/breach-q finding 3: "Every chevron I found was half hidden behind the portraits or the H
  // panel"): the V over a place high in the frame, and the way-out sign with it, stay below the HUD's band at the top
  // (the faces row and the corner sign end above device y 0.7 at every frame size).
  it('keeps the V and its sign below the faces row and the corner sign, however high its place stands', () => {
    const hud = ((1 + 0.7) / 2) * H
    for (const kind of ['fault', 'staffed', 'rescue'] as const) {
      for (const [x, z] of [[-9, -12], [0, -14], [9, -12]] as const) {
        const camera = eye()
        camera.rotation.set(-0.3, 0, 0, 'YXZ')
        camera.updateMatrixWorld()
        const high = { x, z, kind, toward: { x, z }, clear: true, here: false }
        const mark = createLeadMark()
        let m = mark(high, camera, 0, W, H)!
        for (let t = 1 / 60; t < 1; t += 1 / 60) m = mark(high, camera, t, W, H)!
        expect(m.form).toBe('v')
        for (const r of m.rects) expect(r.bottom + r.h).toBeLessThanOrEqual(hud)
      }
    }
  })

  it('stands in one place and turns there to the way: up straight on, as plain as left, right and behind', () => {
    const sizes: number[] = []
    for (const degrees of [-170, -120, -90, -45, -10, 0, 10, 45, 90, 120, 170]) {
      const mark = createLeadMark()(way(degrees), eye(), 0, W, H)!
      expect(mark.form).toBe('arrow')
      expect(mark.x).toBeCloseTo(home.x)
      expect(mark.y).toBeCloseTo(home.y)
      expect(reads(mark)).toBeCloseTo(degrees, 0)
      // Whole in the frame, clear of its top.
      for (const r of mark.rects) {
        expect(r.left).toBeGreaterThanOrEqual(0)
        expect(r.bottom + r.h).toBeLessThan(H - 4)
      }
      sizes.push(mark.rects.length)
    }
    expect(Math.min(...sizes)).toBeGreaterThan(0.6 * Math.max(...sizes))
  })

  // Look round twenty-four (R157 (4), stranger S read the arrow as "above" for 2.6 minutes): with the way lit in the
  // world, the arrow is there only when nothing lit is in view to walk to.
  // R157 (4), the owner's: "The arrow stays as it is, second to these": off in play (LEAD_ONE.downWhileLit), the trial kept.
  it('stays up with a lamp of the lit way in the frame; on trial, stands down for it and comes back when none is', () => {
    const lamp = { x: 2, y: 3, z: -15 }
    expect(createLeadMark()(way(10, { lit: [lamp] }), eye(), 0, W, H)?.form).toBe(LEAD_ONE.downWhileLit ? undefined : 'arrow')
    expect(createLeadMark(true)(way(10, { lit: [lamp] }), eye(), 0, W, H)).toBeNull()
    expect(createLeadMark(true)(way(10, { lit: [lamp] }), eye(180), 0, W, H)?.form).toBe('arrow')
    expect(createLeadMark(true)(way(10, { lit: [] }), eye(), 0, W, H)?.form).toBe('arrow')
    // The V over a place a straight walk away stays, lamp or none.
    const near = { x: 0, z: -12, kind: 'fault' as const, toward: { x: 0, z: -12 }, clear: true, here: false, lit: [lamp] }
    const mark = createLeadMark(true)
    let m = mark(near, eye(), 0, W, H)
    for (let t = 1 / 60; t < 1; t += 1 / 60) m = mark(near, eye(), t, W, H)
    expect(m?.form).toBe('v')
  })

  it('turns as you turn, at once, without moving: turning toward it does not send it away', () => {
    const mark = createLeadMark()
    const first = mark(way(60), eye(), 0, W, H)!
    // Turning 40 degrees to the right (yaw is to the left).
    const turned = mark(way(60), eye(-40), 1 / 60, W, H)!
    expect(reads(first)).toBeCloseTo(60, 0)
    expect(reads(turned)).toBeCloseTo(20, 0)
    expect([turned.x, turned.y]).toEqual([first.x, first.y])
  })

  it('cannot swap sides inside a second when the way it aims at jumps across', () => {
    const mark = createLeadMark()
    mark(way(-30), eye(), 0, W, H)
    const seen: number[] = []
    for (let t = 1 / 60; t <= 1.5; t += 1 / 60) seen.push(reads(mark(way(30), eye(), t, W, H)!))
    const firstRight = seen.findIndex((d) => d >= 30 - 1e-6)
    expect(firstRight / 60).toBeGreaterThanOrEqual(1 - 1 / 60)
    // Turning through straight on, a little each frame.
    for (let i = 1; i < seen.length; i++) expect(Math.abs(seen[i]! - seen[i - 1]!)).toBeLessThanOrEqual(LEAD_ONE.swingDegrees / 60 + 1e-6)
  })

  it('beats behind you, blinking out and back: one white arrow, never a grey one (stranger U)', () => {
    const mark = createLeadMark()
    const values = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((t) => mark(way(180), eye(), t, W, H)!)
    expect(values.every((m) => m.uy < -0.99)).toBe(true)
    expect(values.some((m) => m.rects.length === 0)).toBe(true)
    const shown = values.filter((m) => m.rects.length > 0)
    expect(shown.length).toBeGreaterThan(0)
    expect(new Set(shown.flatMap((m) => m.rects.map((r) => r.c.join(','))))).toEqual(new Set([ONE_LEAD.colour.join(',')]))
  })

  it('goes to over the place for the last stretch still pointing the way, stands there as the V, and comes back', () => {
    const mark = createLeadMark()
    const place = { x: 4, z: -25 }
    const clear = way(0, { ...place, toward: place, clear: true })
    // Out of the frame (behind you) it is the arrow at home.
    expect(mark(clear, eye(180), 0, W, H)!.form).toBe('arrow')
    // Turned to face it: the arrow leaves home toward the place, still pointing the way.
    const going = mark(clear, eye(), 1 / 60, W, H)!
    expect(going.form).toBe('arrow')
    expect(Math.atan2(going.ux, going.uy)).toBeCloseTo(Math.atan2(4, 25), 1)
    let t = 1 / 60
    let m = going
    for (; t < 1.5 && m.form === 'arrow'; t += 1 / 60) m = mark(clear, eye(), t, W, H)!
    expect(m.form).toBe('v')
    expect(t).toBeLessThan(0.6)
    // The V's point stands over the place, right of the middle as the place is.
    expect(m.x).toBeGreaterThan(W / 2)
    // Turned away again it glides home and points the way.
    for (let k = 0; k < 60; k++) m = mark(clear, eye(180), t + k / 60, W, H)!
    expect(m.form).toBe('arrow')
    expect(m.x).toBeCloseTo(home.x)
    expect(m.y).toBeCloseTo(home.y)
  })

  it('carries the brass round for a rack, in both forms', () => {
    expect(createLeadMark()(way(30, { kind: 'staffed' }), eye(), 0, W, H)!.round).toBe(true)
    expect(createLeadMark()(way(30), eye(), 0, W, H)!.round).toBe(false)
    const place = { x: 4, z: -25 }
    expect(createLeadMark()(way(0, { ...place, toward: place, clear: true, kind: 'staffed' }), eye(), 0, W, H)).toMatchObject({ form: 'v', round: true })
  })

  // R152 ("the way out is one picture (the shelter's sign)"; local-7: "the ending came out of nowhere"): the lead home
  // carries the corner sign's helicopter (art/wayout), beside the arrow and beside the V.
  it('carries the way out\'s sign on the way home, in both forms', () => {
    const light = [0xb8, 0xff, 0xf2].map((c) => c / 255)
    const signed = (m: LeadMark) => m.rects.filter((r) => r.c.every((c, i) => Math.abs(c - light[i]!) < 1e-6)).length
    const home = createLeadMark()(way(30, { kind: 'rescue' }), eye(), 0, W, H)!
    // The kit's helicopter one print pixel to its pixel: its rotor bar alone is 18 by 2.
    expect(signed(home)).toBe(WAY_OUT.pixels.length - 1)
    expect(signed(home)).toBeGreaterThan(36)
    expect(home.round).toBe(false)
    const place = { x: 4, z: -25 }
    expect(signed(createLeadMark()(way(0, { ...place, toward: place, clear: true, kind: 'rescue' }), eye(), 0, W, H)!)).toBe(WAY_OUT.pixels.length - 1)
    expect(signed(createLeadMark()(way(30), eye(), 0, W, H)!)).toBe(0)
  })

  it('is gone once something happens where you stand', () => {
    expect(createLeadMark()(way(0, { here: true }), eye(), 0, W, H)).toBeNull()
  })

  // Look round twenty-five (stranger T: "near a target the sky arrow swings about 90 degrees per few metres; in compact I
  // circled a relay 95 s and never found its sign"): within LEAD_HANDOVER.metres the arrow hands over to the place itself.
  describe('hands over to the place near it', () => {
    const near = LEAD_HANDOVER.metres - 1
    /** A place `near` metres off at `degrees` round from straight ahead, behind a barrier: not a straight walk, its walk's next point off to the left. */
    const place = (degrees: number): Lead => {
      const a = (degrees * Math.PI) / 180
      return { x: Math.sin(a) * near, z: -Math.cos(a) * near, kind: 'fault', toward: { x: -3, z: 1 }, clear: false, here: false }
    }
    const settle = (lead: Lead, camera: T.PerspectiveCamera, from = createLeadMark()) => {
      let m = from(lead, camera, 0, W, H)!
      for (let t = 1 / 60; t < 1; t += 1 / 60) m = from(lead, camera, t, W, H)!
      return m
    }

    it('stands the V over a place in the frame whether or not it is a straight walk away', () => {
      const m = settle(place(10), eye())
      expect(m.form).toBe('v')
      expect(m.x).toBeGreaterThan(W / 2)
      // Further off, behind its barrier, it is the arrow at home pointing the way round.
      const far = { ...place(10), x: place(10).x * 4, z: place(10).z * 4 }
      expect(settle(far, eye()).form).toBe('arrow')
    })

    it('marks a place out of the frame at the edge on its side, pointing out', () => {
      for (const [degrees, side] of [[80, 1], [-80, -1], [150, 1], [-150, -1]] as const) {
        const m = settle(place(degrees), eye())
        expect(m.form).toBe('edge')
        expect(Math.sign(m.ux)).toBe(side)
        expect(m.uy).toBe(0)
        expect(side > 0 ? m.x > W * 0.9 : m.x < W * 0.1).toBe(true)
        for (const r of m.rects) expect(r.left >= 0 && r.left + r.w <= W).toBe(true)
      }
    })

    it('holds its side as you turn your back on it, and comes back to the V as you face it', () => {
      const mark = createLeadMark()
      settle(place(150), eye(), mark)
      // Turned left 40 degrees: the place passes straight behind to 170 degrees on the left.
      let m = mark(place(150), eye(40), 1, W, H)!
      expect(Math.sign(m.ux)).toBe(1)
      m = settle(place(150), eye(-150), mark)
      expect(m.form).toBe('v')
    })

    it('keeps the V on its place however fast the place moves in the frame', () => {
      const mark = createLeadMark()
      settle(place(0), eye(), mark)
      for (let k = 1; k <= 20; k++) {
        const camera = eye(k % 2 === 0 ? 12 : -12)
        const m = mark(place(0), camera, 1 + k / 60, W, H)!
        expect(m.form).toBe('v')
        const p = new T.Vector3(place(0).x, LEAD_POINTER.height, place(0).z).project(camera)
        expect(m.x).toBeCloseTo(((p.x + 1) / 2) * W, 3)
      }
    })

    it('takes it back past its distance and a margin, not at the line', () => {
      const mark = createLeadMark()
      const at = (metres: number): Lead => ({ ...place(10), x: Math.sin(0.17) * metres, z: -Math.cos(0.17) * metres })
      expect(settle(at(LEAD_HANDOVER.metres - 0.5), eye(), mark).form).toBe('v')
      expect(settle(at(LEAD_HANDOVER.metres + LEAD_HANDOVER.back / 2), eye(), mark).form).toBe('v')
      expect(settle(at(LEAD_HANDOVER.metres + LEAD_HANDOVER.back + 1), eye(), mark).form).toBe('arrow')
    })
  })
})

// Look round twenty-five (stranger T, docs/play/breach-t finding 11: "The sky arrow sits behind world objects. Walls,
// banners and poles hide it."): the lead was added to the frame's light, so a lit wall washed it out and its sign's dark
// plate let the world show through. It is written over everything, last, with a dark ring round it.
describe('the lead is never behind the world', () => {
  it('is written over the frame as it is, after every other mark, ringed in the dark', () => {
    const print = { viewport: new T.Vector2(320, 180), over: new T.Scene(), depth: new T.Texture(), clip: planes } as unknown as NightPrint
    const marks = createMarks(print)
    const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, 320 / 180, NIGHT_PRINT.near, NIGHT_PRINT.far)
    camera.updateMatrixWorld()
    marks.set([], camera, 0, { lead: { x: 0, z: -400, kind: 'rescue', toward: { x: 0, z: -20 }, clear: false, here: false } })
    const meshes = print.over.children as T.Mesh[]
    const lead = meshes.find((m) => m.name === 'lead')!
    expect((lead.material as T.ShaderMaterial).blending).toBe(T.NoBlending)
    expect(lead.renderOrder).toBeGreaterThan(Math.max(...meshes.filter((m) => m !== lead).map((m) => m.renderOrder)))
    expect(lead.geometry.drawRange.count).toBeGreaterThan(0)
    const tint = lead.geometry.getAttribute('tint')
    const ring = Array.from({ length: lead.geometry.drawRange.count }, (_, i) => [tint.getX(i), tint.getY(i), tint.getZ(i)]).filter((c) => c.every((v, k) => Math.abs(v - LEAD_HANDOVER.outline[k]!) < 1e-6))
    expect(ring.length).toBeGreaterThan(0)
    // Nothing of the lead is kept or dropped by the scene's depth.
    const anchor = lead.geometry.getAttribute('anchor')
    for (let i = 0; i < lead.geometry.drawRange.count; i++) expect(anchor.getZ(i)).toBeLessThan(-1e5)
    marks.dispose()
  })
})
