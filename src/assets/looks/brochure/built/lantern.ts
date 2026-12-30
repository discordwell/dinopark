/**
 * R369: the keepers' lantern, lit from within, their paw on every side one comes from: by each door of a house their way down lies in (hatchSign), and on each
 * of their gates. Where it hangs alone, the way down is behind it; with an arrow under it, that way along the wall.
 */
import { ink, tile, type Cut } from '../ink.ts'

/**
 * The keepers' mark: the paw that is on the round doors by day (staffway/ends.ts) and by night (gate.round), lying flat, `r` across half. (Till 2026-12-30 the hand wheel of the hatches, which are no more: "one sign for one thing, by day and by night".)
 */
function pawMark(m: Cut, r: number): void {
  const print = (x: number, z: number, w: number, h: number, lean: number, y: number): void => {
    const [s, c] = [Math.sin(lean), Math.cos(lean)], at = (k: number): [number, number, number] => { const a = (k / 10) * Math.PI * 2, u = Math.sin(a) * w, v = Math.cos(a) * h; return [(x + u * c + v * s) * r, y, (z - u * s + v * c) * r] }
    for (let k = 0; k < 10; k++) m.tri(ink, [x * r, y, z * r], at(k), at(k + 1))
  }
  print(0, 0.38, 0.52, 0.34, 0, 0.004)
  print(0, 0.22, 0.36, 0.38, 0, 0.005)
  for (const s of [-1, 1]) {
    print(s * 0.62, -0.14, 0.19, 0.28, -s * 0.5, 0.004)
    print(s * 0.23, -0.5, 0.2, 0.29, -s * 0.18, 0.004)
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
    m.at([0, 0, 0.012], 0, () => pawMark(m, wide ? 0.27 : 0.18), 1, 0, Math.PI / 2)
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
