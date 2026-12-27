/**
 * R369: the keepers' lantern, lit from within, a hatch's lid on every side one comes from: by each door of a house their hatch lies in (hatchSign), and on each
 * of their gates. Where it hangs alone, the way down is behind it; with an arrow under it, that way along the wall.
 */
import { ink, tile, type Cut } from '../ink.ts'

/**
 * The keepers' mark for a hatch, as on its own wheel and on the map: a hand wheel, five spokes, its hub, and the knob one turns it by; lying flat, `r` across half. (Till 2026-12-27 a ring and three spokes: lit on a
 * lantern that was a car maker's star.)
 */
function lidMark(m: Cut, r: number): void {
  for (let i = 0; i < 12; i++) {
    const [a, b] = [(i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2]
    const p = (t: number, by: number): [number, number, number] => [Math.sin(t) * by, 0.004, Math.cos(t) * by]
    m.quad(ink, p(a, r), p(b, r), p(b, r * 0.76), p(a, r * 0.76))
  }
  const disc = (x: number, z: number, by: number): void => { for (let i = 0; i < 8; i++) { const [a, b] = [(i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2]; m.quad(ink, [x, 0.007, z], [x, 0.007, z], [x + Math.sin(a) * by, 0.007, z + Math.cos(a) * by], [x + Math.sin(b) * by, 0.007, z + Math.cos(b) * by]) } }
  disc(0, 0, r * 0.27)
  disc(r * 0.72, -r * 0.72, r * 0.2)
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + (i * Math.PI * 2) / 5, [s, c] = [Math.sin(a), Math.cos(a)], w = r * 0.085
    m.quad(ink, [c * w, 0.006, -s * w], [s * r * 0.8 + c * w, 0.006, c * r * 0.8 - s * w], [s * r * 0.8 - c * w, 0.006, c * r * 0.8 + s * w], [-c * w, 0.006, s * w])
  }
}

/** Its back against a wall at local z 0; `post`: on a post of its own, seen from all four sides. */
export function keepersLantern(m: Cut, post = false): void {
  const y = post ? 1.9 : 0.34, z = post ? 0 : 0.27
  if (post) m.post(ink, 0, 0.76, 0, 0.09, 1.52, 0.07, 6)
  else m.box(ink, 0, y, 0.03, 0.4, 0.3, 0.1)
  m.box(ink, 0, y, z, 0.66, 0.66, 0.44)
  for (const up of [y + 0.36, y - 0.36]) {
    m.box(ink, 0, up, z, 0.74, 0.09, 0.52)
    for (let i = 0; i < 5; i++) m.box('#ffc23d', -0.31 + i * 0.155, up, z, 0.075, 0.095, 0.53)
  }
  const face = (x: number, dz: number, yaw: number): void => m.at([x, y, z + dz], yaw, () => {
    const wide = yaw % Math.PI === 0, was = m.surface
    m.surface = m.night ? tile.lit : tile.enamel
    m.box('#ffffff', 0, 0, 0, wide ? 0.6 : 0.4, 0.6, 0.02)
    m.surface = was
    m.at([0, 0, 0.012], 0, () => lidMark(m, wide ? 0.28 : 0.19), 1, 0, Math.PI / 2)
  })
  face(0, 0.225, 0)
  face(0.335, 0, Math.PI / 2)
  face(-0.335, 0, -Math.PI / 2)
  if (post) face(0, -0.225, Math.PI)
}

/** R374 (far-6, 4123 to 4175: round a house of nests in the dark, "no door on two sides, no sign there of where it is"): the lantern on a blind wall, and under it, lit too, the way along the wall to the door. */
export function lanternAlong(m: Cut, left: boolean): void {
  keepersLantern(m)
  const side = left ? -1 : 1, was = m.surface
  m.box(ink, 0, -0.36, 0.09, 1.3, 0.44, 0.1)
  m.surface = m.night ? tile.lit : tile.enamel
  m.box('#ffffff', 0, -0.36, 0.145, 1.2, 0.34, 0.02)
  m.surface = was
  m.box(ink, -side * 0.14, -0.36, 0.16, 0.62, 0.1, 0.012)
  m.tri(ink, [side * 0.16, -0.23, 0.168], [side * 0.16, -0.49, 0.168], [side * 0.5, -0.36, 0.168])
  m.tri(ink, [side * 0.16, -0.49, 0.168], [side * 0.16, -0.23, 0.168], [side * 0.5, -0.36, 0.168])
}
