/** The look inside: where nothing stands on it one sees down into it. */
import { type Cut, type V, PI, blue, cream, gold, ink, lemon, orange, paper, sea, tile } from '../ink.ts'
import { flat } from '../terrain.ts'
import { ochre, steel, tyre, zinc } from '../works.ts'
import { b } from './b.ts'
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
  join(m, stone, rim(1, -0.11), rim(0.89, 0))
  const outer = rim(0.89, 0), inner = rim(0.12, 0)
  for (let i = 1; i < outer.length; i++) {
    const a = outer[i - 1]!, b = outer[i]!, c = inner[i]!, d = inner[i - 1]!
    m.quad(i % 3 === 0 ? '#ffebbf' : paper, a, b, c, d)
    if (i === 1 || i === 15) continue
    const seam = ([x, y]: V, [u, v]: V): V => [x + (u - x) * 0.042, y + (v - y) * 0.042, 0.025]
    m.quad(sandstone, [a[0], a[1], 0.025], seam(a, b), seam(d, c), [d[0], d[1], 0.025])
  }
  join(m, '#f6bf72', inner, rim(0, -0.13))
  join(m, '#976344', rim(0, -0.13), rim(0, -0.8))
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
    m.box(ink, x, spring * 0.82, 0.11 * w, 0.58 * w, 1.04 * w, 0.36 * w)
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
    leaves(m, s * 5.4, 11.84, -3.38, 1.05)
  }
  masonry(m, 6.7, 4.4, 2.62)
  // Rings seen one behind another, falling away into the tunnel.
  const tunnel = [
    arch(6.7, 4.4, -2.09), arch(5.77, 3.75, -2.91), arch(5.41, 3.51, -2.94),
    arch(4.11, 2.93, -4.28), arch(3.88, 2.77, -4.3), arch(2.86, 1.98, -5.42),
  ]
  for (const [i, col] of [ink, '#6c9899', '#123043', '#37606c', dark].entries())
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
  // Real fall of the ramp, from the apron down past the sill. The cheeks
  // shade it first, then the roof takes all the light.
  gate.below([[-w, lip], [w, lip], [w, -6], [-w, -6]], (cut) => {
    const y = (z: number) => (z - lip) * 0.25
    const row = (z: number, width: number): V[] => [[-width, y(z), z], [width, y(z), z]]
    const levels = [[lip, w], [2.26, w], [0, w], [-2.09, w], [-2.91, 5.77], [-4.28, 4.11], [-5.42, 2.86]] as const
    for (let i = 1; i < levels.length; i++) {
      const [z, x] = levels[i - 1]!, [t, u] = levels[i]!
      join(cut, ['#ebc68d', '#b09374', '#63838a', '#395a6c', ink, dark][i - 1]!, row(z, x), row(t, u))
      for (const s of [-1, 1]) {
        cut.quad(i < 3 ? sandstone : dark, [s * x, 0, z], [s * x, y(z), z], [s * u, y(t), t], [s * u, 0, t])
        if (i < 5) {
          const p = (d: number, r: number, h: number): V => [s * r, y(d) + h, d]
          cut.quad(steel, p(z, x - 0.55, 0), p(t, u - 0.55, 0), p(t, u - 0.55, 0.54), p(z, x - 0.55, 0.54))
          cut.quad(i < 3 ? stone : zinc, p(z, x - 0.55, 0.54), p(t, u - 0.55, 0.54), p(t, u, 0.54), p(z, x, 0.54))
        }
      }
    }
    cut.panel(night, 0, -1.7, -5.42, 5.72, 3.4)
    // A handrail on either side marks the fall against the level apron.
    for (const s of [-1, 1]) {
      const x = 6.39 * s
      for (const z of [lip - 0.4, 0.42, -1.9]) cut.box(ink, x, y(z) + 1.02, z, 0.27, 1.24, 0.27)
      cut.beam(gold, [x, 1.62, lip - 0.14], [x, y(-2) + 1.62, -2], 0.28)
    }
    cut.at([-1.95, y(0.14), 0.14], PI, () => cart(cut), 1.81, 0, 0.245)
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
      cut.lathe((_, i) => [ink, blue, sea, '#125064'][i]!, [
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
    for (const s of [-1, 1]) leaves(cut, s * 5.44, 0, -1.65, 1.32)
  })
  gate.below([[-4.25, -0.65], [4.25, -0.65], [4.25, 8.1], [-4.25, 8.1]], (cut) => {
    cut.panel(night, 0, -0.9, -0.6, 8.5, 2)
    flat(cut, dark, 0, -1.8, 0, 8.5, 1.3)
    for (let i = 0; i < 6; i++) {
      const z = 0.6 + i * 1.25, y = (i - 6) * 0.3
      flat(cut, i < 2 ? ink : steel, 0, y, z + 0.625, 8.5, 1.25)
      flat(cut, ['#386275', '#4b8290', '#70a1a5', '#99bcb3', '#cecfb6', stone][i]!, 0, y + 0.04, z + 0.78, 8.5, 0.39)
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
  hole: Point[]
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
    bays.push({ across: false, a, b, hole: [point(-half, a, false), point(half, a, false), point(half, b, false), point(-half, b, false)] })
  }
  for (let i = 0; i < 4; i++) {
    const o = arm(i), across = i % 2 === 1
    if (!o || (middle && !across)) continue
    const sign = [-z, x, z, -x][i]!
    const from = middle ? half : o[0], to = end(i)
    if (from === to) continue
    // If the centre is under something, mitre neighbouring arms. At
    // a walk even the corners of the opening stay clear of the paving.
    const edge = (s: number, d: number) => point(s * half, sign * d, across)
    const hole: Point[] = []
    for (const s of [-1, 1]) {
      const other = across ? (s === z ? 2 : 0) : (s === x ? 1 : 3)
      if (arm(other) && from < half) {
        const corner = edge(s, half), inner = point(s * from, sign * from, across)
        hole.push(...(s < 0 ? [corner, inner] : [inner, corner]))
      } else hole.push(edge(s, from))
    }
    hole.push(edge(1, to), edge(-1, to))
    bays.push({ across, a: sign < 0 ? -to : from, b: sign < 0 ? -from : to, hole })
  }
  const branch = middle && bays.length > 1
  const left = end(west) > half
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
    under(m, r.turn, opening.hole, (cut) => {
      flat(cut, '#4a7680', 0, -deep, 0, 40, 40)
      if (branch) corners(cut, false)
      for (const bay of middle ? bays : [opening]) set(cut, bay.across, () => {
        const { a, b, across } = bay, start = a === -12 ? -18 : a
        if (branch && !across && left) {
          if (start < -half) lining(cut, start, -half)
          if (b > half) lining(cut, half, b)
        } else lining(cut, start, b)
        const far = a > -12 && !(middle && across && a > 0)
        const near = b < 12 && !(middle && across && b < 0)
        if (far) {
          if (middle && !across && !arm(north)) cut.at([0, 0, 0], PI / 2, () => lining(cut, -half, half), [-1, 1, 1])
          else subway(cut, a)
          if (!branch || a < -half) shade(cut, a - 3.28, 1)
        }
        if (near && (!branch || b > half)) shade(cut, b - 4.6, -1)
        if (branch) {
          if (!across && a === -12 && r.pick !== 1) sconce(cut, -10.25)
        } else if (b - a > 18) {
          if (roof != null) bridge(cut, roof)
          sconce(cut, [-9.3, -8.1, -4.5, 2.4][r.pick]!)
          if (r.pick === 0) sconce(cut, 2.9)
        }
      })
    })
  }
  if (branch) corners(m, true)
  for (const { across, a, b } of bays) set(m, across, () => {
    if (branch) {
      if (across) rib(m, a + 2.22)
      return
    }
    if (b - a > 18) {
      if (roof != null) crown(m, roof)
      const pos = [-9.5, -5, 2.9, 10.4][r.pick]!
      rib(m, pos)
      if (r.pick === 2) rib(m, pos - 2.2)
    }
    if (middle || bays.length < 3) banks(m, a, b, r.pick)
  })
}

// Carry the turf round the exposed corners of the room. On the inside
// of a turn there is a rounded pier, on the outside a broad chamfer.
function corner(m: Cut, pier: boolean, above: boolean) {
  const edge: Point[] = pier
    ? [[-0.04, 3.8], [-0.72, 1.01], [-0.61, -0.61], [1.01, -0.72], [3.8, -0.04]]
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
    join(m, dark, earth, wall)
    join(m, '#28536a', wall, row(-deep, -0.66))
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

// The thickness of the sod, broken earth, shadow under the lip,
// and the blue-green haunch curving in to meet the floor.
function lining(m: Cut, a: number, b: number) {
  const section = (t: number): V[] => [
    [-half, 0, t], [-half, -0.46, t], [-half, -1.16, t], [-6.19, -1.48, t],
    [-6.23, -2.44, t], [-5.96, -3.2, t], [-5.3, -3.81, t], [-4.53, -deep, t],
  ]
  const p = section(a), q = section(b)
  for (const [i, col] of ['#438436', '#b36938', '#69402f', dark, '#164053', '#255469', ink].entries())
    m.quad(col, p[i]!, q[i]!, q[i + 1]!, p[i + 1]!)
}

function shade(m: Cut, t: number, sign: number) {
  const band = (col: string, a: number, b: number) => flat(m, col, 0, -deep + 0.025, t + sign * (a + b) / 2, 12, b - a)
  band(dark, -5.6, 1)
  band('#295064', 1, 2.8)
  band('#3b6471', 2.8, 4.3)
}

// Where the ground closes over it, look into the next length of
// barrel through an arch sunk completely below the lawn.
function subway(m: Cut, t: number) {
  const row = (x: number, h: number, z: number) => arch(x, -3.13, t + z, -deep, 8)
    .map(([u, y, v]): V => [u, y > -3.13 ? -3.13 + (y + 3.13) * h / x : y, v])
  m.panel('#b36938', 0, -0.55, t, 12, 1.1)
  m.panel('#408339', 0, -0.16, t + 0.06, 12, 0.33)
  m.panel('#654438', 0, -2.55, t, 12, 2.9)
  const a = row(5.44, 2.43, 0.13), b = row(4.57, 1.93, 0.14)
  fill(m, night, b)
  join(m, '#bfa781', a, b)
  join(m, ink, row(4.48, 1.91, 0.21), row(3.71, 1.49, 0.22))
}

function sconce(m: Cut, t: number) {
  // Each pool begins on the curved wall. The last of the reflected
  // light spreads further along the passage than across it.
  m.disc('#69847f', -3.21, -3.95, t, 4.53, 3.95, 12)
  m.disc('#929576', -3.65, -3.91, t, 3.75, 3.11, 12)
  m.disc('#d4b370', -3.91, -3.86, t, 2.66, 2.31, 12)
  const spill = (x: number, y: number, w: number): V[] =>
    [[x, y, t - w], [x, y, t - w * 0.56], [x, y, t + w * 0.56], [x, y, t + w]]
  const rows = [spill(-6.04, -1.77, 0.93), spill(-6.08, -2.44, 1.75), spill(-5.84, -3.2, 2.73), spill(-5, -3.8, 3.23)]
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1]!, b = rows[i]!
    for (let j = 1; j < a.length; j++) m.quad(j === 2 ? '#ebb04b' : '#977544', a[j - 1]!, a[j]!, b[j]!, b[j - 1]!)
  }
  m.at([-5.67, -2.02, t], PI / 2, () => {
    m.box(dark, 0, 0.1, 0.09, 2.15, 1.35, 0.58)
    m.box(steel, 0, 0.77, 0.38, 2.41, 0.31, 1.08)
    shine(m, () => m.box(lemon, 0, -0.05, 0.58, 1.84, 1.01, 0.76))
    m.panel(paper, 0, -0.02, 0.98, 1.48, 0.72)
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

function rib(m: Cut, t: number) {
  const edge = (z: number): V[] => [[-6, 0.46, z], [-4, 1.38, z], [0, 1.94, z], [4, 1.38, z], [6, 0.46, z]]
  join(m, '#bee5d6', edge(t), edge(t + 0.22))
  join(m, '#548391', edge(t), edge(t).map(([x, y, z]) => [x, y - 0.14, z]))
}

function banks(m: Cut, a: number, b: number, pick: Quarter) {
  for (const s of [-1, 1]) {
    const pos = (s < 0 ? 0.51 : 0.36) + (pick - 1) * 0.07
    const row = (u: number, h: number): V[] => {
      const z = a + u * (b - a)
      return [[s * (6 - h * (s < 0 ? 1.13 : 0.42)), 0.02, z], [s * (6 - h * (s < 0 ? 1.13 : 0.42)), h * 0.8, z], [s * (6.6 + h * 0.36), h, z], [s * (7 + h * 2.45), 0, z]]
    }
    const rows = [row(0, 0), row(0.16, 0.46), row(pos, s < 0 ? 1.64 : 0.97), row(pos + 0.18, 0.31), row(1, 0)]
    for (let i = 1; i < rows.length; i++) {
      const p = rows[i - 1]!, q = rows[i]!
      m.surface = tile.dimmed
      m.quad(turf, p[0]!, p[1]!, q[1]!, q[0]!)
      m.surface = tile.mound
      join(m, turf, p.slice(1), q.slice(1))
    }
    m.surface = tile.enamel
    if (b - a > 10) leaves(m, 6.22 * s, s < 0 ? 1.34 : 0.82, a + pos * (b - a), 1.43)
  }
}

export const inside: Staffway = {
  bare: half,
  inside: { deep, aside: 2.4, cart },
  run(m, r) {
    // The line in the hand is the one he chose.
    if (r.lit !== 'still') return b.run(m, r)
    if (r.over === 'grass') passage(m, r)
  },
  door(m, d) {
    if (d.lit !== 'still') return b.door(m, d)
    hatch(m, d)
  },
  mouth(m, d) {
    if (d.lit !== 'still') return b.mouth(m, d)
    entrance(m, d)
  },
}
