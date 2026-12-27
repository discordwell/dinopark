/**
 * R430: the glass in the doors of a car that does not go, and what they leave on it. In a door's leaf: local +X runs from the hinge back along the door (mirrored by `s`), +Z is outside; the glass stands from the sill up to
 * the frame. It is a lit night's glass: what is drawn of it is its glints, the rain on it, its cracks and its stumps, and the rest is seen through. The breath and the streak lie on it as pieces of their own, in the plane of
 * z 0, facing +Z.
 */
import { type Cut, random } from '../ink.ts'

const sky = '#33474f', glint = '#6f939b', wet = '#a9c3c0', dew = '#8ba5a5', deep = '#4d676c', white = '#cfe0da'

/** The slanted front of the window, its foot and its head, and its back. */
const W = { front: [0.03, 0.262], back: 1.235, foot: 0.262, head: 1.03 } as const
/** The window's front edge at a height. */
const frontAt = (y: number): number => W.front[0] + ((W.front[1] - W.front[0]) * (y - W.foot)) / (W.head - W.foot)

/** `state`: 0 whole, 1 cracked, 2 gone but for what stands in its frame. */
export function pane(m: Cut, s: number, state: 0 | 1 | 2): void {
  const rand = random(77 + state), z = 0.006
  const tri = (paint: string, a: readonly [number, number], b: readonly [number, number], c: readonly [number, number]): void => m.tri(paint, [s * a[0], a[1], z], [s * b[0], b[1], z], [s * c[0], c[1], z])
  const line = (paint: string, a: readonly [number, number], b: readonly [number, number], w: number): void => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dx, dy) || 1, [nx, ny] = [(-dy / l) * w * 0.5, (dx / l) * w * 0.5]
    m.quad(paint, [s * (a[0] - nx), a[1] - ny, z], [s * (b[0] - nx), b[1] - ny, z], [s * (b[0] + nx), b[1] + ny, z], [s * (a[0] + nx), a[1] + ny, z])
  }
  if (state === 2) {
    // Teeth of it all round the frame, longest at the foot.
    for (let i = 0; i < 13; i++) { const x = 0.05 + (i / 13) * 1.18, h = 0.04 + 0.13 * rand() * rand(); tri(i % 3 ? glint : white, [x, W.foot - 0.01], [x + 0.095, W.foot - 0.01], [x + 0.02 + 0.05 * rand(), W.foot + h]) }
    for (let i = 0; i < 6; i++) { const y = W.foot + 0.06 + i * 0.115; tri(glint, [W.back + 0.005, y], [W.back + 0.005, y + 0.09], [W.back - 0.03 - 0.09 * rand(), y + 0.03 + 0.05 * rand()]) }
    for (let i = 0; i < 5; i++) { const x = 0.34 + i * 0.17; tri(glint, [x, W.head], [x + 0.11, W.head], [x + 0.05, W.head - 0.03 - 0.07 * rand()]) }
    return
  }
  // The low sky lies on it in three slivers, and the rain in beads and short runs.
  for (const [x, w] of [[0.42, 0.008], [0.455, 0.004], [0.93, 0.006]] as const) line(sky, [x, W.foot + 0.03], [x + 0.2, W.head - 0.05], w)
  for (let i = 0; i < 46; i++) {
    const y = W.foot + 0.03 + rand() * (W.head - W.foot - 0.08), x = frontAt(y) + 0.03 + rand() * (W.back - frontAt(y) - 0.06), w = 0.0035 + 0.004 * rand()
    m.quad(i % 4 ? glint : wet, [s * (x - w), y, z], [s * x, y - w * 1.5, z], [s * (x + w), y, z], [s * x, y + w * 1.2, z])
    if (i % 7 === 0) line(deep, [x, y], [x + 0.006, y + 0.05 + 0.09 * rand()], 0.004)
  }
  if (state === 1) {
    // Met by a head: a star, and rings about it.
    const at = [0.8, 0.66] as const, rays = 11
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * 2 * Math.PI + 0.3 * rand(), l = 0.2 + 0.26 * rand(), end = [at[0] + Math.cos(a) * l * 1.2, Math.min(W.head, Math.max(W.foot, at[1] + Math.sin(a) * l))] as const, mid = [(at[0] + end[0]) / 2 + 0.03 * (rand() - 0.5), (at[1] + end[1]) / 2 + 0.03 * (rand() - 0.5)] as const
      line(white, at, mid, 0.009); line(wet, mid, end, 0.005)
    }
    for (const r of [0.07, 0.15]) for (let i = 0; i < rays; i++) { if (rand() < 0.3) continue; const a = (i / rays) * 2 * Math.PI, b = ((i + 1) / rays) * 2 * Math.PI; line(wet, [at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r], [at[0] + Math.cos(b) * r * 1.08, at[1] + Math.sin(b) * r * 1.08], 0.005) }
  }
}

/** A breath on the glass, in fine drops: 0 as it comes, 1 half, 2 all of it. */
export function breath(m: Cut, stage: 0 | 1 | 2): void {
  const rand = random(311), [rx, ry] = [[0.06, 0.045], [0.095, 0.07], [0.125, 0.095]][stage] as [number, number], step = 0.0056, h = 0.0021
  // Fine as a mist, a drop to a dot of the picture at half a metre: close together in its middle, thin at its edge, ragged, and lower than it is wide.
  for (let y = -ry * 1.2; y < ry * 1.2; y += step) for (let x = -rx * 1.2; x < rx * 1.2; x += step) {
    const r = Math.hypot(x / rx, (y + 0.1 * ry) / ry) + 0.16 * Math.sin(5 * Math.atan2(y, x) + stage), full = 1.06 - r
    if (rand() > full * 1.25) continue
    const [u, v, w] = [x + step * 0.5 * (rand() - 0.5), y + step * 0.5 * (rand() - 0.5), h * (0.85 + 0.6 * rand())]
    m.quad(full > 0.55 ? (rand() < 0.3 ? white : wet) : rand() < 0.5 ? dew : glint, [u - w, v - w, 0], [u + w, v - w, 0], [u + w, v + w, 0], [u - w, v + w, 0])
  }
}

/** A hand's breadth of the wet its nose has drawn along the glass, one of three; the runs that go down from it. */
export function streak(m: Cut, which: number): void {
  const rand = random(900 + which), n = 7, wide = 0.15
  let y = 0
  for (let i = 0; i < n; i++) {
    const x0 = (i / n - 0.5) * wide, x1 = ((i + 1) / n - 0.5) * wide + 0.004, to = y + 0.012 * (rand() - 0.5), h = 0.017 + 0.009 * rand()
    m.quad(i % 3 === 1 ? dew : glint, [x0, y - h, 0], [x1, to - h, 0], [x1, to + h, 0], [x0, y + h, 0])
    m.quad(wet, [x0, y + h * 0.72, 0.001], [x1, to + h * 0.6, 0.001], [x1, to + h, 0.001], [x0, y + h * 1.05, 0.001])
    if (rand() < 0.42) { const x = (x0 + x1) / 2, l = 0.03 + 0.1 * rand(); m.quad(dew, [x - 0.0035, y - h - l, 0], [x + 0.0035, y - h - l, 0], [x + 0.003, y - h, 0], [x - 0.003, y - h, 0]); m.quad(white, [x - 0.005, y - h - l - 0.008, 0.001], [x + 0.005, y - h - l - 0.008, 0.001], [x + 0.004, y - h - l + 0.004, 0.001], [x - 0.004, y - h - l + 0.004, 0.001]) }
    y = to
  }
}
