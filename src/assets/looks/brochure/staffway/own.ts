/** Burrows. The grass closes completely between glimpses of the arch. */
import { type Cut, type V, PI, cream, glass, gold, ink, lemon, mint, orange, paper, sea, tile } from '../ink.ts'
import { ochre, steel, zinc } from '../works.ts'
import { b } from './b.ts'
import type { Door, Mouth, Quarter, Run, Staffway } from './seam.ts'
import { toEye, under } from './under.ts'

const dark = '#062338', black = '#07192c', stone = '#ffedbf', shade = '#ba9168'

function light(m: Cut, draw: () => void) {
  const before = m.surface
  m.surface = tile.evening
  draw()
  m.surface = before
}

// The hole and its contents turn together, before the whole square turns.
type Point = readonly [x: number, z: number]
function sink(m: Cut, turn: Quarter, x: number, z: number, yaw: number, scale: number, rim: Point[], draw: (m: Cut) => void) {
  const c = scale * Math.cos(yaw), s = scale * Math.sin(yaw)
  const hole: Point[] = rim.map(([u, v]) => [x + c * u + s * v, z - s * u + c * v])
  under(m, turn, hole, (cut) => cut.at([x, 0, z], yaw, () => draw(cut), scale))
}

// Half a circle above the line where the arch springs from its two piers.
function arch(r: number, spring: number, z: number, foot: number, n = 10): V[] {
  const arc = Array.from({ length: n + 1 }, (_, i): V =>
    [-r * Math.cos(PI * i / n), spring + r * Math.sin(PI * i / n), z])
  return [[-r, foot, z], ...arc, [r, foot, z]]
}

function join(m: Cut, col: string, a: V[], b: V[]) {
  for (let i = 1; i < a.length; i++) m.quad(col, a[i - 1]!, a[i]!, b[i]!, b[i - 1]!)
}

function fill(m: Cut, col: string, a: V[]) {
  for (let i = 2; i < a.length; i++) m.tri(col, a[0]!, a[i - 1]!, a[i]!)
}

// A hood of earth, thick at the brow and running down to nothing behind.
function sod(m: Cut, r: number, high: number, z: number, spread: number, length: number) {
  const section = (w: number, h: number, d: number): V[] =>
    Array.from({ length: 11 }, (_, i) => {
      const a = i * PI / 10
      return [-w * Math.cos(a), h * Math.sin(a), z - d * (0.7 + 0.3 * Math.sin(a))]
    })
  const a = section(r, high, 0), b = section(spread, high * 0.83, length * 0.39)
  const before = m.surface
  m.surface = tile.mound
  join(m, '#71bd60', a, b)
  join(m, '#71bd60', b, section(spread * 0.92, 0, length))
  m.surface = before
}

const lip: Point[] = [[-4.7, -1.6], [4.7, -1.6], [4.7, 1.8], [3.8, 4], [2.4, 5.2], [0, 5.7], [-2.4, 5.2], [-3.8, 4], [-4.7, 1.8]]

function burrow(m: Cut) {
  // Just the brow in daylight. The feet of the arch disappear below the turf.
  sod(m, 4.5, 3.9, -0.66, 5.9, 8.3)
  const hoop = (r: number, z: number) => arch(r, -0.65, z, -4.5, 8)
  const face = hoop(4.34, 0.23), edge = hoop(3.52, 0.23), throat = hoop(3.25, -0.05)
  join(m, shade, hoop(4.47, -0.73), face)
  join(m, stone, face, edge)
  join(m, cream, edge, throat)
  join(m, sea, throat, hoop(3, -0.75))
  join(m, dark, hoop(3, -0.75), hoop(2.42, -1.5))
  fill(m, black, hoop(2.42, -1.5))
  const echo = (r: number) => arch(r, -1.75, -1.36, -4.5, 8)
  join(m, '#336471', echo(2.07), echo(2.42))
  light(m, () => {
    m.panel(lemon, 0, 1.75, -0.65, 1.72, 0.57)
    m.panel(cream, 0, -0.55, -1.25, 1.08, 0.4)
  })
  // A curved return in the thickness of the lawn.
  const round = lip.slice(1).concat([lip[0]!])
  const wall = (h: number): V[] => round.map(([x, z]) => [x, h, z])
  join(m, '#956640', wall(0), wall(-0.48))
  join(m, '#52423c', wall(-0.48), wall(-1.2))
  join(m, dark, wall(-1.2), wall(-4.5))
  fill(m, black, wall(-4.5))
  // The low wall turns round the light well. Its coping catches the sun.
  const curve = (h: number, k: number): V[] => round.map(([x, z]) => [x * k, h, Math.max(0, z * k)])
  join(m, sea, curve(0.02, 1.09), curve(0.69, 1.09))
  join(m, gold, curve(0.69, 1.09), curve(0.69, 0.98))
  join(m, ink, curve(0.69, 0.98), curve(0.02, 0.98))
}

const axis: Point[] = [[0, -1], [1, 0], [0, 1], [-1, 0]]

// Only a little of the light gets through on either side of a crossing.
function grate(m: Cut) {
  m.lathe((_, j) => [shade, stone, ink][j]!, [
    [0.02, 2.67, 2.67], [0.31, 2.52, 2.52], [0.31, 2.02, 2.02], [0.08, 1.84, 1.84],
  ], 12, false)
  light(m, () => m.disc('#ffd267', 0, 0.08, 0, 1.86, 1.86, 12))
  for (const z of [-0.97, 0, 0.97]) {
    const w = z === 0 ? 2.07 : 1.75
    m.quad(sea, [-w, 0.32, z - 0.18], [w, 0.32, z - 0.18], [w, 0.32, z + 0.18], [-w, 0.32, z + 0.18])
  }
  m.quad(sea, [-0.15, 0.32, -2], [0.15, 0.32, -2], [0.15, 0.32, 2], [-0.15, 0.32, 2])
}

function openings(m: Cut, r: Run) {
  const [ex, ez] = toEye(r.turn)
  const vent = (i: number, d: number, k = 1) => {
    const [dx, dz] = axis[i]!
    m.at([dx * d, 0, dz * d], -i * PI / 2, () => grate(m), k)
  }
  const arms = [0, 1, 2, 3].filter(i => r.joins & (1 << i))
  if (!arms.every(i => r.sky[i]?.[0] === 0)) {
    for (const i of arms) {
      const open = r.sky[i]
      if (open) vent(i, open[1] === 12 ? Math.max(8, (open[0] + open[1]) / 2) : 3, open[1] - open[0] === 6 ? 0.85 : 1)
    }
    return
  }
  // A single blind end can already have a building's hatch at its centre.
  if (r.joins === 0) return
  if (r.joins === 1) return vent(0, r.sky[0]?.[1] === 12 ? 9 : 3)
  if (r.joins === 5 && r.pick === 1) return vent(0, 0, 1.42)
  const whole = arms.every(i => r.sky[i]?.[1] === 12)
  const scale = whole ? [1.03, 0.92, 0.78, 1.06][r.pick]! : 0.57
  const along = whole ? [-1.1, 0.5, 2.2, 0.2][r.pick]! : 0
  // Face the long way, turning the opening a little towards the eye.
  const across = r.joins === 3 && ex < 0 && ez < 0
  const yaw = across ? -PI / 2 - 0.33 : (ez < 0 ? PI : 0) + Math.sign(ez * ex) * 0.33
  sink(m, r.turn, 0, along, yaw, scale, lip, burrow)
  if (whole && (r.joins === 7 || r.joins === 15)) {
    for (const i of [1, 3]) if ((r.joins & (1 << i)) && !(r.fence & (1 << i))) vent(i, 9.6, 0.72)
  }
}

// The yard's little orange tipper coming uphill with a crate of feed.
function tipper(m: Cut) {
  for (const s of [-1, 1]) {
    for (const z of [-1.38, 1.35]) m.at([s * 1.2, 0.58, z], 0, () => {
      m.post(black, 0, 0, 0, 0.58, 0.45, 0.58, 9)
      m.disc(cream, 0, 0.25, 0, 0.31, 0.31, 9)
      m.disc(steel, 0, 0.27, 0, 0.14, 0.14, 6)
    }, 1, -s * PI / 2)
  }
  m.box(steel, 0, 0.75, 0, 2.35, 0.5, 4.42)
  m.box(orange, 0, 1.39, 1.22, 2.85, 1.06, 2.12)
  m.box(glass, 0, 2.46, 1.08, 2.71, 1.1, 1.81)
  m.quad(mint, [-1.3, 2.24, 2], [-1.3, 2.61, 2], [0.19, 2.94, 2], [-0.33, 2.94, 2])
  m.box(paper, 0, 3.09, 1.17, 3.02, 0.24, 2.34)
  m.box(gold, 0, 2.93, 2.24, 3.02, 0.15, 0.23)
  m.box(ink, 0, 0.91, 2.36, 3.02, 0.25, 0.35)
  m.panel(steel, 0, 1.39, 2.31, 1.28, 0.54)
  for (const s of [-1, 1]) {
    m.box(orange, s * 1.29, 2.48, 0.3, 0.19, 1.12, 0.29)
    light(m, () => m.panel(lemon, s * 1.02, 1.45, 2.32, 0.52, 0.37))
  }
  m.box(ochre, 0, 1.21, -1.08, 2.88, 0.57, 2.35)
  m.box(gold, 0, 1.54, -1.08, 3, 0.16, 2.42)
  m.box('#c7763c', 0, 2.18, -1.06, 2.26, 1.22, 1.68)
  for (const s of [-1, 1]) m.box(cream, 0.82 * s, 2.2, -1.06, 0.21, 1.27, 1.76)
}

// Stones projecting from the face of an arch, with a single deep key at the crown.
function voussoirs(m: Cut, inner: number, outer: number, spring: number, z: number, count: number) {
  for (let i = 0; i < count; i++) {
    const key = i === (count - 1) / 2
    const corner = (radius: number, angle: number, depth: number): V =>
      [radius * Math.cos(angle), spring + radius * Math.sin(angle), depth]
    const block = (depth: number): V[] => {
      const a = (i + 0.026) * PI / count, b = (i + 0.974) * PI / count
      const lo = inner - (key ? 0.38 : 0), hi = outer + (key ? 0.43 : 0)
      return [corner(lo, a, depth), corner(hi, a, depth), corner(hi, b, depth), corner(lo, b, depth)]
    }
    const front = block(z + (key ? 0.54 : 0.16)), back = block(z - 0.1)
    fill(m, key ? gold : i % 2 ? stone : paper, front)
    join(m, key ? ochre : cream, front.concat([front[0]!]), back.concat([back[0]!]))
  }
}

const slope = 0.33, grade = (z: number, reach: number) => slope * (z - reach)
function descent(m: Cut, reach: number) {
  const floor = (x: number, z: number, lift = 0): V => [x, grade(z, reach) + lift, z]
  const height = (z: number) => 1.93 - 1.44 * z / reach
  const lip = (u: number, z: number): V => [u, height(z), z]
  const bands = [[-6, -1, dark], [-1, 0.17 * reach, '#31546a'], [0.17 * reach, 0.56 * reach, '#64929a'], [0.56 * reach, reach, '#aec1af']] as const
  for (const [a, b, col] of bands) {
    m.quad(col, floor(-5.65, a), floor(5.65, a), floor(5.65, b), floor(-5.65, b))
    for (const s of [-1, 1]) {
      const x = s * 5.65, out = s * 6.63
      m.quad(a < 0 ? ink : '#497681', floor(x, a), floor(x, b), lip(x, b), lip(x, a))
      m.quad(stone, lip(x, a), lip(x, b), lip(out, b), lip(out, a))
      m.quad(shade, lip(out, a), lip(out, b), [out, 0, b], [out, 0, a])
      if (b === reach) m.quad(cream, lip(x, b), lip(out, b), [out, 0, b], [x, 0, b])
      m.quad(a < 0 ? ochre : gold, floor(x, a, 0.04), floor(x, b, 0.04), floor(x - s * 0.49, b, 0.04), floor(x - s * 0.49, a, 0.04))
    }
  }
  for (const s of [-1, 1]) {
    for (const z of [1.6, reach * 0.6, reach - 0.34]) {
      m.box(ink, s * 6.16, height(z) + 0.53, z, 0.32, 1.43, 0.32)
    }
    m.beam(gold, [s * 6.16, height(1.25) + 1.16, 1.25], [s * 6.16, 1.67, reach - 0.12], 0.3)
  }
}

function gateway(m: Cut, reach: number, side: number) {
  // Grass wraps over the head of the arch. Its shoulders are tucked into the bank.
  const crest = arch(7.98, 5.9, -1.5, 0, 14)
  const bank = (depth: number, high: number, width: number): V[] => crest.map(([x, y]) =>
    [x * (side * x > 0 ? 1.06 : width) * (1 - 0.18 * y / 14), y * high, -1.5 - depth * (1 - 0.42 * Math.abs(x) / 8)])
  m.surface = tile.mound
  join(m, '#71bd60', crest, bank(3.1, 0.88, 1.31))
  join(m, '#71bd60', bank(3.1, 0.88, 1.31), bank(7.9, 0, 1.27))
  m.surface = tile.enamel
  const ring = (r: number, rise: number, z: number) => arch(r, rise, z, grade(z, reach), 14)
  const rim = ring(7.94, 5.9, 0.42), edge = ring(5.84, 5.9, 0.42)
  join(m, shade, crest, rim)
  join(m, '#c99c69', rim, edge)
  voussoirs(m, 5.84, 7.94, 5.9, 0.42, 11)
  for (const s of [-1, 1]) {
    m.box(stone, s * 6.9, 3.07, -0.4, 2.1, 6.14, 2, false)
    m.box(paper, s * 6.9, 5.9, -0.21, 2.6, 0.6, 2.36)
    m.box(cream, s * 6.9, 1.06, -0.17, 2.73, 2.12, 2.55, false)
    m.box(paper, s * 6.9, 2.15, -0.17, 2.83, 0.47, 2.65)
    m.box(ink, s * 6.91, 4.13, 0.74, 1.19, 2.12, 0.65)
    light(m, () => m.box(lemon, s * 6.91, 4.13, 1.12, 0.86, 1.56, 0.46))
  }
  const throat = [edge, ring(5.67, 5.86, 0.08), ring(5.58, 5.41, -0.49),
    ring(4.82, 4.05, -1.68), ring(4.63, 3.8, -1.95), ring(3.76, 2.2, -3.68),
    ring(3.56, 1.93, -3.97), ring(2.9, 0.35, -5.52)]
  for (const [i, col] of [cream, '#48878c', ink, '#497781', dark, '#285262', black].entries())
    join(m, col, throat[i]!, throat[i + 1]!)
  fill(m, black, throat.at(-1)!)
  light(m, () => {
    for (const [z, y, w] of [[-0.62, 9.92, 2.53], [-2.08, 7.51, 1.83], [-4, 4.95, 1.11]] as const)
      m.box(cream, 0, y, z, w, 0.35, 0.69)
  })
  descent(m, reach)
}

function gate(m: Cut, d: Mouth) {
  const side = d.yard === 'front' ? 0 : d.yard === 'left' ? -1 : 1
  // A house can stand immediately in front of a side gate. Keep the head
  // of the arch by the yard, with the ramp in the near corner of the square.
  if (side) {
    m.box('#c79f75', 4.4 * side, 0.03, 9.3, 15.2, 0.06, 5.4, false)
    m.box('#c79f75', side * 10, 0.035, 0, 4, 0.07, 16, false)
  } else m.box('#c79f75', 0, 0.03, 8, 17, 0.06, 8, false)
  const reach = side ? 5.1 : 9, width = side ? 0.88 : 1, w = 5.65 * width
  const yaw = side ? 0 : Math.sign(toEye(d.turn)[0]) * 0.27
  sink(m, d.turn, 4.36 * side, side ? 6.32 : -1.25, yaw, 1,
    [[-w, -6], [w, -6], [w, reach], [-w, reach]], cut => {
      cut.at([0, 0, 0], 0, () => gateway(cut, reach, side), [width, 1, 1])
      const z = side ? 0.25 : 1.1
      cut.at([side * 0.87, grade(z, reach) + 0.04, z], 0, () => tipper(cut), side ? 1.1 : 1.28, 0, -Math.atan(slope))
    })
}

// A ship's wheel stands clear of the door on a short brass spindle.
function valve(m: Cut) {
  m.lathe((_, j) => [ochre, gold, lemon, ochre][j]!, [
    [0.04, 2.49, 2.49], [0.39, 2.49, 2.49], [0.54, 2.35, 2.35],
    [0.54, 1.98, 1.98], [0.04, 1.98, 1.98],
  ], 20, false)
  for (let i = 0; i < 3; i++) m.at([0, 0, 0], PI * i / 3 + PI / 2, () => m.box(gold, 0, 0.29, 0, 0.35, 0.34, 4.18))
  m.post(ochre, 0, 0, 0, 0.69, 1.24, 0.69, 8)
  m.disc(lemon, 0, 0.64, 0, 0.63, 0.63, 8)
  m.disc(ink, 0, 0.68, 0, 0.32, 0.32, 6)
}

function hatch(m: Cut) {
  // The round casting leans back into its socket, its bottom below grade.
  m.at([0, 3.84, 0], 0, () => {
    m.at([0, 0, 0], 0, () => {
      m.lathe((i, j) => [shade, cream, i < 4 || i >= 18 ? steel : stone, black, sea, '#239ba5', ink][j]!, [
        [-2.74, 5.06, 5.06], [-1.14, 6.12, 6.12], [0, 6.12, 6.12],
        [0, 4.97, 4.97], [0.41, 4.75, 4.75], [0.76, 4.41, 4.41],
        [0.76, 4.01, 4.01], [0.56, 3.8, 3.8],
      ], 22, false)
      m.disc(ink, 0, 0.54, 0, 3.91, 3.91, 22)
      m.disc(sea, 0, 0.59, 0, 3.21, 3.21, 22)
      m.at([0, 1.16, 0], 0, () => valve(m))
    }, 1, 0, PI / 2)
    voussoirs(m, 5, 6.12, 0, 0, 11)
    for (const s of [-1, 1]) {
      for (const y of [-1.67, 1.67]) {
        m.box(steel, s * 4.49, y, 0.57, 1.83, 0.89, 0.73)
        m.box(zinc, s * 5, y, 0.82, 0.64, 1.25, 0.68)
      }
    }
    light(m, () => m.panel(lemon, 0, 3.42, 0.8, 2.28, 0.37))
  }, 1, 0, -0.48)
  // A flight from the grass down to the buried sill.
  for (let j = 0; j < 5; j++) {
    const y = -0.27 * (5 - j), z = 2.5 + j * 1.2
    const color = [ink, steel, '#608995', '#8bb0ad', zinc][j]!
    const step = (at: number, h: number, col: string) =>
      m.quad(col, [-3.4, y, at], [3.4, y, at], [3.4, y, at + h], [-3.4, y, at + h])
    step(z, 0.89, color)
    step(z + 0.89, 0.31, ink)
    m.panel(ink, 0, y + 0.135, z + 1.2, 6.8, 0.27)
  }
  m.box(dark, 0, -1.55, 1.25, 7, 0.4, 2.5)
  for (const s of [-1, 1]) {
    m.box(shade, 4.71 * s, 0.68, -0.14, 2.54, 1.36, 3.3, false)
    m.box(stone, 4.71 * s, 1.47, -0.14, 2.68, 0.35, 3.47)
    const x = 3.4 * s, edge = 4.12 * s
    m.quad(sea, [x, -2.7, 0], [x, 1.44, 0], [x, 0.25, 8.5], [x, -2.7, 8.5])
    m.quad(shade, [edge, 0, 0], [edge, 1.44, 0], [edge, 0.25, 8.5], [edge, 0, 8.5])
    m.quad(stone, [x, 1.44, 0], [edge, 1.44, 0], [edge, 0.25, 8.5], [x, 0.25, 8.5])
    m.box(ink, 3.76 * s, 1.02, 7.97, 0.27, 1.46, 0.27)
    m.beam(gold, [3.76 * s, 2.72, 2.07], [3.76 * s, 1.77, 8.24], 0.27)
  }
}

function pen(m: Cut, d: Door) {
  const side = d.from === 'behind' ? 0 : d.from === 'left' ? -1 : 1
  const yaw = Math.sign(toEye(d.turn)[0]) * 0.42
  sink(m, d.turn, -side * 3.32, side ? 0 : 1.51, yaw, 1,
    [[-4, 0], [4, 0], [4, 8.5], [-4, 8.5]], hatch)
}

export const own: Staffway = {
  bare: 5.8,
  run(m, r) {
    // The line in the hand is the one he chose.
    if (r.lit !== 'still') return b.run(m, r)
    if (r.over === 'grass') openings(m, r)
  },
  door(m, d) {
    if (d.lit !== 'still') return b.door(m, d)
    pen(m, d)
  },
  mouth(m, d) {
    if (d.lit !== 'still') return b.mouth(m, d)
    gate(m, d)
  },
}
