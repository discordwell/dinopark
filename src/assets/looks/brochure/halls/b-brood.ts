import { Cut, PI, tile, type V } from '../ink.ts'
import { K, pipe } from '../keeper.ts'
import { TUBS } from '../../../../core/data/halls.ts'
import type { Light } from '../press.ts'
import { bow, egg, glow, shade, slab, some, wet } from './b-lib.ts'

// The hatchery's: a dark room with a quilted tent in it, lit from inside; eight tubs of straw under eight lamps, one of them out.
const quilt = ['#b98154', '#a5653f', '#c49a68', '#8f5a3c'] as const
const straw = ['#b99a4c', '#d2b768'] as const
const HOOD = 1.72

function tub(m: Cut, x: number, z: number, n: number, dark: boolean): void {
  const r = TUBS.radius
  m.lathe((i, j) => (j === 2 ? K.bright : i % 5 === 1 ? '#66746f' : K.steel), [[0.04, r * 0.8, r * 0.8, x, z], [0.5, r, r, x, z], [0.62, r * 1.04, r * 1.04, x, z], [0.6, r * 0.93, r * 0.93, x, z]], 14, false)
  m.disc(straw[0], x, 0.53, z, r * 0.95, r * 0.95, 12, 0.05)
  for (let i = 0; i < 9; i++) { const a = some(n * 17 + i) * 2 * PI, d = 0.35 + 0.42 * some(n * 31 + i); m.at([x + d * Math.sin(a), 0.58, z + d * Math.cos(a)], a + 1.2, () => m.beam(straw[i % 2]!, [-0.2, 0, 0], [0.2, 0.05, 0.04], 0.05, 0.02)) }
  if (dark) return
  const eggs = 2 + (n % 3)
  for (let i = 0; i < eggs; i++) { const a = (i / eggs) * 2 * PI + n; egg(m, x + 0.34 * Math.sin(a), 0.72, z + 0.34 * Math.cos(a), 0.2 + 0.03 * some(n + i), 0.5 + 0.6 * some(n * 3 + i), a, i % 2 ? '#d5c79a' : '#dccfa4') }
}

export function broodShell(m: Cut): void {
  slab(m, '#3d3a34', 0, 0, 22, 22, 0)
  for (let i = 0; i < 22; i++) slab(m, i % 3 ? '#48423a' : '#38342e', -10.5 + i, 0, 0.94, 22, 0.004 + (i % 2) * 0.001)
  // Matting worn pale between the tubs and out to the wall.
  slab(m, '#6d5f48', 0, -1.1, 11.4, 1.5, 0.012)
  slab(m, '#6d5f48', 0, 5.6, 1.5, 5, 0.012)
  slab(m, '#2a2b28', 0, 0, 22, 22, 5)
  for (let x = -9; x <= 9; x += 3) m.box('#3a332b', x, 4.84, 0, 0.24, 0.32, 22)
  // The warm air's trunk down to the tent.
  m.box('#8d9288', 0, 4.3, -8.2, 1, 0.7, 5.6)
  for (const z of [-10.4, -8.6, -6.8]) m.box(K.iron, 0, 4.3, z, 1.08, 0.78, 0.08)
  m.beam('#8d9288', [0, 4.2, -5.5], [0, 2.9, -3.9], 0.8, 0.6)
  // The tent: poles, a ridge, eaves; quilt laid over in squares of what there was; its skirts tied up.
  const E = { x: 5.7, a: -5.5, b: 3.3, y: 2.28 }, R = { x: 3.3, z: -1.1, y: 3.15 }
  for (const x of [-E.x, 0, E.x]) for (const z of [E.a, E.b]) { m.box('#8a6a3c', x, E.y / 2, z, 0.1, E.y, 0.1); m.box(K.iron, x, 0.05, z, 0.26, 0.1, 0.26) }
  m.beam('#8a6a3c', [-R.x, R.y - 0.04, R.z], [R.x, R.y - 0.04, R.z], 0.1)
  for (const z of [E.a, E.b]) m.beam('#8a6a3c', [-E.x, E.y, z], [E.x, E.y, z], 0.08)
  const patch = (n: number, f: (u: number, v: number) => V, cols: number, rows: number): void => {
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const [u0, u1, v0, v1] = [i / cols, (i + 1) / cols, j / rows, (j + 1) / rows]
      m.quad(quilt[Math.floor(some(n + i * 5 + j * 13) * 4)]!, f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1))
    }
  }
  const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  const face = (n: number, p: V, q: V, r: V, s: V, cols: number, rows: number, sag = 0.12): void => patch(n, (u, v) => { const w = mix(mix(p, q, u), mix(s, r, u), v); return [w[0], w[1] - sag * 4 * v * (1 - v) * (0.6 + 0.4 * Math.sin(u * 9)), w[2]] }, cols, rows)
  const [nw, ne, se, sw]: [V, V, V, V] = [[-E.x, E.y, E.a], [E.x, E.y, E.a], [E.x, E.y, E.b], [-E.x, E.y, E.b]], [rw, re]: [V, V] = [[-R.x, R.y, R.z], [R.x, R.y, R.z]]
  face(1, nw, ne, re, rw, 9, 4)
  face(2, se, sw, rw, re, 9, 4)
  face(3, ne, se, re, re, 7, 3)
  face(4, sw, nw, rw, rw, 7, 3)
  const skirt = (a: V, b: V, n: number): void => { for (let i = 0; i < n; i++) { const [p, q] = [mix(a, b, i / n), mix(a, b, (i + 1) / n)], l = 0.24 + 0.2 * some(i + n * 3); m.quad(quilt[(i * 3 + n) % 4]!, [p[0], p[1] - l, p[2]], [q[0], q[1] - 0.24 - 0.2 * some(i + 1 + n * 3), q[2]], q, p) } }
  skirt(nw, ne, 12); skirt(se, sw, 12); skirt(ne, se, 9); skirt(sw, nw, 9)
  // The tubs with their lamps.
  let n = 0
  for (const z of TUBS.zs) for (const x of TUBS.xs) {
    const dark = x === TUBS.dark.x && z === TUBS.dark.z
    tub(m, x, z, n++, dark)
    if (!dark) shade(m, x, z, 2.7, HOOD, 0.3, '#5d6f5c', '#ffb45e')
  }
  // The one whose lamp is out: a shell broken from inside, its halves in the straw, and what came out of it went over the rim, wet.
  const D = TUBS.dark, Y = TUBS.young.hides
  m.at([D.x - 0.2, 0.68, D.z - 0.12], 0.5, () => m.lathe('#e9dfba', [[-0.16, 0.05, 0.05], [-0.1, 0.17, 0.17], [0.03, 0.22, 0.2]], 9, false), 1, 0.5)
  m.at([D.x + 0.26, 0.64, D.z + 0.22], 2.2, () => m.lathe('#dccfa4', [[-0.12, 0.08, 0.08], [0.02, 0.2, 0.17]], 8, false), 1, 1.3)
  for (let i = 0; i < 6; i++) m.at([D.x + some(i, -0.4, 0.5), 0.62, D.z + some(i + 9, -0.4, 0.45)], i, () => m.tri('#efe6c6', [-0.08, 0, 0.04], [0.09, 0.01, 0.02], [0, 0.08, -0.05]))
  wet(m, () => {
    m.disc('#5a5140', D.x + 0.98, 0.02, D.z + 0.52, 0.42, 0.3, 9, 0.25)
    for (let i = 0; i < 9; i++) { const t = (i + 1) / 10, s = i % 2 ? 0.09 : -0.09, x = D.x + 0.95 + (Y.x - D.x - 0.95) * t + s * 0.7, z = D.z + 0.5 + (Y.z - D.z - 0.5) * t - s; for (const a of [-0.55, 0, 0.55]) m.beam('#7a6f58', [x, 0.022, z], [x + 0.11 * Math.sin(0.86 + a), 0.022, z + 0.11 * Math.cos(0.86 + a)], 0.035, 0.004) }
  })
  // On the siren's wall: the room's heat, a dial each side, and the pipes that go to them.
  for (const s of [-1, 1]) {
    m.box(K.iron, s * 4.6, 2.5, 10.86, 2.5, 1.5, 0.2)
    m.box('#5a4a34', s * 4.6, 2.5, 10.75, 2.3, 1.3, 0.04)
    m.at([s * 4.6 - 0.45, 2.55, 10.72], 0, () => { m.disc(K.bone, 0, 0, 0, 0.5, 0.5, 16); m.disc(K.rust, 0, 0.004, -0.38, 0.05, 0.05, 6); m.beam(K.soot, [0, 0.01, 0.08], [0.3 * s, 0.01, -0.26], 0.05, 0.01) }, 1, 0, -PI / 2)
    for (let i = 0; i < 4; i++) { m.box(K.soot, s * 4.6 + 0.55, 2.98 - i * 0.3, 10.72, 0.7, 0.2, 0.03); glow(m, () => m.box(i === 3 && s < 0 ? '#38231a' : '#ff9a3c', s * 4.6 + 0.3, 2.98 - i * 0.3, 10.69, 0.09, 0.09, 0.02)) }
    pipe(m, K.lagging, s > 0 ? 5.9 : -10.8, s > 0 ? 10.8 : -5.9, 2.7, 10.7, 0.12, 6)
  }
  shade(m, -2.6, 9.4, 5, 3.5, 0.26, '#5d6f5c', '#ffc46c')
  bow(m, [-9, 4.6, 3], [-3.4, 3.1, -1], 0.5, K.soot, 0.03)
}

/** Seven lamps over seven tubs, and one bare one by the siren, for whoever comes to wind it. */
export const broodLamps = (): Light[] => [[-2.6, 3.4, 9.4, 2, undefined, 'hall'], ...tubLamps()]
const tubLamps = (): Light[] => TUBS.zs.flatMap((z) => TUBS.xs.map((x): Light => [x, HOOD - 0.1, z, 3, undefined, 'brood'])).filter((l) => !(l[0] === TUBS.dark.x && l[2] === TUBS.dark.z))

/** Cork and battens to over his head, and old whitewash. */
export function broodWall(m: Cut): void {
  m.surface = tile.cladding
  m.quad('#6f6a5c', [-2, 0, 0], [2, 0, 0], [2, 5, 0], [-2, 5, 0])
  m.surface = tile.enamel
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) m.quad(some(i * 7 + j) > 0.5 ? '#6b4c30' : '#5c4128', [-2 + i, 0.12 + j * 0.78, 0.03], [-1.03 + i, 0.12 + j * 0.78, 0.03], [-1.03 + i, 0.87 + j * 0.78, 0.03], [-2 + i, 0.87 + j * 0.78, 0.03])
  for (const x of [-1.52, 0.48]) m.box('#8a6a3c', x, 1.24, 0.05, 0.07, 2.48, 0.05)
  m.box('#8a6a3c', 0, 2.5, 0.06, 4, 0.09, 0.09)
  m.box(K.soot, 0, 0.06, 0.04, 4, 0.12, 0.08)
  pipe(m, '#c9bfa2', -2, 2, 2.95, 0.13, 0.09, 6)
  pipe(m, K.rust, -2, 2, 3.2, 0.1, 0.04, 5)
  for (const x of [-1.2, 1.2]) m.box(K.iron, x, 3.05, 0.1, 0.06, 0.5, 0.18)
  for (let i = 0; i < 3; i++) m.quad('#7f7a69', [-1.7 + i * 1.3, 3.5 + some(i) * 0.6, 0.006], [-0.8 + i * 1.3, 3.5 + some(i) * 0.6, 0.006], [-0.8 + i * 1.3, 4.3, 0.006], [-1.7 + i * 1.3, 4.2, 0.006])
}

export function broodPiece(m: Cut, own: number): void {
  if (own === 0) {
    // Drawers of eggs behind little windows, one drawn out.
    m.box('#51604f', 0, 1.08, 0.36, 3.3, 2.1, 0.7)
    m.box(K.iron, 0, 0.05, 0.36, 3.36, 0.1, 0.74)
    m.box(K.steel, 0, 2.16, 0.36, 3.4, 0.07, 0.78)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      const x = -1.2 + i * 0.8, y = 0.34 + j * 0.39, out = i === 2 && j === 2
      m.box(out ? K.soot : '#64755f', x, y, 0.72, 0.72, 0.34, 0.03)
      if (out) continue
      m.box(K.bright, x, y + 0.08, 0.75, 0.26, 0.04, 0.04)
      glow(m, () => m.box((i + j) % 7 === 3 ? '#2c1c14' : '#c8752c', x + 0.27, y - 0.09, 0.74, 0.05, 0.05, 0.02))
    }
    m.box('#64755f', 0.4, 1.0, 0.92, 0.72, 0.2, 0.04)
    m.box(straw[0], 0.4, 1.02, 0.8, 0.66, 0.06, 0.26)
    egg(m, 0.24, 1.16, 0.8, 0.12, 1.2, 0.4)
    egg(m, 0.55, 1.15, 0.81, 0.11, 1.4, 2)
    return
  }
  if (own === 1) {
    // An egg before a lamp: the shape in it is dark, and folded.
    m.box('#7d6a48', 0, 0.86, 0.38, 2.4, 0.08, 0.76)
    for (const x of [-1.1, 1.1]) for (const z of [0.1, 0.66]) m.box('#5f4c30', x, 0.42, z, 0.09, 0.84, 0.09)
    m.box(K.iron, -0.55, 1.12, 0.3, 0.5, 0.44, 0.3)
    glow(m, () => { m.at([-0.55, 1.18, 0.5], 0, () => m.lathe((_, j) => (j > 1 ? '#ffd58a' : '#ff9d45'), [[-0.2, 0.05, 0.05], [-0.13, 0.13, 0.1], [0, 0.17, 0.12], [0.14, 0.12, 0.09], [0.2, 0.03, 0.03]], 9)); m.at([-0.56, 1.15, 0.63], 0, () => { m.disc('#6b2412', 0, 0, 0, 0.085, 0.1, 8, 0.3); m.disc('#3c0f08', -0.02, 0.004, -0.045, 0.04, 0.035, 6) }, 1, 0, PI / 2) })
    m.box(K.steel, 0.5, 0.95, 0.38, 0.5, 0.1, 0.36)
    m.post(K.iron, 0.5, 1.1, 0.38, 0.03, 0.24)
    m.disc(K.bright, 0.5, 1.22, 0.38, 0.24, 0.2, 10)
    egg(m, 0.5, 1.33, 0.38, 0.12, 1.45, 0.7)
    for (let i = 0; i < 4; i++) m.box(['#efe6c6', '#d9cfae'][i % 2]!, 0.98, 0.915 + i * 0.012, 0.32, 0.3, 0.012, 0.4)
    return
  }
  if (own === 2) {
    // Whoever sat up with them.
    m.at([-0.25, 0, 0.78], 0.24, () => {
      m.box('#5b3a35', 0, 0.36, 0, 0.9, 0.34, 0.86)
      m.box('#6b4540', 0, 0.58, 0.04, 0.72, 0.16, 0.74)
      m.box('#5b3a35', 0, 0.98, -0.38, 0.9, 0.96, 0.18)
      for (const s of [-1, 1]) m.box('#5b3a35', s * 0.46, 0.66, 0.02, 0.16, 0.34, 0.86)
      // A blanket thrown back over one arm.
      m.quad('#3f6f72', [-0.6, 0.86, 0.42], [-0.3, 0.7, 0.44], [-0.3, 0.72, -0.24], [-0.6, 0.86, -0.28])
      m.quad('#3f6f72', [-0.6, 0.86, 0.42], [-0.6, 0.86, -0.28], [-0.66, 0.16, -0.2], [-0.68, 0.1, 0.5])
      for (let i = 0; i < 3; i++) m.box('#d9c98f', -0.655, 0.3 + i * 0.18, 0.12, 0.02, 0.04, 0.66)
    })
    m.post('#7d6a48', 0.78, 0.46, 0.7, 0.24, 0.05, 0.24, 10)
    for (const a of [0, 2.1, 4.2]) m.beam('#5f4c30', [0.78 + 0.12 * Math.sin(a), 0.44, 0.7 + 0.12 * Math.cos(a)], [0.78 + 0.22 * Math.sin(a), 0, 0.7 + 0.22 * Math.cos(a)], 0.04)
    m.post(K.bone, 0.7, 0.55, 0.64, 0.06, 0.12, 0.06, 8)
    m.at([0.86, 0.5, 0.78], 0.6, () => { m.box('#a33b2e', 0, 0, 0, 0.26, 0.03, 0.18); m.box('#efe6c6', 0, 0.02, 0, 0.24, 0.015, 0.17) })
    m.lathe('#a33b2e', [[0, 0.04, 0.04, 0.4, 1.28], [0.08, 0.1, 0.1, 0.4, 1.28], [0.17, 0.04, 0.04, 0.4, 1.28]], 8)
    bow(m, [0.4, 0.08, 1.28], [-0.1, 0.7, 0.9], 0.24, '#a33b2e', 0.014, 6)
    return
  }
  // Every egg of the house on one sheet, a stroke for each night, and where the strokes stop.
  m.box('#5f4c30', 0, 1.9, 0.03, 3.4, 1.7, 0.05)
  m.box('#e4dab6', 0, 1.9, 0.06, 3.24, 1.54, 0.02)
  for (let j = 0; j < 4; j++) {
    const y = 2.46 - j * 0.37, kept = [9, 11, 7, 10][j]!
    m.at([-1.38, y, 0.075], 0, () => m.disc(j === 2 ? '#a33b2e' : '#8f7f55', 0, 0, 0, 0.09, 0.12, 9), 1, 0, PI / 2)
    for (let i = 0; i < 14; i++) { m.box('#b9ad84', -1.1 + i * 0.19, y - 0.13, 0.073, 0.15, 0.008, 0.002); if (i < kept) m.beam('#20292a', [-1.1 + i * 0.19 - 0.02, y - 0.08, 0.076], [-1.1 + i * 0.19 + 0.03, y + 0.1, 0.076], 0.018, 0.004) }
  }
}
export const broodPieceLamps = (own: number): Light[] => (own === 1 ? [[-0.55, 1.25, 0.8, 2, undefined, 'brood']] : [])

/** Its hood hangs dark with a hoop round it to pull; pulled, it blinks and burns. */
export function broodThing(m: Cut): { still: Cut; hoop: Cut; lit: Cut } {
  const { x, z } = TUBS.dark, still = m, hoop = new Cut(m.press), lit = new Cut(m.press)
  shade(still, x, z, 2.7, HOOD, 0.3, '#5d6f5c', null)
  const n = 12, R = 0.6
  for (let i = 0; i < n; i++) { const [a, b] = [(i / n) * 2 * PI, ((i + 1) / n) * 2 * PI]; hoop.beam('#d9b45a', [x + R * Math.sin(a), 1.62, z + R * Math.cos(a)], [x + R * Math.sin(b), 1.62, z + R * Math.cos(b)], 0.05) }
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; hoop.beam(K.bone, [x + R * Math.sin(a), 1.62, z + R * Math.cos(a)], [x, 2.36, z], 0.018) }
  glow(lit, () => { lit.disc('#ffb45e', x, HOOD + 0.015, z, 0.29, 0.29, 9); lit.disc('#fff3cf', x, HOOD, z, 0.14, 0.14, 9) })
  return { still, hoop, lit }
}
/** How far its lamp has come up, 0 to 1. */
export const broodBurns = (since: number | null): number => (since === null ? 0 : since < 0.25 ? 0.7 : since < 0.5 ? 0.1 : since < 0.7 ? 0.8 : since < 0.95 ? 0.25 : Math.min(1, 0.5 + (since - 0.95) * 0.8))
