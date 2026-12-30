/** What of a tunnel is seen on the ground: a yard's stone arch, the round door in a pen, and here and there an iron grate in the grass. And the cart a keeper goes with. */
import { type Cut, type V, PI, blue, cream, gold, ink, lemon, mint, orange, paper, sea, tile } from '../ink.ts'
import { flat } from '../terrain.ts'
import { ochre, steel, tyre, zinc } from '../works.ts'
import type { Door, Mouth, Quarter } from './seam.ts'
import { under } from './under.ts'

const dark = '#092535', night = '#061929', sandstone = '#dba56b', stone = '#f7d59a', turf = '#70bc66'

function shine(m: Cut, draw: () => void) {
  const before = m.surface
  m.surface = tile.evening
  draw()
  m.surface = before
}

type Point = readonly [x: number, z: number]

// Set the two ends a little towards the eye. Transform the hole along
// with the stonework, but let under see the square's own axes.
function site(m: Cut, turn: Quarter, x: number, z: number, angle: number) {
  const yaw = turn === 3 ? -angle : angle, s = Math.sin(yaw), c = Math.cos(yaw)
  const place = ([u, v]: Point): Point => [x + u * c + v * s, z - u * s + v * c]
  const set = (cut: Cut, draw: (cut: Cut) => void) => cut.at([x, 0, z], yaw, () => draw(cut))
  return {
    place,
    above: (draw: (cut: Cut) => void) => set(m, draw),
    below: (hole: Point[], draw: (cut: Cut) => void) => under(m, turn, hole.map(place), (cut) => set(cut, draw)),
  }
}

// The same voussoirs around the open arch and the closed one.
function arch(r: number, spring: number, z: number, foot = 0, count = 13): V[] {
  const row: V[] = [[-r, foot, z]]
  for (let i = 0; i <= count; i++) {
    const a = PI * i / count
    row.push([-r * Math.cos(a), spring + r * Math.sin(a), z])
  }
  row.push([r, foot, z])
  return row
}

function join(m: Cut, col: string, a: V[], b: V[]) {
  for (let i = 1; i < a.length; i++) m.quad(col, a[i - 1]!, a[i]!, b[i]!, b[i - 1]!)
}

function fill(m: Cut, col: string, row: V[]) {
  for (let i = 2; i < row.length; i++) m.tri(col, row[0]!, row[i - 1]!, row[i]!)
}

function masonry(m: Cut, r: number, spring: number, w: number) {
  const rim = (dr: number, z: number) => arch(r + dr * w, spring, z * w)
  join(m, sandstone, rim(1, -0.8), rim(1, -0.11))
  join(m, blue, rim(1.015, -0.65), rim(1.015, -0.21))
  join(m, mint, rim(1.015, -0.21), rim(1.015, -0.13))
  join(m, stone, rim(1, -0.11), rim(0.89, 0))
  const outer = rim(0.89, 0), inner = rim(0.12, 0)
  for (let i = 1; i < outer.length; i++) {
    const a = outer[i - 1]!, b = outer[i]!, c = inner[i]!, d = inner[i - 1]!
    m.quad(i % 3 === 0 ? '#ffebbf' : paper, a, b, c, d)
    if (i === 1 || i === outer.length - 1) continue
    const seam = ([x, y]: V, [u, v]: V): V => [x + (u - x) * 0.042, y + (v - y) * 0.042, 0.025]
    m.quad(sandstone, [a[0], a[1], 0.025], seam(a, b), seam(d, c), [d[0], d[1], 0.025])
  }
  join(m, '#f6bf72', inner, rim(0, -0.13))
  join(m, '#946045', rim(0, -0.13), rim(0, -0.8))
  // A projecting wedge locks the crown.
  const key = (z: number): V[] => {
    const p = (x: number, h: number): V => [x * w, spring + r + h * w, z]
    return [p(-0.32, -0.1), p(-0.55, 1.09), p(0.55, 1.09), p(0.32, -0.1)]
  }
  join(m, ochre, key(-0.41 * w), key(0.16 * w))
  fill(m, gold, key(0.16 * w))
  for (const s of [-1, 1]) {
    const x = s * (r + w * 0.5)
    m.box(sandstone, x, 0.26 * w, -0.34 * w, 1.16 * w, 0.52 * w, 1.05 * w)
    m.box(stone, x, 0.54 * w, -0.34 * w, 1.26 * w, 0.15 * w, 1.12 * w)
    m.box(sea, x, spring * 0.82, 0.11 * w, 0.58 * w, 1.04 * w, 0.36 * w)
    m.box(blue, x, spring * 0.82 + 0.52 * w, 0.14 * w, 0.72 * w, 0.12 * w, 0.54 * w)
    shine(m, () => m.box(lemon, x, spring * 0.82, 0.28 * w, 0.36 * w, 0.81 * w, 0.22 * w))
  }
}

function leaves(m: Cut, x: number, y: number, z: number, size: number) {
  m.at([x, y, z], x + z, () => {
    for (let i = 0; i < 7; i++) m.at([0, 0, 0], i * PI * 2 / 7, () => {
      const tip: V = [0, 0.6 + (i % 3) * 0.38, 1.25 - (i % 3) * 0.32]
      m.tri('#208451', [-0.48, 0, 0], [0, 0.47, 0.29], tip)
      m.tri(i % 2 ? '#addb44' : '#71c342', [0, 0.47, 0.29], [0.48, 0, 0], tip)
    })
  }, size)
}

// A few of the zoo's red and gold flowers in the leaves.
function flowers(m: Cut, x: number, y: number, z: number, size: number) {
  leaves(m, x, y, z, size)
  for (const [u, v, h, col] of [[-0.38, 0.19, 0.76, '#ff5540'], [0.22, 0.43, 0.9, gold], [0.36, -0.25, 1.13, '#ff7143']] as const) {
    m.at([x + u * size, y + h * size, z + v * size], 0, () => {
      m.lathe(col, [[-0.42, 0.08, 0.08], [0, 0.31, 0.31]], 5, false)
      m.disc(col, 0, 0, 0, 0.31, 0.31, 5)
      m.disc(lemon, 0, 0.03, 0, 0.16, 0.16, 5)
    }, size)
  }
}

// A barrow of fresh browse. The handle is behind it, towards the keeper.
export function cart(m: Cut) {
  m.disc('#193448', 0, 0.01, 0, 1.03, 1.39, 10)
  m.box(steel, 0, 0.48, 0, 1.61, 0.26, 2.41)
  for (const s of [-1, 1]) {
    for (const z of [-0.84, 0.84]) m.at([s * 0.86, 0.4, z], 0, () => {
      m.post(tyre, 0, 0, 0, 0.4, 0.28, 0.4, 9)
      m.disc(cream, 0, 0.15, 0, 0.23, 0.23, 9)
      m.disc(steel, 0, 0.16, 0, 0.105, 0.105, 7)
    }, 1, -s * PI / 2)
    m.beam(ink, [s * 0.68, 0.61, -1], [s * 0.68, 1.35, -1.87], 0.12)
  }
  m.box(gold, 0, 1.35, -1.87, 1.55, 0.14, 0.15)
  m.box(orange, 0, 0.99, 0, 1.85, 0.78, 2.48)
  for (const s of [-1, 1]) m.box(ochre, 0, 0.93, 0.86 * s, 1.91, 0.73, 0.17)
  m.box(gold, 0, 1.38, 0, 2, 0.19, 2.59)
  m.box('#98442b', 0, 1.48, 0, 1.67, 0.06, 2.27)
  m.box('#e49345', 0.05, 1.81, 0.45, 1.48, 0.81, 1.12)
  for (const s of [-1, 1]) m.box(cream, 0.05 + s * 0.49, 1.83, 0.45, 0.15, 0.84, 1.18)
  leaves(m, -0.27, 1.42, -0.53, 0.86)
  leaves(m, 0.37, 1.39, -0.69, 0.59)
}

function portal(m: Cut) {
  // Grass comes right over the arch and down to the back of the yard square.
  const brow = arch(9.32, 4.4, -2.2)
  const sod = arch(9.56, 4.79, -2.53)
  const bank = arch(9.15, 3.72, -5.27).map(([x, y, z]): V => [x, y * 0.89, z - y * 0.13])
  const toe = arch(8.56, 0.25, -9.67).map(([x, y, z]): V => [x, y * 0.14, z - y * 0.12])
  join(m, '#996441', brow, sod)
  m.surface = tile.mound
  join(m, turf, sod, bank)
  join(m, turf, bank, toe)
  fill(m, turf, toe)
  m.surface = tile.enamel
  for (const s of [-1, 1]) {
    leaves(m, s * 9.1, 0, -1.68, 0.91)
    leaves(m, s * 8.96, 0, -4.23, 0.86)
    flowers(m, s * 5.4, 11.16, -3.02, 1.55)
    flowers(m, s * 8.44, 0.04, 1.94, 1.52)
    leaves(m, s * 7.14, 0.04, 3.12, 1.22)
  }
  masonry(m, 6.7, 4.4, 2.62)
  // Rings seen one behind another, falling away into the tunnel.
  const tunnel = [
    arch(6.7, 4.4, -2.09), arch(5.77, 3.75, -2.91), arch(5.41, 3.51, -2.94),
    arch(4.11, 2.93, -4.28), arch(3.88, 2.77, -4.3), arch(2.86, 1.98, -5.42),
  ]
  for (const [i, col] of ['#305868', '#fbce83', '#19394d', '#db9e5a', dark].entries())
    join(m, col, tunnel[i]!, tunnel[i + 1]!)
  fill(m, night, tunnel.at(-1)!)
  for (const z of [-2.8, -4.21]) {
    const h = z < -3 ? 6.74 : 9.34
    shine(m, () => {
      m.box(lemon, 0, h, z, h / 4, 0.29, 0.37)
      for (const s of [-1, 1]) m.box(lemon, s * (z < -3 ? 3.79 : 5.38), h * 0.26, z + 0.2, 0.38, 0.99, 0.38)
    })
  }
}

export function mouth(m: Cut, d: Mouth) {
  const side = d.yard === 'front' ? 0 : d.yard === 'left' ? -1 : 1
  const gate = site(m, d.turn, side * 1.62, side ? 5.13 : -0.34, side ? 0.068 : 0.16)
  gate.above(portal)
  const lip = side ? 5.83 : 7.41, w = 6.7
  const at = (x: number, z: number): V => {
    const [u, v] = gate.place([x, z])
    return [u, 0.04, v]
  }
  const a = at(-w, lip), b = at(w, lip)
  if (!side) m.quad('#d0aa7f', a, b, [8, 0.03, 12], [-8, 0.03, 12])
  else {
    const near = side < 0 ? a : b, far = side < 0 ? b : a
    const bend: V = [side * 7.82, 0.04, 11.98], edge: V = [side * 12, 0.04, 8]
    m.tri('#d0aa7f', near, far, bend)
    m.tri('#d0aa7f', near, bend, edge)
    m.quad('#d0aa7f', edge, [side * 12, 0.04, -8], at(side * w, 0), near)
  }
  // Keep the wheels and the part of the ramp under them in the round.
  // Draw the part beyond the sill through the opening in the lawn.
  const crest = lip - 1.16, slope = 0.14
  const y = (z: number) => 0.045 + slope * z
  gate.below([[-w, -5.5], [w, -5.5], [w, 0.6], [-w, 0.6]], (cut) => {
    const stations = [[-5.42, 2.86], [-4.28, 4.11], [-2.91, 5.77], [-2.09, w], [0, w], [1.56, w], [crest, w], [lip, w]] as const
    const row = (i: number, u: number, h = 0): V => {
      const [z, width] = stations[i]!
      return [width * u, (z === lip ? 0.045 : y(z)) + h, z]
    }
    for (let i = 1; i < stations.length; i++) {
      const band = (col: string, u: number, v: number, h = 0) =>
        cut.quad(col, row(i - 1, u, h), row(i, u, h), row(i, v, h), row(i - 1, v, h))
      band([dark, '#503d35', '#7d5045', '#a5734e', '#bc875a', '#eac48e', '#ffdd99'][i - 1]!, -1, 1)
      for (const s of [-1, 1]) {
        if (i > 2) band(i > 5 ? '#d19d70' : '#875338', s * 0.2, s * 0.3, 0.015)
        const x = s * 0.92
        cut.quad(steel, row(i - 1, x), row(i, x), row(i, x, 0.4), row(i - 1, x, 0.4))
        band(i < 4 ? zinc : stone, x, s, 0.4)
        const ground = (index: number): V => {
          const [u, , z] = row(index, s)
          return [u, 0, z]
        }
        cut.quad(sandstone, row(i - 1, s, 0.4), row(i, s, 0.4), ground(i), ground(i - 1))
        if (i === stations.length - 1) cut.quad(steel, row(i, x), row(i, x, 0.4), row(i, s, 0.4), row(i, s))
      }
    }
    // The throat remains dark at eye level, behind the slope.
    cut.panel(night, 0, -0.4, -5.42, 5.72, 0.8)
    for (const s of [-1, 1]) {
      const x = 6.39 * s
      for (const z of [crest, 0.42, -1.9]) cut.box(sea, x, y(z) + 1.02, z, 0.27, 1.24, 0.27)
      cut.beam(gold, [x, y(crest) + 1.62, crest + 0.12], [x, y(-2) + 1.62, -2], 0.28)
    }
    cut.at([d.turn === 3 ? -3.01 : -0.56, y(2.1), 2.1], PI, () => cart(cut), 1.81, 0, Math.atan(slope))
  })
}

// A paw in cream enamel and a plain brass pull.
function paw(m: Cut) {
  m.at([-0.32, 4.45, 0.19], 0, () => {
    const print = (x: number, y: number, w: number, h: number, tilt: number) =>
      m.at([x, y, 0], 0, () => m.at([0, 0, 0], 0, () => m.disc(paper, 0, 0, 0, w, h, 12), 1, 0, PI / 2), 1, tilt)
    print(0, -0.57, 1.13, 0.73, 0)
    print(0, -0.24, 0.78, 0.81, 0)
    for (const s of [-1, 1]) {
      print(s * 1.29, 0.5, 0.39, 0.56, s * 0.5)
      print(s * 0.47, 1.22, 0.41, 0.58, s * 0.18)
    }
  })
  for (const y of [3.14, 4.87]) m.box(ochre, 2.28, y, 0.4, 0.45, 0.42, 0.66)
  m.box(gold, 2.28, 4, 0.79, 0.36, 2.1, 0.38)
}

export function door(m: Cut, d: Door) {
  const side = d.from === 'left' ? -1 : d.from === 'right' ? 1 : 0
  const gate = site(m, d.turn, -side * 2.12, side ? 0.12 : 1.89, side ? 0.26 : 0.37)
  gate.above((cut) => {
    const first = cut.vertexCount
    const back = arch(5.8, 4.26, -1.26), heel = arch(5.44, 0.6, -4.12)
    cut.surface = tile.mound
    join(cut, turf, back, heel)
    fill(cut, turf, heel)
    cut.surface = tile.enamel
    masonry(cut, 4.25, 4.26, 1.55)
    fill(cut, dark, arch(4.25, 4.26, -0.58))
    cut.at([0, 4.02, 0], 0, () => {
      cut.lathe((_, i) => [ink, mint, '#0697a6', '#087681'][i]!, [
        [-0.57, 4.01, 4.01], [0.09, 4.01, 4.01], [0.26, 3.78, 3.78],
        [0.26, 3.35, 3.35], [0.12, 3.17, 3.17],
      ], 24)
    }, 1, 0, PI / 2)
    for (const y of [2.42, 5.62]) {
      cut.box(steel, -3.98, y, 0.39, 1.62, 0.68, 0.79)
      cut.post(zinc, -4.24, y, 0.72, 0.33, 1.19, 0.33, 8)
    }
    paw(cut)
    cut.reshape(([x, y, z]) => [x, y, z - 0.23 * y], first)
    for (const s of [-1, 1]) {
      leaves(cut, s * 5.44, 0, -1.65, 1.32)
      flowers(cut, s * 5.03, 0, 1.87, 1.25)
    }
  })
  gate.below([[-4.25, -0.65], [4.25, -0.65], [4.25, 8.1], [-4.25, 8.1]], (cut) => {
    cut.panel(night, 0, -0.9, -0.6, 8.5, 2)
    flat(cut, dark, 0, -1.8, 0, 8.5, 1.3)
    for (let i = 0; i < 6; i++) {
      const z = 0.6 + i * 1.25, y = (i - 6) * 0.3
      flat(cut, i < 2 ? ink : steel, 0, y, z + 0.625, 8.5, 1.25)
      flat(cut, ['#785144', '#a87354', '#bd8855', '#d3aa7a', '#efd095', stone][i]!, 0, y + 0.04, z + 0.78, 8.5, 0.39)
      cut.panel(ink, 0, y + 0.15, z + 1.25, 8.5, 0.3)
    }
    for (const s of [-1, 1]) {
      const x = s * 4.25
      cut.quad('#92512d', [x, 0, -0.6], [x, -1.8, -0.6], [x, -1.8, 8.1], [x, 0, 8.1])
      cut.box(stone, s * 4.22, 0.25, 4.04, 0.72, 0.5, 8.14)
    }
  })
}

// The grate of the first look B (2026-12-29): slats over the dark, a zinc rim, a lamp's light at its ends. Level with the turf.
export function grate(m: Cut) {
  m.at([0, 0, 0], 0, () => lid(m), LARGE)
}
/** So much larger than a man would need it, so that it is seen from where the day looks. */
const LARGE = 1.35
function lid(m: Cut) {
  const rim = (x: number, z: number, y: number): V[] => [[-x + 0.45, y, z], [x - 0.45, y, z], [x, y, z - 0.45], [x, y, -z + 0.45], [x - 0.45, y, -z], [-x + 0.45, y, -z], [-x, y, -z + 0.45], [-x, y, z - 0.45]]
  const foot = rim(1.62, 1.92, 0.01), lip = rim(1.44, 1.74, 0.11)
  for (let i = 0; i < 8; i++) m.quad(zinc, foot[i]!, foot[(i + 1) % 8]!, lip[(i + 1) % 8]!, lip[i]!)
  for (let i = 2; i < 8; i++) m.tri('#09293c', lip[0]!, lip[i - 1]!, lip[i]!)
  for (let i = -3; i <= 3; i++) flat(m, '#577d89', 0, 0.16, i * 0.39, 2.12, 0.18)
  flat(m, zinc, 0, 0.2, 0, 0.13, 2.76)
  shine(m, () => { for (const s of [-1, 1]) flat(m, gold, s * 1.2, 0.14, 0, 0.22, 2.1) })
}
