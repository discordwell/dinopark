/** The look inside: where nothing stands on it one sees down into it. */
import { type Cut, type V, PI, blue, cream, gold, ink, lemon, mint, orange, paper, sea, tile } from '../ink.ts'
import { flat } from '../terrain.ts'
import { ochre, steel, tyre, zinc } from '../works.ts'
import { line, lineIn, ring } from './line.ts'
import type { Door, Mouth, Quarter, Run, Staffway } from './seam.ts'
import { SLANT, toEye, under } from './under.ts'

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
function cart(m: Cut) {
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

function entrance(m: Cut, d: Mouth) {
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

function wheel(m: Cut) {
  m.at([0, 4.02, 1.08], 0, () => {
    m.lathe((_, i) => [ochre, lemon, gold, ochre][i]!, [
      [-0.29, 2.41, 2.41], [0.08, 2.41, 2.41], [0.24, 2.26, 2.26],
      [0.24, 1.93, 1.93], [-0.29, 1.93, 1.93],
    ], 22, false)
    for (let i = 0; i < 6; i++) m.at([0, 0, 0], i * PI / 3, () => m.box(gold, 0, 0, 1.21, 0.32, 0.32, 1.65))
    m.post(ochre, 0, -0.27, 0, 0.74, 1.15, 0.65, 10)
    m.disc(lemon, 0, 0.33, 0, 0.66, 0.66, 10)
    m.disc(ink, 0, 0.36, 0, 0.35, 0.35, 6)
  }, 1, 0, PI / 2)
}

function hatch(m: Cut, d: Door) {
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
      for (let i = 0; i < 12; i++) cut.at([0, 0, 0], (i + 0.5) * PI / 6, () => cut.disc(paper, 0, 0.29, 3.56, 0.13, 0.13, 6))
    }, 1, 0, PI / 2)
    for (const s of [-1, 1]) for (const y of [2.42, 5.62]) {
      cut.box(steel, s * 3.98, y, 0.39, 1.62, 0.68, 0.79)
      cut.post(zinc, s * 4.24, y, 0.72, 0.33, 1.19, 0.33, 8)
    }
    wheel(cut)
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

// Four metres down puts the centre of the floor 4.90 m towards
// the near lip in plan. Allow another metre for the cart's wheels.
const deep = 4, half = 6

// Work across and along the hole, both coordinates increasing towards
// the eye. At a branch we can look down either barrel by swapping them.
interface Bay {
  across: boolean
  a: number
  b: number
  far: boolean
  near: boolean
}

function passage(m: Cut, r: Run) {
  const [ex, ez] = toEye(r.turn)
  const x = Math.sign(ex), z = Math.sign(ez)
  const point = (u: number, v: number, across: boolean): Point => across ? [x * v, z * u] : [x * u, z * v]
  const set = (cut: Cut, across: boolean, draw: () => void) =>
    cut.at([0, 0, 0], across ? PI / 2 : 0, draw, across ? [-z, 1, x] : [x, 1, z])
  const middle = r.sky.some(Boolean) && r.sky.every((o, i) => !(r.joins & (1 << i)) || o?.[0] === 0)
  const bays: Bay[] = []
  const arm = (i: number) => r.joins & (1 << i) ? r.sky[i] : null
  // Leave an unbroken piece of ground for the foot of a pen fence.
  const end = (i: number) => Math.min(arm(i)?.[1] ?? half, r.fence & (1 << i) ? 10.6 : 12)
  const north = z > 0 ? 0 : 2, west = x > 0 ? 3 : 1
  if (middle) {
    const a = -end(north), b = end(2 - north)
    bays.push({ across: false, a, b, far: a > -12, near: b < 12 })
  }
  for (let i = 0; i < 4; i++) {
    const o = arm(i), across = i % 2 === 1
    if (!o || (middle && !across)) continue
    const sign = [-z, x, z, -x][i]!
    // Keep the full clear strip alongside a crossing walk. At a
    // covered fork, stop before the square shared with the other arms.
    const fork = arm((i + 1) % 4) || arm((i + 3) % 4)
    const from = middle || fork || !o[0] ? half : o[0], to = end(i)
    if (from >= to) continue
    const far = sign < 0 ? to < 12 : !middle, near = sign < 0 ? !middle : to < 12
    bays.push({ across, a: sign < 0 ? -to : from, b: sign < 0 ? -from : to, far, near })
  }
  const branch = middle && bays.length > 1
  const left = end(west) > half, right = end(4 - west) > half
  const roof = [null, 2.6, null, -1.2][r.pick]
  // The corners of the cut change handedness at the inside of a bend.
  const corners = (cut: Cut, above: boolean) => {
    for (const u of [-1, 1]) for (const v of [-1, 1]) {
      const side = end(u < 0 ? west : 4 - west) > half, along = end(v < 0 ? north : 2 - north) > half
      if (side !== along) continue
      const sx = x * u, sz = z * v
      cut.at([sx * half, 0, sz * half], 0, () => corner(cut, side, above), [sx, 1, sz])
    }
  }
  // At a junction, look into the same room through each rectangular
  // part of the opening. The far wall of one arm continues into the next.
  for (const opening of bays) {
    // The pressed ground rises 40 cm towards the eye. Keep its
    // last half metre inside the turf that closes the near end.
    const p = (u: number, v: number) => point(u, v, opening.across)
    const start = opening.a, stop = opening.b - (opening.near || opening.b === 12 ? 0.5 : 0)
    const hole = [p(-half, start), p(half, start), p(half, stop), p(-half, stop)]
    under(m, r.turn, hole, (cut) => {
      flat(cut, '#dea467', 0, -deep, 0, 40, 40)
      set(cut, opening.across, () => paving(cut, opening.a, opening.b, branch))
      if (branch) {
        corners(cut, false)
        set(cut, false, () => reflection(cut, -0.33 - r.pick * 0.63, true))
      }
      for (const bay of middle ? bays : [opening]) set(cut, bay.across, () => {
        const { a, b, across, far, near } = bay, start = a === -12 ? -18 : a
        if (branch && !across && left) {
          if (start < -half) lining(cut, start, -half)
          if (b > half) lining(cut, half, b)
        } else lining(cut, start, b, !branch && b - a > 10)
        if (far) {
          if (middle && !across && !arm(north)) cut.at([0, 0, 0], PI / 2, () => lining(cut, -half, half), [-1, 1, 1])
          else subway(cut, a)
          if (b - a > 6 && (!branch || a < -half)) shade(cut, a - 3.28, 1)
        }
        if (a === -12) lintel(cut, a)
        if (near && (!far || b - a > 6) && (!branch || b > half)) shade(cut, b - 4.6, -1)
        if (branch) {
          if (!across && bays.length === 2 && a === -12 && r.pick % 2 === 0) sconce(cut, -10.25)
        } else if (b - a > 18) {
          if (roof != null) bridge(cut, roof)
          reflection(cut, [-9.78, 8.63, -6.12, 8.96][r.pick]!)
          if (r.pick === 0) reflection(cut, 9.6)
          sconce(cut, [-10.18, -9.3, -4.5, 2.38][r.pick]!)
          if (r.pick === 0) sconce(cut, 2.45)
        }
      })
    })
  }
  if (branch) corners(m, true)
  for (const { across, a, b, far, near } of bays) set(m, across, () => {
    const long = !branch && b - a > 18
    if (long && roof != null) crown(m, roof)
    const stop = near ? b - 1.25 : b
    for (const side of [-1, 1]) {
      if (branch && !across && (side < 0 ? left : right)) {
        if (a < -half) frame(m, side, a, -half)
        if (b > half) frame(m, side, half, stop)
      } else frame(m, side, a, stop)
    }
    if (far) sill(m, a)
    if (near) turfCap(m, b)
    else if (b === 12) lip(m, b, branch)
    if (branch) {
      if (!across) {
        // Turn a single joint across the wide pane at a fork.
        const diagonal = (d: number, h: number): V[] =>
          glassEdge(0, h).map(([u, y]) => [u, y, -u + d])
        join(m, seal, diagonal(0, -0.18), diagonal(0, 0.07))
        join(m, '#d8fff5', diagonal(0, 0.07), diagonal(0.34, 0.07))
        gleam(m, 3.72 - r.pick * 0.63, -1, 1.24)
      }
    } else if (long) {
      if (r.pick === 0) {
        gleam(m, -6.15, -1, 0.94)
        gleam(m, Math.min(8.04, stop - 3.88), 1, 1.08)
      } else if (r.pick === 1) {
        gleam(m, -10.45, 1, 0.77)
        gleam(m, Math.min(7.68, stop - 3.7), 1, 1)
      } else if (r.pick === 2) {
        gleam(m, -7.46, 1, 1.35)
        gleam(m, 9.11, -1, 0.64)
      } else {
        gleam(m, Math.min(7.95, stop - 3.85), 1, 1.06)
      }
    } else if (b - a > 8) {
      gleam(m, near ? b - 2.4 : a + 4.31, -1, 0.69)
    } else if (near && b - a === 6) {
      gleam(m, a + 0.23, 1, 0.55)
    }
    if (!branch && (middle || bays.length < 3)) banks(m, a, b, r.pick)
  })
}

// Carry the turf round the exposed corners of the room. On the inside
// of a turn there is a rounded pier, on the outside a broad chamfer.
function corner(m: Cut, pier: boolean, above: boolean) {
  const edge: Point[] = pier
    ? [[-0.04, 3.8], [-0.58, 0.19], [0.19, -0.58], [3.8, -0.04]]
    : [[-4.6, 0], [-2.36, -0.62], [-0.62, -2.36], [0, -4.6]]
  // Taper the ends of the pier as it descends. Even at floor level
  // the last metre before the join belongs to the straight lining.
  const row = (y: number, shift: number): V[] => {
    const reach = 5 + y * SLANT
    return edge.map(([x, z]) => [Math.min(reach, x + shift), y, Math.min(reach, z + shift)])
  }
  const top = row(0, 0)
  if (!above) {
    const earth = row(-1.16, 0), wall = row(-3.01, 0)
    join(m, '#ad6439', top, earth)
    join(m, stone, earth, wall)
    join(m, '#875043', wall, row(-deep, -0.66))
    return
  }
  const grass = row(0.85, 0.05), off = pier ? 1.32 : 0.18
  m.surface = tile.dimmed
  join(m, turf, top, grass)
  m.surface = tile.mound
  for (let i = 1; i < grass.length; i++) m.tri(turf, grass[i - 1]!, grass[i]!, [off, 1.37, off])
  const a = grass[0]!, b = grass.at(-1)!, foot: V = [3.8, 0, 3.8]
  m.quad(turf, a, [off, 1.37, off], foot, [a[0], 0, a[2] + 1.95])
  m.quad(turf, b, [off, 1.37, off], foot, [b[0] + 1.95, 0, b[2]])
  m.surface = tile.enamel
  leaves(m, off, 1.2, off, 1.32)
}

// Broad flags. Keep the wear in the paving well inside the cart's run,
// with the two polished paths on the far side where the keeper walks.
function paving(m: Cut, a: number, b: number, branch: boolean) {
  if (branch) {
    if (a < 1 && b > 1) {
      for (const z of [-8, -2.7, 2.6]) flat(m, '#bd8455', -4.8, -3.95, z, 13.1, 0.11)
      flat(m, '#ae7652', -3.4, -3.95, -4.85, 0.12, 12)
    }
    return
  }
  for (const x of [-3.26, -1.54]) flat(m, '#c08652', x, -3.976, (a + b) / 2 - deep * SLANT, 0.56, b - a + 0.4)
  for (const t of [-9.2, -3.6, 2.4, 8.4]) {
    if (t < a || t >= b) continue
    const z = t - deep * SLANT
    flat(m, '#b4724c', -2, -3.957, z, 7, 0.124)
    flat(m, '#b87a50', t < 0 ? -2.2 : -3.82, -3.954, z + 2.8, 0.13, 5.6)
  }
}

// The thickness of the sod, broken earth, shadow under the lip,
// and the sandstone haunch curving in to meet the floor.
function lining(m: Cut, a: number, b: number, coursed = false) {
  const section = (t: number): V[] => [
    [-half, 0, t], [-half, -0.36, t], [-half, -1, t], [-6.12, -1.32, t],
    [-6.22, -2.52, t], [-5.78, -3.36, t], [-5.19, -3.8, t], [-4.42, -deep, t],
  ]
  const p = section(a), q = section(b)
  for (const [i, col] of ['#438436', '#975430', '#53322b', paper, stone, '#b7754f', '#693936'].entries())
    m.quad(col, p[i]!, q[i]!, q[i + 1]!, p[i + 1]!)
  if (!coursed) return
  // Short staggered joints follow the curve of the lining.
  for (const t of [-13.7, -7.8, -1.9, 4, 9.9]) {
    for (const i of [3, 4, 5]) {
      const z = t + (i % 2 ? 0 : 2.92)
      if (z < a || z > b) continue
      const u = (j: number, d: number): V => [p[j]![0] + 0.054, p[j]![1], z + d]
      m.quad(i === 3 ? '#c18c60' : '#a56c4a', u(i, 0), u(i, 0.17), u(i + 1, 0.17), u(i + 1, 0))
    }
  }
}

function shade(m: Cut, t: number, sign: number) {
  const band = (col: string, a: number, b: number) => flat(m, col, 0, -deep + 0.075, t + sign * (a + b) / 2, 12, b - a)
  band('#5d4035', -5.6, 1)
  band('#986145', 1, 2.8)
  band('#c88b56', 2.8, 4.3)
}

// Where the ground closes over it, look into the next length of
// barrel through an arch sunk completely below the lawn.
function subway(m: Cut, t: number) {
  const row = (x: number, h: number, z: number) => arch(x, -3.13, t + z, -deep, 7)
    .map(([u, y, v]): V => [u, y > -3.13 ? -3.13 + (y + 3.13) * h / x : y, v])
  m.panel('#b36938', 0, -0.55, t, 12, 1.1)
  m.panel('#408339', 0, -0.16, t + 0.06, 12, 0.33)
  m.panel('#654438', 0, -2.55, t, 12, 2.9)
  const a = row(5.44, 2.43, 0.13), b = row(4.57, 1.93, 0.14)
  fill(m, night, b)
  join(m, stone, a, b)
  join(m, ink, row(4.48, 1.91, 0.21), row(3.71, 1.49, 0.22))
}

function sconce(m: Cut, t: number) {
  // Each pool begins on the curved wall. The last of the reflected
  // light spreads further along the passage than across it.
  m.disc('#efb061', -2.75, -3.88, t, 3.75, 3.5, 10)
  m.disc('#ffc55b', -3.19, -3.84, t, 3.12, 2.57, 10)
  m.disc('#ffeb8a', -3.83, -3.78, t, 2.33, 1.87, 10)
  const spill = (x: number, y: number, w: number): V[] => [[x, y, t - w], [x, y, t + w]]
  const rows = [spill(-6.04, -1.77, 1.28), spill(-6.08, -2.44, 1.8), spill(-5.69, -3.2, 2.39), spill(-4.91, -3.8, 2.77)]
  for (let i = 1; i < rows.length; i++) join(m, ['#ffb543', '#ffdb69', '#ffee8b'][i - 1]!, rows[i - 1]!, rows[i]!)
  // Only the lantern and its reflected light just below the shade
  // shine. Together these make one small patch for the evening.
  m.at([-5.69, -2.08, t], PI / 2, () => {
    m.panel(ink, 0, 0, 0.34, 2.15, 1.56)
    m.box(sea, 0, 0.77, 0.34, 2.48, 0.31, 1.16, false)
    shine(m, () => {
      m.panel('#fff7bf', 0, 0, 0.54, 1.78, 1.22)
      m.quad(lemon, [-0.89, -0.61, 0.54], [0.89, -0.61, 0.54], [1.31, -1.42, 0.54], [-1.31, -1.42, 0.54])
    })
  })
}

// A short piece of the roof left whole. Build the two jambs down to
// the paving and spring the arch above them from the pressed ground.
function bridge(m: Cut, t: number) {
  m.panel(night, 0, -2, t - 2.18, 9.4, 4)
  for (const s of [-1, 1]) {
    const post = (x: number, d: number): V[] => [[s * x, 0, t - d], [s * x, -deep, t - d]]
    join(m, stone, post(5.85, 0), post(4.76, 0))
    join(m, ink, post(4.76, 0), post(4.43, 1.75))
    join(m, '#3a6167', post(4.43, 1.75), post(4.07, 1.78))
    join(m, dark, post(4.07, 1.78), post(4, 2.18))
  }
  shade(m, t, 1)
}

function crown(m: Cut, t: number) {
  // The below-ground facets end 40 cm up, along the line to the eye.
  // Continue from there, so the earth behind can't cut through the jambs.
  m.at([0.4 * SLANT, 0.4, t + 0.4 * SLANT], 0, () => {
    const hoop = (r: number, z: number) => arch(r, 0, z, 0, 12)
      .slice(1, -1).map(([x, y, d]): V => [x, y * 0.79, d])
    const lip = hoop(4.76, 0), rim = hoop(5.85, 0)
    join(m, stone, rim, lip)
    join(m, ink, lip, hoop(4.43, -1.75))
    join(m, '#3a6167', hoop(4.43, -1.75), hoop(4.07, -1.78))
    join(m, dark, hoop(4.07, -1.78), hoop(4, -2.18))
    fill(m, night, hoop(4, -2.18))
    join(m, sandstone, rim, hoop(5.85, -0.74))
    const bank = hoop(6.54, -0.96)
    join(m, '#a96032', hoop(5.85, -0.74), bank)
    const sod = hoop(6.93, -1.13)
    const toe = sod.map(([x, y]): V => [x * 1.12, -0.39, -4.84 - y * 0.41])
    m.surface = tile.dimmed
    join(m, turf, bank, sod)
    m.surface = tile.mound
    join(m, turf, sod, toe)
    m.surface = tile.enamel
    leaves(m, -4.23, 3.55, -1.64, 1.24)
    leaves(m, 6.28, 0.5, -2.4, 1.64)
  })
}

// The stock is opaque. The clear parts of the glass are left
// uninked, with the sky caught in the turned edges and on the crown.
const shineWhite = '#efffff', sky = '#b9efed', seal = '#238883'
function frame(m: Cut, s: number, a: number, b: number) {
  const row = (t: number): V[] => [
    [s * 6.25, 0.03, t], [s * 6.25, 0.89, t], [s * 5.89, 0.89, t],
    [s * 5.66, 1.02, t], [s * 5.45, 1.05, t],
  ]
  const p = row(a), q = row(b)
  for (const [i, col] of [seal, paper, '#63c8c4', sky].entries())
    m.quad(col, p[i]!, q[i]!, q[i + 1]!, p[i + 1]!)
  m.quad(sea, p[2]!, q[2]!, [s * 5.89, 0.32, b], [s * 5.89, 0.32, a])
}

function glassEdge(t: number, rise: number): V[] {
  return [[-5.85, 0.96 + rise, t], [-3.7, 1.46 + rise, t], [3.7, 1.46 + rise, t], [5.85, 0.96 + rise, t]]
}

function sill(m: Cut, t: number) {
  const edge = glassEdge(t, 0)
  join(m, '#467e58', edge, edge.map(([x, , z]) => [x, 0.19, z]))
  join(m, paper, edge, glassEdge(t + 0.43, 0))
}

// Over the last metre the glazing disappears under a grassed arch.
// This is the back of the sunken arch seen on the far side of a walk.
function turfCap(m: Cut, t: number) {
  const band = (d: number, h: number): V[] =>
    [[-6.2, 0.41, t - d], [-4.29, h * 0.83, t - d], [0, h, t - d], [4.29, h * 0.83, t - d], [6.2, 0.41, t - d]]
  const edge = band(1.26, 1.63), rim = band(1.84, 1.66)
  join(m, paper, edge, rim)
  join(m, sandstone, rim, band(1.84, 1.4))
  m.surface = tile.mound
  join(m, turf, edge, band(0, 0.4))
  join(m, turf, band(0, 0.4), band(0, 0.4).map(([x, , z]) => [x, 0, z]))
  m.surface = tile.enamel
}

// The next square may be solid. Return the turf as a low arch at
// both edges of the glass, keeping the view down the tunnel open.
function lintel(m: Cut, t: number) {
  const edge = (h: number): V[] => [-6, -4, 0, 4, 6].map((x) => [x, h - 0.77 * (x / 6) ** 2, t])
  join(m, '#966035', edge(0).map(([x]) => [x, 0, t]), edge(-0.16))
  join(m, stone, edge(-0.16), edge(-0.57))
}

function lip(m: Cut, t: number, branch: boolean) {
  const edge = glassEdge(t - 0.28, branch ? -0.49 : -0.78)
  m.surface = tile.mound
  const ends: V[] = edge.map(([x]) => [x, 0.4, t])
  join(m, turf, edge, ends)
  join(m, turf, ends, edge.map(([x]) => [x, 0, t]))
  m.surface = tile.enamel
  if (branch) join(m, '#a2ddcd', edge, glassEdge(t - 0.62, -0.48))
}

// The stock has no alpha. Paint a single slant of reflected sky
// across the stone and flags underneath the bright edge of a pane.
// Its line on the lawn is z = t + 0.34 x, at every depth.
function reflection(m: Cut, t: number, junction = false) {
  const stripe = (x: number, y: number): V[] => {
    const z = t + 0.34 * x + 0.66 * y * SLANT
    return [[x, y, z - 1.58], [x, y, z + 1.58]]
  }
  if (junction) {
    join(m, '#f2dca8', stripe(-10.82, -3.98), stripe(1.1, -3.98))
    return
  }
  const rows = [stripe(-5.93, -0.35), stripe(-5.95, -1.29), stripe(-6.04, -2.49), stripe(-5.68, -3.31),
    stripe(-5.11, -3.78), stripe(-4.42, -3.98), stripe(1.34, -3.98)]
  for (const [i, col] of ['#92a099', '#e2ffff', '#deefdd', '#ccc3a8', '#968e82', '#f2dca8'].entries())
    join(m, col, rows[i]!, rows[i + 1]!)
}

function gleam(m: Cut, t: number, direction: number, length: number) {
  const p = (u: number, v: number): V => {
    const x = -5.48 + u * length
    return [x * direction, Math.min(1.5, 1.5 + (x + 3.7) * 0.21), t + direction * (v + u * length * 0.34)]
  }
  m.quad(shineWhite, p(0, 0), p(0, 1.17), p(6.21, 1.07), p(4.31, 0.16))
  m.tri('#d3f3ee', p(6.21, 1.07), p(4.31, 0.16), p(8.15, 0.81))
  m.quad(sky, p(0, 1.61), p(0, 2.09), p(4.44, 2.1), p(3.12, 1.64))
}

function banks(m: Cut, a: number, b: number, pick: Quarter) {
  for (const s of [-1, 1]) {
    const pos = (s < 0 ? 0.51 : 0.36) + (pick - 1) * 0.07
    const row = (u: number, h: number): V[] => {
      const z = a + u * (b - a)
      return [[s * 6.14, 0.02, z], [s * 6.14, h * 0.8, z], [s * (6.6 + h * 0.36), h, z], [s * (7 + h * 2.45), 0, z]]
    }
    const rows = [row(0, 0), row(0.16, 0.46), row(pos, s < 0 ? 0.95 : 0.66), row(pos + 0.18, 0.31), row(1, 0)]
    for (let i = 1; i < rows.length; i++) {
      const p = rows[i - 1]!, q = rows[i]!
      m.surface = tile.dimmed
      m.quad(turf, p[0]!, p[1]!, q[1]!, q[0]!)
      m.surface = tile.mound
      join(m, turf, p.slice(1), q.slice(1))
    }
    m.surface = tile.enamel
    if (b - a > 10) {
      const z = a + pos * (b - a)
      leaves(m, 6.89 * s, s < 0 ? 0.86 : 0.55, z, 1.62)
      if (s < 0 || pick === 2) leaves(m, 7.34 * s, 0.32, z + 1.37, 1.14)
    }
  }
}

export const inside: Staffway = {
  bare: half,
  floor: { deep, aside: 2.4 },
  cart,
  glass(m, r) {
    if (r.lit !== 'still' || r.over !== 'grass') return
    for (let i = 0; i < 4; i++) {
      const o = r.sky[i]
      if (!(r.joins & (1 << i)) || !o) continue
      m.at([0, 0, 0], (-i * PI) / 2, () => {
        for (let k = 0; k < 8; k++) {
          const at = (n: number, d: number): V => [-half * Math.cos((n * PI) / 8), 0.1 + 1.7 * Math.sin((n * PI) / 8), -d]
          m.surface = k === 2 ? tile.glint : tile.pane
          m.quad(k < 4 ? '#eafcff' : '#6fc3cf', at(k, o[0]), at(k + 1, o[0]), at(k + 1, o[1]), at(k, o[1]))
        }
      })
    }
  },
  run(m, r) {
    if (r.lit !== 'still') return line(m, r.joins, r.lit)
    if (r.over === 'grass') passage(m, r)
  },
  door(m, d) {
    if (d.lit !== 'still') { lineIn(m, d.from, d.lit); return ring(m, d.lit, 5.2, 4.3, 1.4) }
    hatch(m, d)
  },
  mouth(m, d) {
    if (d.lit !== 'still') return ring(m, d.lit, 7, 4.4, 1)
    entrance(m, d)
  },
}
