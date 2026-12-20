import { describe, expect, it } from 'vitest'
import type { CameraView } from '../../contract/view.ts'
import { KEYCAP, SIGHT } from '../../core/data/look.ts'
import { HOLD_WORD, keycapAt, keycapSvg, onFrame } from './keycaps.ts'

const camera = (yaw = 0, pitch = 0): CameraView => ({ at: { x: 0, y: 1.6, z: 0 }, yaw, pitch, fovDegrees: 52, walked: 0, hitSecondsAgo: null })

describe('a keycap on what it works (05 section 6)', () => {
  it('stands where its place falls in the frame', () => {
    // Yaw 0 faces -z; +x is to the right.
    expect(onFrame(camera(), { x: 0, y: 1.6, z: -10 }, 16 / 9)).toMatchObject({ u: 0.5, v: 0.5, ahead: true })
    expect(onFrame(camera(), { x: 2, y: 1.6, z: -10 }, 16 / 9).u).toBeGreaterThan(0.5)
    expect(onFrame(camera(), { x: 0, y: 3, z: -10 }, 16 / 9).v).toBeLessThan(0.5)
    expect(onFrame(camera(), { x: 0, y: 1.6, z: 10 }, 16 / 9).ahead).toBe(false)
    // Turned right a quarter, a place to the east is straight ahead; looking up, a level place sinks.
    expect(onFrame(camera(-Math.PI / 2), { x: 10, y: 1.6, z: 0 }, 1).u).toBeCloseTo(0.5)
    expect(onFrame(camera(0, 0.3), { x: 0, y: 1.6, z: -10 }, 1).v).toBeGreaterThan(0.5)
  })
  it('draws keys pressed together side by side, Shift wider, and no word', () => {
    const one = keycapSvg({ keys: ['E'], at: null })
    const two = keycapSvg({ keys: ['Shift', 'W'], at: null })
    expect(one.width).toBe(KEYCAP.key + 2 * KEYCAP.rim)
    expect(two.width).toBe(KEYCAP.shift + KEYCAP.gap + KEYCAP.key + 2 * KEYCAP.rim)
    expect(two.svg).not.toMatch(/<text/)
  })
  // Round sixteen: the E keycap was lost on bright ground (its rim light, its plate let the ground through).
  it('rims each key dark outside its light edge, so it holds on bright ground', () => {
    const fills = [...keycapSvg({ keys: ['E'], at: null }).svg.matchAll(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="([^"]+)"/g)]
    expect(fills[0]![5]).toBe(SIGHT.rimInk)
    expect(Number(fills[0]![3])).toBe(KEYCAP.key + 2 * KEYCAP.rim)
    expect(Number(fills[0]![1])).toBe(-KEYCAP.rim)
  })
})

// Look round twenty-two (local-6 in the opening: "The W prompt pinned at the right edge read as 'turn right'", and turning
// right got them caught; local-7: "I tapped E, but E has to be held, so I was caught").
describe('a keycap is never at an edge, and a held one shows its hold', () => {
  const [w, h] = [1280, 720]
  it('stands on its thing in the frame, and in the middle under the sight when its thing is out of it', () => {
    const shiftW = { keys: ['Shift', 'W'] as const, hold: true as const }
    expect(keycapAt({ ...shiftW, at: { x: 0, y: 1.6, z: -10 } }, camera(), w, h, 30, 20, 160)).toEqual([640, 360])
    for (const at of [{ x: 30, y: 1.6, z: -2 }, { x: -30, y: 1.6, z: -2 }]) expect(keycapAt({ ...shiftW, at }, camera(), w, h, 30, 20, 160)).toEqual([640, 560])
  })
  // Look round twenty-four (stranger S, exposed's opening, frame 133: "the '↑ W' prompt sits over a raptor crouched in
  // front of me"): with the tunnel behind, run-on under the sight sent the player into what stood ahead.
  it('is not drawn while its thing is behind you', () => {
    const shiftW = { keys: ['Shift', 'W'] as const, hold: true as const }
    for (const at of [{ x: 0, y: 1.6, z: 10 }, { x: 4, y: 1.6, z: 3 }]) expect(keycapAt({ ...shiftW, at }, camera(), w, h, 30, 20, 160)).toBeNull()
    expect(keycapAt({ ...shiftW, at: null }, camera(), w, h, 30, 20, 160)).toEqual([640, 560])
  })
  // Look round thirty (stranger A: "from 1.5 m a hold did nothing and nothing said so"): the hold says it is one in a word
  // before it is pressed, and fills from the left as it goes on; a pressed key carries no word.
  it('a key to be held carries HOLD on a plate after it, lit from the left as the hold goes on', () => {
    const cap = { keys: ['E'] as const, at: null, hold: true as const }
    const lit = (svg: string) => Number((svg.match(new RegExp(`width="(\\d+)" height="${KEYCAP.key}" fill="${KEYCAP.fill}"`)) ?? [, '0'])[1])
    const plain = keycapSvg({ keys: ['E'], at: null })
    expect(keycapSvg(cap, null).width - plain.width).toBe(KEYCAP.gap + HOLD_WORD.length * 6 + 3)
    expect(lit(keycapSvg(cap, 0).svg)).toBe(0)
    expect(lit(keycapSvg(cap, 0.5).svg)).toBeGreaterThan(0)
    expect(lit(keycapSvg(cap, 1).svg)).toBe(HOLD_WORD.length * 6 + 3)
    expect(keycapSvg({ keys: ['M'], at: null }, null).width).toBe(plain.width)
  })
})

// Look round twenty-eight (gameplay's round twenty, Prompt.rack's "+N"): a rack's E carries the rounds it gives beside it.
describe("a rack's E carries its count", () => {
  it('draws "+N" beside the key, wider by its plate, in the key\'s light ink', () => {
    const plain = keycapSvg({ keys: ['E'], at: null })
    const counted = keycapSvg({ keys: ['E'], at: null, count: 12 })
    // "+12": three figures, each 6 pixels, on a plate after the key.
    expect(counted.width - plain.width).toBe(KEYCAP.gap + 3 * 6 + 3)
    const ink = (svg: string) => (svg.match(/width="1" height="1" fill="#dce4e2"/g) ?? []).length
    expect(ink(counted.svg)).toBeGreaterThan(ink(plain.svg) + 20)
  })
})
