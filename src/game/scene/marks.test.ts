import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { LEAD_GROUND, LEAD_GROWS, LEAD_POINTER, MARK_REACH, NIGHT_PRINT, ONE_LEAD } from '../../core/data/look.ts'
import { PLAYER } from '../../core/data/breach.ts'
import { signalPrint, type Signal } from '../../assets/looks/brochure/signals.ts'
import { arrowPixels, chevronCells, compassPointer, edgePointer, groundArrow, leadArm, markShows, markShowsAtNight, oneWindow, rackRound } from './marks.ts'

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

describe('the one lead', () => {
  // Found by stranger B through the test door (round nine): the red diamond hid whenever the relay was off the
  // frame or far, for minutes. R126 (a) (strangers E and F): one chevron, over the place in the frame and at
  // the edge off it, and the same at every distance, so it is never one mark near and another far.
  it('is a V over its place in the frame, pointing down at it', () => {
    expect(edgePointer(0.2, 0.1)).toMatchObject({ x: 0.2, uy: -1, behind: false })
    expect(edgePointer(0.2, 0.1).y).toBeCloseTo(0.1 + LEAD_POINTER.above)
  })

  // Found by stranger H (docs/play/breach-h, finding 6): "the edge arrow flipped sides as I passed". On the way the
  // lead is a compass on the frame's border, and a place passed on one side goes down that side and never crosses.
  it('on the way is an arrow on the border that walks round it with the bearing and never jumps sides', () => {
    expect(compassPointer(0)).toMatchObject({ x: 0, uy: 1, behind: false })
    expect(compassPointer(0).y).toBeCloseTo(LEAD_POINTER.edgeY)
    expect(compassPointer(Math.PI / 2)).toMatchObject({ uy: expect.closeTo(0) as unknown as number, ux: 1 })
    expect(compassPointer(Math.PI / 2).x).toBeCloseTo(LEAD_POINTER.edgeX)
    expect(compassPointer(Math.PI)).toMatchObject({ behind: true })
    expect(compassPointer(Math.PI).y).toBeCloseTo(-LEAD_POINTER.edgeY)
    // Behind you it is on a side, never at the bottom's middle pointing down, where it was a V over nothing.
    expect(Math.abs(compassPointer(Math.PI).x)).toBeCloseTo(LEAD_POINTER.edgeX)
    // Walking straight past a place on your left: its bearing goes from ahead to behind on the left, and the arrow
    // stays on the left half of the border all the way, moving a little each step.
    let last = compassPointer(-0.05)
    for (let a = -0.1; a >= -Math.PI + 0.01; a -= 0.05) {
      const p = compassPointer(a, last.side)
      expect(p.x).toBeLessThan(0)
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(0.2)
      last = p
    }
  })

  // Round twelve's frames: turning round with the place behind you, the arrow stayed in the bottom's middle and swung
  // from one corner to the other as the bearing crossed behind. It keeps the side it stood on until the place is well
  // round to the other side.
  it('keeps its side as the place crosses behind you', () => {
    const right = compassPointer(Math.PI - 1, -1)
    expect(right.side).toBe(1)
    const crossed = compassPointer(-Math.PI + 0.1, right.side)
    expect(crossed).toMatchObject({ side: 1, x: LEAD_POINTER.edgeX })
    expect(compassPointer(-Math.PI + LEAD_POINTER.behindKeep + 0.05, crossed.side).side).toBe(-1)
  })

  // Round twelve's frames (r12 air): with the place ahead and to the left, the arrow stood in the frame's top-left
  // corner over the job dots. The border keeps out of the HUD's corner, and still moves a little each step.
  it('keeps out of the corner the faces and job dots fill', () => {
    const hud = { x: -0.4, y: 0.45 }
    let last = compassPointer(0, 1, hud)
    for (let a = 0; a >= -Math.PI / 2; a -= 0.02) {
      const p = compassPointer(a, 1, hud)
      expect(p.x > hud.x && p.y < hud.y ? true : p.x > hud.x + LEAD_POINTER.hudGap / 2 || p.y < hud.y - LEAD_POINTER.hudGap / 2).toBe(true)
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(0.2)
      last = p
    }
    expect(compassPointer(0, 1, hud).y).toBeCloseTo(LEAD_POINTER.edgeY)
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

// Look round seventeen's own finding (compact, after the last socket): the walk home's next turn 2.3 m straight ahead put
// the edge arrow at the top's middle pointing up, which "can read as 'look up' rather than 'go forward'".
describe('the lead straight ahead', () => {
  const [W, H] = [320, 180]
  const eye = (pitch = 0, yaw = 0) => {
    const camera = new T.PerspectiveCamera(NIGHT_PRINT.fovDegrees, W / H, NIGHT_PRINT.near, NIGHT_PRINT.far)
    camera.position.set(0, PLAYER.eyeHeight, 0)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    return camera
  }
  it('lies on the ground ahead, below the horizon, wider near than far, and points the way', () => {
    const ahead = groundArrow(eye(), { x: 0, z: -2.3 }, W, H)!
    expect(ahead.length).toBeGreaterThan(150)
    // All of it under the frame's middle row (the horizon, looking level), a little left of the middle (LEAD_GROUND.aside,
    // clear of the rifle on the right) and no further.
    expect(Math.max(...ahead.map(([, y]) => y))).toBeLessThan(H / 2)
    const xs = ahead.map(([x]) => x)
    const middle = (Math.min(...xs) + Math.max(...xs)) / 2
    expect(middle).toBeLessThan(W / 2)
    expect(middle).toBeGreaterThan(W * 0.35)
    // Its far end (higher in the frame) is its point: the topmost row is narrower than the shaft's.
    const rows = new Map<number, number>()
    for (const [, y] of ahead) rows.set(y, (rows.get(y) ?? 0) + 1)
    const top = Math.max(...rows.keys())
    const neck = [...rows.entries()].filter(([y]) => y < top - 2).map(([, n]) => n)
    expect(rows.get(top)!).toBeLessThan(Math.max(...neck))
    // The ground's distance grows up the arrow, from LEAD_GROUND.fromMetres to toMetres.
    const metres = ahead.map(([, , m]) => m)
    expect(Math.min(...metres)).toBeGreaterThan(LEAD_GROUND.fromMetres - 0.5)
    expect(Math.max(...metres)).toBeLessThan(LEAD_GROUND.toMetres + 0.5)
  })
  it('turns along the walk: a way ahead and to the right is drawn right of the middle', () => {
    const right = groundArrow(eye(), { x: 5, z: -10 }, W, H)!
    const xs = right.map(([x]) => x)
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeGreaterThan(W / 2 + 10)
  })
  it('is the border\'s compass instead for a way off to the side, or looked at from too high to hold whole', () => {
    expect(groundArrow(eye(), { x: 10, z: -2 }, W, H)).toBeNull()
    expect(groundArrow(eye(0.5), { x: 0, z: -10 }, W, H)).toBeNull()
  })
})

// Round eighteen: the brass row moved to the bottom left corner, where the arrow for a place behind you on the left ran down to.
describe('the arrow behind you on the left', () => {
  it('stops above the brass row\'s plate in the bottom left, and runs to the corner without it', () => {
    const low = { x: -0.4, y: -0.5 }
    expect(compassPointer(-Math.PI + 0.1, -1, { x: -0.7, y: 0.7, low }).y).toBeCloseTo(low.y + LEAD_POINTER.hudGap)
    expect(compassPointer(-Math.PI + 0.1, -1, { x: -0.7, y: 0.7 }).y).toBeLessThan(-0.7)
    // On the right it goes on to its corner.
    expect(compassPointer(Math.PI - 0.1, 1, { x: -0.7, y: 0.7, low }).y).toBeLessThan(-0.7)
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
