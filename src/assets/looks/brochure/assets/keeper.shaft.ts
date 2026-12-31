import { Cut, define, instance, PI, tile, type V } from '../kit.ts'
import { K, SECTION, plateOf, rib, round, rungs, shell, tide } from '../keeper.ts'
import { ROOM_ART } from '../../../../core/data/roomArt.ts'
import type { Press } from '../ink.ts'

// The foot of a hatch: the tunnel comes in from +Z, the blind wall at Z -1.5, the ladder up its round well to the pen's
// grade at Y 6. A lamp in the well's side lights the rungs, so the way up is the bright end of the tunnel.
const N = 16
export default define('keeper.shaft', (press, variant) => {
  const plate = Math.floor(variant / 10) % 10
  if (variant % 10 === 1) return little(press, plate)
  const m = new Cut(press)
  const S = SECTION
  // The tunnel's shell turned to run along Z, without its ceiling over the well.
  m.at([0, 0, 0.5], -PI / 2, () => {
    shell(m, 0.7, 2)
    shell(m, -2, 0.7, true)
    rib(m, 1.95, 0.2)
    rib(m, 0.7, 0.16)
    for (const s of [-1, 1]) m.tri(K.shade, [0.7, S.turn, s * S.wall], [0.7, S.ceiling, s * S.wall], [0.7, S.ceiling, s * S.flat])
  })
  // The ceiling round the well: from its ring out to the walls.
  const edge = (i: number): V => {
    const [x, , z] = round(1, i, N, 0)
    const k = Math.min(x === 0 ? Infinity : S.wall / Math.abs(x), z > 0 ? 1.2 / z : z < 0 ? 1.5 / -z : Infinity)
    return [x * k, S.ceiling, z * k]
  }
  for (let i = 0; i < N; i++) m.quad(K.shade, round(1, i, N, S.ceiling), round(1, i + 1, N, S.ceiling), edge(i + 1), edge(i))
  for (const [x, z] of [[1.5, 1.2], [-1.5, 1.2], [1.5, -1.5], [-1.5, -1.5]] as const) {
    // The square's corners, past the last sector that reaches a wall.
    const near = Array.from({ length: N }, (_, i) => edge(i)).filter((p) => p[0] * x > 0 && p[2] * z > 0)
    const side = near.reduce((a, b) => (Math.abs(b[2]) > Math.abs(a[2]) && Math.abs(Math.abs(b[0]) - 1.5) < 1e-6 ? b : a), near[0]!)
    const end = near.reduce((a, b) => (Math.abs(b[0]) > Math.abs(a[0]) && Math.abs(Math.abs(b[2]) - Math.abs(z)) < 1e-6 ? b : a), near[0]!)
    m.tri(K.shade, side, end, [x, S.ceiling, z])
  }
  m.surface = tile.cladding
  m.quad(K.concrete, [-S.wall, 0, -1.5], [S.wall, 0, -1.5], [S.wall, 3, -1.5], [-S.wall, 3, -1.5])
  m.surface = tile.enamel
  m.quad(K.green, [-S.wall, 0, -1.49], [S.wall, 0, -1.49], [S.wall, S.dado, -1.49], [-S.wall, S.dado, -1.49])
  tide(m, -S.wall, S.wall, -1.484, 0.52, K.moss, K.lagging)
  // The ring the well stands on, and the well: dark cast rings with a joint, streaked where the rain gets in.
  const lip = 1.02
  for (let i = 0; i < N; i++) {
    const [a, b] = [round(lip, i, N, 2.94), round(lip, i + 1, N, 2.94)]
    const [c, d] = [round(1.34, i, N, 2.94), round(1.34, i + 1, N, 2.94)]
    m.quad(K.ochre, a, b, d, c)
    m.quad(K.iron, c, d, [d[0], 3.02, d[2]], [c[0], 3.02, c[2]])
    const up = (r: number, y0: number, y1: number, col: string) => m.quad(col, round(r, i, N, y0), round(r, i + 1, N, y0), round(r, i + 1, N, y1), round(r, i, N, y1))
    for (const [y0, y1] of [[2.94, 3.95], [4.0, 4.95], [5.0, 6.05]] as const) up(lip, y0, y1, i % 5 === 2 ? K.soot : K.joint)
    for (const y of [3.95, 4.95]) up(lip + 0.01, y, y + 0.05, K.soot)
    if (i % 4 === 1) {
      const w: V[] = [round(lip - 0.01, i + 0.3, N, 4.3), round(lip - 0.01, i + 0.5, N, 4.3), round(lip - 0.01, i + 0.8, N, 6), round(lip - 0.01, i + 0.1, N, 6)]
      m.quad(K.moss, w[0]!, w[1]!, w[2]!, w[3]!)
    }
  }
  rungs(m, 0, -0.8, 0, 5.9)
  cage(m)
  for (const y of [1.4, 2.8, 4.4]) m.box(K.iron, 0, y, -0.9, 0.7, 0.06, 0.16)
  // The well's lamp, and the wet the hatch lets in.
  m.surface = tile.interlock
  m.box(K.amber, 0.62, 3.6, 0.62, 0.2, 0.34, 0.2)
  m.surface = tile.enamel
  for (const y of [3.4, 3.8]) m.box(K.iron, 0.62, y, 0.62, 0.28, 0.05, 0.28)
  m.surface = tile.pond
  m.disc(K.water, 0.1, 0.07, 0.15, 0.8, 0.6, 11, 0.12)
  m.surface = tile.enamel
  // What is over your head: its plate and its name (nameSpots) either side of the ladder.
  plateOf(m, plate, -0.88, 1.78, -1.46, 0.66)
  return instance(m.finish(false))
}, (_clip, _t, variant) => (variant % 10 === 1 ? [[0, 3.9, -0.3, 1.9, undefined, 'exit']] : [[0.3, 3.3, 0.4, 3, undefined, 'tunnel']]))

/** Rungs all round whoever goes down, whichever way he looks: pale hoops up the dark well on six rails, one of them where his hand is (core/view/roomView.ts railHand). */
function cage(m: Cut) {
  const { radius: r, every, from, to, rail } = ROOM_ART.cage, n = 10, in_ = r - 0.02, was = m.surface
  m.surface = tile.enamel
  // Only what is seen from inside it: of a rail its face and its two sides, of a hoop its face and its worn top.
  for (const a of [rail, 1.35, 2.2]) for (const s of [-1, 1]) m.at([Math.sin(s * a) * r, 0, Math.cos(a) * r], s * a, () => {
    const h = 0.0225, face = (x: number, z: number, x1: number, z1: number): void => m.quad(K.bone, [x, 3, z], [x1, 3, z1], [x1, to, z1], [x, to, z])
    face(h, -h, -h, -h)
    face(-h, -h, -h, h)
    face(h, h, h, -h)
  })
  for (let y = from; y < to; y += every) for (let i = 0; i < n; i++) {
    // Open at the back, where the ladder stands.
    const a = -2.35 + (4.7 * i) / n, b = -2.35 + (4.7 * (i + 1)) / n, p = (t: number, k: number, h: number): V => [Math.sin(t) * k, y + h, Math.cos(t) * k]
    m.quad(K.lagging, p(a, in_, -0.026), p(b, in_, -0.026), p(b, in_, 0.022), p(a, in_, 0.022))
    m.quad(K.bone, p(a, in_, 0.022), p(b, in_, 0.022), p(b, r + 0.03, 0.022), p(a, r + 0.03, 0.022))
  }
  m.surface = was
}

/**
 * 2026-12-24, on the island's night (ROOM_ART.foot): a little room at the foot of a hatch, four metres wide, its ladder standing free in the middle of it to be walked round and seen from every
 * side, pale, under a well with a lamp in its throat; on the wall past it, large, whose pen is overhead. Whoever looks down the tunnel sees it as the one light place at the end.
 */
function little(press: Press, plate: number) {
  const m = new Cut(press), S = SECTION, F = ROOM_ART.foot, [w, back, front] = [F.half, -F.past, F.toRoom]
  // The tunnel's own section from here to the hall's side.
  m.at([0, 0, 0], -PI / 2, () => { shell(m, front, ROOM_ART.shaft.toRoom); rib(m, ROOM_ART.shaft.toRoom - 0.05, 0.2) })
  // The wall it opens in.
  m.surface = tile.cladding
  for (const s of [-1, 1]) {
    m.quad(K.concrete, [s * S.wall, 0, front], [s * w, 0, front], [s * w, 3, front], [s * S.wall, 3, front])
    m.quad(K.concrete, [s * w, 0, back], [s * w, 0, front], [s * w, 3, front], [s * w, 3, back])
    m.tri(K.concrete, [s * S.wall, S.turn, front], [s * S.wall, 3, front], [s * S.flat, 3, front])
  }
  m.quad(K.concrete, [-w, 0, back], [w, 0, back], [w, 3, back], [-w, 3, back])
  m.surface = tile.enamel
  for (const s of [-1, 1]) {
    m.quad(K.green, [s * (w - 0.01), 0, back], [s * (w - 0.01), 0, front], [s * (w - 0.01), S.dado, front], [s * (w - 0.01), S.dado, back])
    m.box(K.ochre, s * (w - 0.02), S.dado, (back + front) / 2, 0.03, 0.07, front - back)
    m.box(K.iron, s * (S.wall + 0.02), 1.5, front - 0.04, 0.14, 3, 0.14)
  }
  m.quad(K.green, [-w, 0, back + 0.01], [w, 0, back + 0.01], [w, S.dado, back + 0.01], [-w, S.dado, back + 0.01])
  m.box(K.ochre, 0, S.dado, back + 0.02, 2 * w, 0.07, 0.03)
  tide(m, -w, w, back + 0.016, 0.42, K.moss, K.lagging)
  // The floor: a grating in the middle, worn bright round the ladder's foot.
  m.quad(K.joint, [-w, 0.005, back], [w, 0.005, back], [w, 0.005, front], [-w, 0.005, front])
  for (let i = 0; i < 17; i++) m.box(i % 4 ? K.steel : K.bright, 0, 0.03, back + 0.35 + i * 0.22, 2.5, 0.03, 0.1)
  m.surface = tile.pond
  m.disc(K.water, 0.2, 0.052, 0.1, 0.9, 0.7, 11, 0.14)
  m.surface = tile.enamel
  // The ceiling round the well, its ring, and the well up to the lid.
  const lip = 1.02, up = (r: number, y0: number, y1: number, i: number, col: string): void => m.quad(col, round(r, i, N, y0), round(r, i + 1, N, y0), round(r, i + 1, N, y1), round(r, i, N, y1))
  const out = (i: number): V => { const [x, , z] = round(1, i, N, 0), k = Math.min(x === 0 ? Infinity : w / Math.abs(x), z > 1e-9 ? front / z : z < -1e-9 ? back / z : Infinity); return [x * k, S.ceiling, z * k] }
  for (let i = 0; i < N; i++) {
    m.quad(K.shade, round(1, i, N, S.ceiling), round(1, i + 1, N, S.ceiling), out(i + 1), out(i))
    m.quad(K.ochre, round(lip, i, N, 2.94), round(lip, i + 1, N, 2.94), round(1.3, i + 1, N, 2.94), round(1.3, i, N, 2.94))
    for (const [y0, y1] of [[2.94, 3.95], [4.0, 4.95], [5.0, 6.05]] as const) up(lip, y0, y1, i, i % 5 === 2 ? K.soot : K.joint)
    for (const y of [3.95, 4.95]) up(lip + 0.01, y, y + 0.05, i, K.soot)
  }
  for (const x of [-w, w]) for (const z of [back, front]) { const p = Array.from({ length: N }, (_, i) => out(i)).filter((q) => q[0] * x > 0 && q[2] * z > 0), a = p.find((q) => Math.abs(Math.abs(q[0]) - w) < 1e-6), b = p.find((q) => Math.abs(q[2] - z) < 1e-6); if (a !== undefined && b !== undefined) m.tri(K.shade, a, b, [x, S.ceiling, z]) }
  // The ladder: broad pale stiles, a band of ochre at the height of the eye, each rung worn.
  const r = F.rails - 0.04, at = -0.8
  for (const s of [-1, 1]) { m.box(K.bone, s * r, 2.95, at, 0.08, 5.9, 0.1); for (const y of [1.45, 1.75]) m.box(K.ochre, s * r, y, at, 0.09, 0.14, 0.11); m.box(K.iron, s * r, 0.05, at, 0.26, 0.1, 0.3) }
  for (let y = 0.3; y < 5.9; y += 0.3) m.box(K.bright, 0, y, at, 2 * r, 0.055, 0.06)
  for (const y of [3.1, 4.6]) for (const s of [-1, 1]) m.beam(K.iron, [s * r, y, at], [s * r * 1.3, y + 0.05, at - 0.36], 0.05)
  cage(m)
  // A ring of lamps in the throat of the well: it burns whatever else is out.
  m.surface = tile.interlock
  for (let i = 0; i < N; i += 2) up(lip - 0.02, 3.36, 3.56, i, '#d9ffe2')
  // And what of its light lies on the floor.
  m.surface = tile.enamel
  plateOf(m, plate, 0, 1.52, back + 0.03, 1)
  return instance(m.finish(false))
}
