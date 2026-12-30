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
// Under the glass a third of every ink is the pane's own, and an orange that lies in the shade besides is brown. So there what he carries keeps its own ink on every side.
function cart(m: Cut, under = false) {
  const body = under ? '#ff8000' : orange, ends = under ? '#f06400' : ochre, load = under ? '#ffe2b0' : '#e49345', before = m.surface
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
  if (under) m.surface = tile.lit
  m.box(gold, 0, 1.35, -1.87, 1.55, 0.14, 0.15)
  m.box(body, 0, 0.99, 0, 1.85, 0.78, 2.48)
  for (const s of [-1, 1]) m.box(ends, 0, 0.93, 0.86 * s, 1.91, 0.73, 0.17)
  m.box(gold, 0, 1.38, 0, 2, 0.19, 2.59)
  m.box('#98442b', 0, 1.48, 0, 1.67, 0.06, 2.27)
  m.box(load, 0.05, 1.81, 0.45, 1.48, 0.81, 1.12)
  for (const s of [-1, 1]) m.box(cream, 0.05 + s * 0.49, 1.83, 0.45, 0.15, 0.84, 1.18)
  m.surface = before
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
  if (d.lit !== 'still') return gate.above((cut) => ring(cut, d.lit, 9.32, 4.4, 0.08))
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

function hatch(m: Cut, d: Door) {
  const side = d.from === 'left' ? -1 : d.from === 'right' ? 1 : 0
  const gate = site(m, d.turn, -side * 2.12, side ? 0.12 : 1.89, side ? 0.26 : 0.37)
  if (d.lit !== 'still') {
    lineIn(m, d.from, d.lit)
    const first = m.vertexCount
    gate.above((cut) => ring(cut, d.lit, 5.8, 4.26, 0.08))
    m.reshape(([x, y, z]) => [x, y, z - 0.23 * y], first)
    return
  }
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

// Four metres down puts the centre of the floor 4.90 m towards
// the near lip in plan. Allow another metre for the cart's wheels.
const deep = 4, half = 6

// Work across and along each bore, both coordinates increasing towards
// the eye. The cross-bore at a fork simply interchanges the two.
interface Bay {
  across: boolean
  a: number
  b: number
  far: boolean
  near: boolean
}

type Layer = 'room' | 'glass' | 'distant'

function passage(m: Cut, r: Run, layer: Layer) {
  const [ex, ez] = toEye(r.turn)
  const x = Math.sign(ex), z = Math.sign(ez)
  const point = (u: number, v: number, across: boolean): Point => across ? [x * v, z * u] : [x * u, z * v]
  const set = (cut: Cut, across: boolean, draw: () => void) =>
    cut.at([0, 0, 0], across ? PI / 2 : 0, draw, across ? [-z, 1, x] : [x, 1, z])
  const middle = r.sky.some(Boolean) && r.sky.every((o, i) => !(r.joins & (1 << i)) || o?.[0] === 0)
  const arm = (i: number) => r.joins & (1 << i) ? r.sky[i] : null
  const end = (i: number) => Math.min(arm(i)?.[1] ?? half, r.fence & (1 << i) ? 10.6 : 12)
  const closed = (i: number) => end(i) < 12 || !!(r.ends & (1 << i))
  const north = z > 0 ? 0 : 2, west = x > 0 ? 3 : 1
  const branch = middle && !!(arm(1) || arm(3))
  const bend = branch && r.joins === 3 && end(0) > half && end(1) > half
  const bays: Bay[] = []
  if (middle) bays.push({ across: false, a: -end(north), b: end(2 - north), far: closed(north), near: closed(2 - north) })
  for (let i = 0; i < 4; i++) {
    const o = arm(i), across = i % 2 === 1
    if (!o || (middle && !across)) continue
    const sign = [-z, x, z, -x][i]!
    // At a covered fork stop before the square shared with other arms.
    const fork = arm((i + 1) % 4) || arm((i + 3) % 4)
    const from = middle || fork || !o[0] ? half : o[0], to = end(i)
    if (from >= to) continue
    bays.push(sign < 0 ? { across, a: -to, b: -from, far: closed(i), near: !middle }
      : { across, a: from, b: to, far: !middle, near: closed(i) })
  }

  // Look into the same room through the non-overlapping rectangles of
  // the opening. Only the back and left walls can be seen through it.
  if (layer === 'room') for (const opening of bays) {
    const p = (u: number, v: number) => point(u, v, opening.across)
    const a = opening.a, b = opening.b - (opening.near && !(bend && opening.b === half) ? 0.5 : 0)
    const hole = [p(-half, a), p(half, a), p(half, b), p(-half, b)]
    // Cut away the outside corner along the same curve as the glazing.
    if (bend && !opening.across) {
      const corner = z < 0 ? (x > 0 ? 0 : 1) : (x > 0 ? 3 : 2)
      const arc = turns.slice(0, -1).map(([c, s]) => p(x * (half - 12 * c), -z * (half - 12 * s)))
      hole.splice(corner, 1, ...(x === -z ? arc : arc.reverse()))
    }
    under(m, r.turn, hole, (cut) => {
      flat(cut, '#dea467', 0, -deep, 0, 40, 40)
      if (middle || bays.length < 3) set(cut, opening.across, () => paving(cut, opening.a, opening.b, branch))
      if (branch && !opening.across && end(west) === half && arm(west)) set(cut, true, () => subway(cut, -half))
      // At this angle an opening sees its own bay and up to 4.9 m
      // into the one behind it. Skip the others: under clips the
      // room, but would repeat the stone above ground in full.
      const visible = (bay: Bay) => bay === opening || (middle && (opening.across ? opening.a >= half && !bay.across : bay.b <= -half))
      for (const bay of bays) if (visible(bay)) set(cut, bay.across, () => {
        const { a, b, across, far, near } = bay, start = a === -12 && !far ? -18 : a
        if (branch && !across && arm(west)) {
          if (start < -half) lining(cut, start, -half)
          if (b > half) lining(cut, half, b)
        } else lining(cut, start, b, !branch && b - a > 10)
        if (far) {
          if (branch && !across && !arm(north)) cut.at([0, 0, 0], PI / 2, () => lining(cut, -half, half), [-1, 1, 1])
          else subway(cut, a, !middle && bays.length > 2)
          if (b - a > 6 && !branch) shade(cut, a - 3.28, 1)
        }
        if (near && b - a > 6 && !branch) shade(cut, b - 4.6, -1)
        if (branch) {
          if (!opening.across && !across && a === -12 && !far && r.pick % 2 === 0) sconce(cut, -10.25)
        } else if (b - a >= 16) {
          sconce(cut, Math.max(a + 2.45, [-10.18, -8.2, -4.5, 2.38][r.pick]!))
          if (r.pick === 0 && b > 9) sconce(cut, 2.45)
        }
      })
    })
  }

  const sunny = (across: boolean) => (r.turn % 2 === 1) !== across
  if (!branch) {
    for (const bay of bays) set(m, bay.across, () => barrel(m, layer, bay, sunny(bay.across), r.pick))
    return
  }

  // A quarter turn takes the central square. At a fork divide that
  // square on its diagonals: the barrels share one groined vault.
  if (bend) set(m, false, () => elbow(m, layer, x, -z, sunny(false)))
  else if (layer === 'room') {
    // A single cap where the ridge bars meet at the crown of the vault.
    m.disc(edge, 0, 1.78, 0, 0.92, 0.92, 8)
    hoops(m, () => m.disc(white, 0, 1.79, 0, 0.72, 0.72, 8))
  }
  for (let i = 0; i < 4; i++) {
    const sign = [-z, x, z, -x][i]!, across = i % 2 === 1
    set(m, across, () => {
      if (!arm(i)) {
        if (!bend) hip(m, layer, sign)
        return
      }
      const extent = end(i)
      const bay = { across, a: sign < 0 ? -extent : half, b: sign < 0 ? -half : extent,
        far: sign < 0 && closed(i), near: sign > 0 && closed(i) }
      barrel(m, layer, bay, sunny(across), r.pick, bend ? 0 : sign)
    })
  }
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

function sconce(m: Cut, t: number) {
  // Each pool begins on the curved wall. The last of the reflected
  // light spreads further along the passage than across it.
  m.disc('#efb061', -2.75, -3.88, t, 3.75, 3.5, 10)
  m.disc('#ffc55b', -3.19, -3.84, t, 3.12, 2.57, 10)
  m.disc('#ffeb8a', -3.83, -3.78, t, 2.33, 1.87, 10)
  const spill = (x: number, y: number, w: number): V[] => [[x, y, t - w], [x, y, t + w]]
  const rows = [spill(-6.04, -1.77, 1.28), spill(-6.08, -2.44, 1.8), spill(-5.69, -3.2, 2.39), spill(-4.91, -3.8, 2.77)]
  for (let i = 1; i < rows.length; i++) join(m, ['#ffb543', '#ffdb69', '#ffee8b'][i - 1]!, rows[i - 1]!, rows[i]!)
  // The lantern and its patch of reflected light make one source.
  m.at([-5.69, -2.08, t], PI / 2, () => {
    m.panel(ink, 0, 0, 0.34, 2.15, 1.56)
    m.box(sea, 0, 0.77, 0.34, 2.48, 0.31, 1.16, false)
    shine(m, () => {
      m.panel('#fff7bf', 0, 0, 0.54, 1.78, 1.22)
      m.quad(lemon, [-0.89, -0.61, 0.54], [0.89, -0.61, 0.54], [1.31, -1.42, 0.54], [-1.31, -1.42, 0.54])
    })
  })
  shine(m, () => {
    join(m, '#ffdc61', spill(-5.09, -3.01, 1.27), spill(-4.65, -3.76, 1.84))
    m.disc('#ffdf64', -4.16, -3.75, t - 0.43, 1.92, 1.75, 10)
  })
}

// One section from the springing on the lawn to the top of the glass.
// The caps, ribs, end arches and the ribs in the groins use this curve.
const spring = 0.42, crest = 1.67
const height = (u: number) => spring + (crest - spring) * Math.sqrt(Math.max(0, 1 - (u / half) ** 2))
const white = '#f1fff8', edge = '#155c70', jade = '#37bebd'
const bow = [-6, -5.45, -3.85, 0, 3.85, 5.45, 6]
const profile = [-6, -5.82, -5.28, -4.38, -3.82, -2.82, -1.32, -0.28, 0, 0.28, 1.32, 2.82, 3.82, 4.38, 5.28, 5.82, 6]
const distant = [-6, -5.2, -3.5, -0.38, 0, 0.38, 3.5, 5.2, 6]

type Section = (u: number, h: number) => V
const straight = (t: number): Section => (u, h) => [u, h, t]

// The jambs project a little beyond the keystone. Where a bed or
// fence reaches the central vault, the arch tapers to its corners.
function stopAt(t: number, sign: number, d: number, u: number) {
  const reach = d + (sign > 0 ? 0.92 * (crest - height(u)) : 0)
  return t + sign * reach * (t * sign === -half ? 1 - (u / half) ** 4 : 1)
}

// The head of the opening descends from the last rib of the roof.
// The second, recessed arch is in the shade of the first.
function subway(m: Cut, t: number, small = false) {
  const curve = small ? [-6, -4.36, 0, 4.36, 6] : bow
  const arch = (w: number, y: number, z: number): V[] => [
    [-w, -deep, stopAt(t, 1, z, w)],
    ...curve.map((u): V => [u * w / half, y - 2.64 + 2.64 * Math.sqrt(1 - (u / half) ** 2), stopAt(t, 1, z, u * w / half)]),
    [w, -deep, stopAt(t, 1, z, w)],
  ]
  const rim: V[] = [[-6, -deep, stopAt(t, 1, 1.24, half)],
    ...curve.map((u): V => [u, height(u) + 0.1, stopAt(t, 1, 1.24, u)]), [6, -deep, stopAt(t, 1, 1.24, half)]]
  const lip = arch(4.86, 0.58, 1.24), back = arch(4.18, 0.29, 0.27)
  join(m, paper, rim, lip)
  if (small) return fill(m, night, lip)
  join(m, '#376375', lip, back)
  fill(m, night, back)
}

// Where solid turf comes right over the barrel. At the near end we
// see the grass and the rim, at the far end we see into the opening.
function abutment(m: Cut, t: number, sign: number, far: boolean) {
  const at = (d: number, rise: number): V[] => bow.map((u) =>
    [u, height(u) + rise, stopAt(t, sign, d, u)])
  const back = at(0.38, 0.09), front = at(1.24, 0.1)
  if (far) {
    const curve = (d: number, h: number): V[] => [-6, -4.23, 0, 4.23, 6].map((u) =>
      [u, height(u) + h, stopAt(t, sign, d, u)])
    join(m, '#e5f7df', curve(1.26, 0.12), curve(0.28, 0.1))
    join(m, edge, curve(1.26, 0.11), curve(2.64, 0.1))
    return
  }
  join(m, paper, front, back)
  const key = (u: number, d: number): V => [u, 1.79, stopAt(t, sign, d, u)]
  m.quad(gold, key(-0.76, 0.26), key(0.76, 0.26), key(0.57, 1.41), key(-0.57, 1.41))
  if (sign < 0) join(m, stone, front, at(1.24, -0.24))
  m.surface = tile.mound
  // Return over the pressed edge of the opening, then down to the lawn.
  join(m, turf, back, back.map(([x]) => [x, 0.41, t]))
  m.quad(turf, [-half, 0.41, t], [half, 0.41, t], [half, 0, t], [-half, 0, t])
  m.surface = tile.enamel
}

// The sky is brightest on the sunward shoulder. Leave the part over
// the cart clear enough to see the colour of what he is carrying.
function skin(m: Cut, a: Section, b: Section, sunny: boolean, layer: Layer) {
  const far = layer === 'distant'
  const stations = far ? distant : profile
  for (let i = 1; i < stations.length; i++) {
    const u = stations[i - 1]!, v = stations[i]!, x = (u + v) / 2, sun = x * (sunny ? 1 : -1)
    let col: string
    if (far) {
      col = Math.abs(x) < 0.4 ? '#c7efdf' : sun > 3.5 && sun < 5.2 ? '#b2f0e8'
        : Math.abs(x) > 5.2 ? '#34848a' : x < 0 ? '#61b3b2' : '#83cac1'
    } else {
      m.surface = tile.glint
      if (sun > 4.38 && sun < 5.28) col = white
      else if (Math.abs(x) > 5.82) col = '#00546f'
      else if (Math.abs(x) > 5.28) col = '#009fc3'
      else if (x < -3.82) col = '#009fc8'
      else if (x < -2.82) col = '#36cfe6'
      else if (x < -1.32) col = '#7ae3ee'
      else if (x > 4.38) col = '#36c2d3'
      else {
        m.surface = tile.pane
        col = x < -0.28 ? '#5cb6bd' : x < 0 ? '#96f6f6' : x < 2.82 ? '#92b1aa' : '#37abc8'
      }
    }
    m.quad(col, a(u, height(u)), b(u, height(u)), b(v, height(v)), a(v, height(v)))
  }
  m.surface = tile.enamel
}

// A flash across the long reflection at the outside of a pane.
function flash(m: Cut, t: number, s: number) {
  const corner = (u: number, d: number): V => [s * u, height(u) + 0.025, t + s * (d - u * 0.43)]
  m.surface = tile.glint
  for (const [d, w, start] of [[0, 1.07, 0.43], [1.59, 0.38, 2.66]] as const) {
    const section = (u: number): V[] => [corner(u, d), corner(u, d + w * (u - start) / 5)]
    join(m, white, section(start), section(3.82))
    join(m, white, section(3.82), section(5.28))
    join(m, '#cffbff', section(5.28), section(5.82))
  }
  m.surface = tile.enamel
}

/** What holds the glass. */
function hoops(m: Cut, draw: () => void) {
  const before = m.surface
  m.surface = tile.hoop
  draw()
  m.surface = before
}

function ridge(m: Cut, a: Section, b: Section) {
  const band = (col: string, u: number, h: number, v: number, k: number) =>
    m.quad(col, a(u, h), b(u, h), b(v, k), a(v, k))
  hoops(m, () => {
    band(white, -0.22, 1.77, 0.22, 1.77)
    band(edge, 0.22, 1.77, 0.34, 1.65)
  })
}

function rib(m: Cut, t: number) {
  const row = (d: number, y: number): V[] => profile.map((u) => [u, height(u) + y, t + d - 1.04 * (height(u) - spring)])
  hoops(m, () => {
    join(m, white, row(-0.36, 0.1), row(0.36, 0.1))
    join(m, edge, row(0.36, 0.1), row(0.36, -0.29))
  })
}

function gutter(m: Cut, s: number, a: number, b: number, shade: boolean) {
  if (b <= a) return
  const strip = (col: string, u: number, h: number, v: number, k: number) =>
    m.quad(col, [s * u, h, a], [s * u, h, b], [s * v, k, b], [s * v, k, a])
  if (shade) {
    m.surface = tile.dimmed
    strip(turf, 6.15, 0.045, 7.12, 0.045)
    m.surface = tile.mound
    strip(turf, 7.12, 0.24, 8.37, 0.01)
    m.surface = tile.enamel
  }
  hoops(m, () => {
    strip(edge, 6.28, 0.03, 6.28, spring + 0.06)
    strip(white, 6.28, spring + 0.06, 5.87, spring + 0.06)
  })
}

function barrel(m: Cut, layer: Layer, bay: Bay, sunny: boolean, pick: Quarter, wedge = 0) {
  const { a, b, far, near } = bay
  const start = a + (far ? 1.18 : 0), stop = b - (near ? 1.18 : 0)
  const diagonal: Section = (u, h) => [u, h, wedge * Math.abs(u)]
  const into = (t: number, sign: number): Section => (u, h) => [u, h, stopAt(t, sign, 1.18, u)]
  const first = wedge > 0 ? diagonal : far ? into(a, 1) : straight(a)
  const last = wedge < 0 ? diagonal : near ? into(b, -1) : straight(b)
  if (layer !== 'glass') {
    if (far) abutment(m, a, 1, layer === 'distant')
    if (near) abutment(m, b, -1, layer === 'distant')
  }
  if (layer !== 'room') {
    skin(m, first, last, sunny, layer)
    if (layer === 'glass' && !wedge && b - a > 12) {
      flash(m, start + 1.36, -1)
      if (pick !== 2) flash(m, stop - (pick === 0 ? 0.87 : 1.67), 1)
    }
    return
  }
  for (const s of [-1, 1]) gutter(m, s, far ? a + 0.18 : a, near ? b - 0.18 : b, sunny !== (s > 0))
  ridge(m, first, last)
  if (wedge) {
    const row = (d: number): V[] => bow.map((u) => [u, height(u) + 0.07, wedge * Math.min(Math.max(-a, b), Math.abs(u) + d)])
    hoops(m, () => join(m, '#d0f5e9', row(0), row(0.34)))
  } else if (b - a >= 12) {
    const ribs = [[-6.77, 11.27], [-1.52], [-7.72, 5.5], [2.59]][pick]!
    for (const t of ribs) if (t > start + 1.75 && t < stop - 0.6) rib(m, t)
    const bank = a + (b - a) * (0.32 + pick * 0.12)
    leaves(m, -6.9, 0.1, bank, 1.14)
    leaves(m, 6.98, 0.08, bank + 2.27, 0.94)
  }
}

// Where a fourth arm is absent, the fourth triangle of the groin
// slopes down to a straight sill.
function hip(m: Cut, layer: Layer, sign: number) {
  if (layer === 'room') {
    m.at([0, 0, 0], -PI / 2, () => gutter(m, sign, -half, half, true))
    return
  }
  const side = (s: number): Section => (u, h) => [s * Math.abs(u), h, sign * Math.abs(u)]
  const left = side(-1), right = side(1)
  const stations = layer === 'distant' ? [0, 3.5, 5.2, 6] : profile.slice(8)
  for (let i = 1; i < stations.length; i++) {
    const u = stations[i - 1]!, v = stations[i]!
    m.surface = layer === 'distant' ? tile.enamel : u > 4 ? tile.glint : tile.pane
    m.quad(u > 5 ? jade : '#87dfdd', left(u, height(u)), right(u, height(u)), right(v, height(v)), left(v, height(v)))
  }
  m.surface = tile.enamel
}

// Sweep the entire profile round the inside corner. The outside of
// the turn curves back into a triangle of lawn.
const turns: Point[] = [[1, 0], [0.97, 0.46], [0.79, 0.79], [0.46, 0.97], [0, 1]]
function elbow(m: Cut, layer: Layer, sx: number, sz: number, sunny: boolean) {
  const at = (i: number, sign: number): Section => {
    const [c, s] = turns[i]!
    return (u, h) => [sx * (half - (half - sign * u) * c), h, sz * (half - (half - sign * u) * s)]
  }
  for (let i = 1; i < turns.length; i++) {
    const sign = i <= 2 ? sx : sz, a = at(i - 1, sign), b = at(i, sign)
    if (layer !== 'room') skin(m, a, b, i <= 2 ? sunny : !sunny, layer)
    else {
      ridge(m, a, b)
      const s = -sign * half
      m.surface = tile.mound
      const outside: V = [-sx * 6.86, 0.19, -sz * 6.86]
      m.tri(turf, outside, a(s, spring), b(s, spring))
      if (i === 1) m.tri(turf, outside, a(s, spring), [-sx * 7.31, 0.02, sz * half])
      if (i === 4) m.tri(turf, outside, b(s, spring), [sx * half, 0.02, -sz * 7.31])
      m.surface = tile.enamel
      m.quad(edge, a(s, spring + 0.13), b(s, spring + 0.13), b(s, 0.03), a(s, 0.03))
      m.quad('#c1f8ea', a(s, spring + 0.13), b(s, spring + 0.13), b(s + sign * 0.37, spring + 0.49), a(s + sign * 0.37, spring + 0.49))
    }
  }
  if (layer === 'room') {
    // One hoop on the turn, fanning out towards the outside rail.
    const before = at(1, sx), after = at(2, sx)
    const hoop = (t: number, rise: number): V[] => profile.map((u) => {
      const h = height(u) + rise, a = before(u, h), b = after(u, h)
      return [a[0] + (b[0] - a[0]) * t, h, a[2] + (b[2] - a[2]) * t]
    })
    const face = sz > 0 ? 0.18 : 0.43
    hoops(m, () => {
      join(m, white, hoop(0.18, 0.1), hoop(0.43, 0.1))
      join(m, edge, hoop(face, 0.1), hoop(face, -0.23))
    })
    leaves(m, -sx * 5.25, 0.18, -sz * 5.25, 1.16)
    leaves(m, sx * 6.62, 0.04, sz * 6.62, 1.23)
  }
}

export const inside: Staffway = {
  bare: half,
  floor: { deep, aside: 2.4 },
  cart: (m) => cart(m, true),
  glass(m, r) {
    if (r.lit === 'still' && r.over === 'grass' && !r.far) passage(m, r, 'glass')
  },
  run(m, r) {
    if (r.lit !== 'still') return line(m, r.joins, r.lit)
    if (r.over === 'grass') passage(m, r, r.far ? 'distant' : 'room')
  },
  door: hatch,
  mouth: entrance,
}
