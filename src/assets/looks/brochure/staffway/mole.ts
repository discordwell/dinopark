/** The mole's run: the turf itself raised in one long rounded back. */
import { type Cut, type V, PI, blue, cream, glass, gold, ink, lemon, orange, paper, random, sea, tile } from '../ink.ts'
import { steel, zinc, ochre } from '../works.ts'
import { b } from './b.ts'
import { SQUARE, type Door, type Mouth, type Run, type Staffway } from './seam.ts'
import { toEye, under } from './under.ts'

const edge = SQUARE / 2, radius = 6
const turf = '#70bd66', dark = '#092c40'
type Point = [x: number, z: number]

function tuft(m: Cut, at: V, size: number, flower?: string) {
  m.at(at, at[0] * 1.8 + at[2], () => {
    for (let i = 0; i < 5; i++) m.at([0, 0, 0], i * 1.26, () => {
      const tip: V = [0, i % 2 ? 0.58 : 0.89, i % 2 ? 1.01 : 0.62]
      m.tri('#328748', [-0.33, -0.16, 0], [0, 0.37, 0.32], tip)
      m.tri(i % 2 ? '#a8d642' : '#7ebc39', [0, 0.37, 0.32], [0.34, -0.16, 0], tip)
    })
    if (!flower) return
    m.tri('#4f983d', [0, -0.24, 0], [-0.1, 1, 0], [0.09, 1, 0])
    m.tri('#eb973b', [0, 0.65, 0], [-0.53, 0.97, 0], [0.53, 0.97, 0])
    m.quad(flower, [-0.59, 1, 0], [0, 0.98, 0.48], [0.55, 1, 0], [-0.14, 1.16, -0.51])
    m.tri(lemon, [-0.24, 1.07, 0], [0.15, 1.09, 0.22], [0.1, 1.18, -0.24])
  }, size)
}

// A little pool of amber seen through a bull's-eye, in a blue cast socket.
function eye(m: Cut, at: V) {
  m.at(at, 0, () => {
    m.lathe((_, j) => [dark, sea, zinc, ink][j]!, [
      [-1.14, 1.65, 1.65], [0.02, 1.55, 1.55], [0.28, 1.36, 1.36],
      [0.28, 1.13, 1.13], [0.1, 1.02, 1.02],
    ], 12, false)
    m.surface = tile.evening
    m.disc(gold, 0, 0.1, 0, 1.03, 1.03, 12)
    m.disc('#fff19a', 0, 0.14, 0.09, 0.86, 0.77, 10)
    m.surface = tile.enamel
    m.quad(paper, [-0.92, 0.21, 0], [-0.71, 0.21, 0.51], [0.38, 0.21, -0.78], [0, 0.21, -0.9])
  })
}

// A section from the crown down to the meadow. Two tones at the foot
// cast a soft shadow which turns with the sun, even round an elbow.
const profile = [[0, 3.65], [1.4, 3.48], [2.8, 2.89], [4, 1.9], [5.15, 0.46], [radius, 0.04]] as const
type Rib = (w: number, y: number) => V

function back(m: Cut, r: Run) {
  const arms = r.sky.map((o, i) => r.joins & (1 << i) ? o : null)
  // A service building can put a door in the middle of an unfenced dead end.
  const doorstep = r.joins === 1 && !r.fence
  const whole = r.over === 'grass' && !doorstep && r.sky.every((o, i) => !(r.joins & (1 << i)) || o?.[0] === 0)
  const clear = r.over === 'mouth' ? 10.65 : doorstep ? 9 : 4
  const [sx, sz] = ([[0.57, -0.82], [-0.82, -0.57], [-0.57, 0.82], [0.82, 0.57]] as const)[r.turn]
  const rib = (point: Rib, dx: number, dz: number) => {
    const shade = Math.max(0, sx * dx + sz * dz)
    return [...profile.map(([w, h]) => point(w, h)), point(radius + 1.55 * shade, 0.032), point(radius + 2.6 * shade, 0.022)]
  }
  function sweep(rows: V[][]) {
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1]!, b = rows[i]!
      for (let k = 1; k < a.length; k++) {
        const l = a[k - 1]!, p = a[k]!, q = b[k]!, t = b[k - 1]!
        if (k >= profile.length && l[0] === p[0] && l[2] === p[2] && t[0] === q[0] && t[2] === q[2]) continue
        m.surface = k === profile.length ? tile.dimmed : k > profile.length ? tile.shade : tile.mound
        m.quad(turf, l, p, q, t)
      }
    }
  }
  // The next square can be entirely under a building or the river.
  // In a continuous run these ends are wholly inside the hill.
  function close(row: V[]) {
    m.surface = tile.mound
    for (let j = 1; j < profile.length; j++) {
      const a = row[j - 1]!, b = row[j]!
      m.quad(turf, a, b, [b[0], 0, b[2]], [a[0], 0, a[2]])
    }
  }

  const swell = [0.13, -0.075, 0.055, -0.03][r.pick]!
  const end = (i: number) => Math.min(arms[i]?.[1] ?? edge, r.fence & (1 << i) ? edge - 0.65 : edge)
  const fall = (d: number, length = 5.8) => Math.sin(PI / 2 * Math.min(1, Math.max(0, d / length)))
  const elbow = whole && r.joins === 3 && arms[0]![1] === edge && arms[1]![1] === edge
  if (elbow) {
    // Concentric quarters of a circle with a short straight on either end.
    const bend = 9.6
    for (const s of [-1, 1]) {
      const rows = [rib((w, y) => [s * w, end(0) === edge ? y : 0, -end(0)], s, 0)]
      for (let j = 0; j <= 7; j++) {
        const angle = PI / 2 * j / 7, c = Math.cos(angle), d = Math.sin(angle)
        rows.push(rib((w, y) => {
          const reach = bend - s * w
          const x = bend - reach * c, z = reach * d - bend
          const from = end(0) === edge ? 1 : fall(end(0) + z)
          const to = end(1) === edge ? 1 : fall(end(1) - x)
          return [x, y * (1 + swell * c * d) * from * to, z]
        }, s * c, -s * d))
      }
      rows.push(rib((w, y) => [end(1), end(1) === edge ? y : 0, -s * w], 0, -s))
      sweep(rows)
      if (end(0) === edge) close(rows[0]!)
      if (end(1) === edge) close(rows.at(-1)!)
    }
  } else {
    const dirs: Point[] = [[0, -1], [1, 0], [0, 1], [-1, 0]]
    for (const [i, open] of arms.entries()) {
      if (!open) continue
      const [u, v] = dirs[i]!
      const a = whole ? 0 : Math.max(open[0], clear)
      const b = end(i)
      if (b <= a) continue
      for (const s of [-1, 1]) {
        const next = (i + s + 4) % 4, joins = whole && arms[next]
        const dx = -s * v, dz = s * u
        const rows = [0, 0.26, 0.54, 0.78, 1].map((t) => {
          const corner = joins ? Math.max(0, 1 - t * 2.5) * PI / 4 : 0
          const point: Rib = (w, y) => {
            if (t === 1) return [b * u + w * dx, b === edge ? y : 0, b * v + w * dz]
            // Both arms begin on the same diagonal, at the same height.
            const reach = joins ? Math.min(b, end(next)) : b
            const offset = joins ? Math.min(w, reach) : w
            const bow = joins ? 0.27 * Math.min(offset, reach - offset) : 0
            const start = joins ? offset + bow : whole ? 0 : Math.max(a, Math.min(w, b))
            const d = start + t * (b - start), spread = Math.sin(t * PI)
            const x = offset + bow * (1 - t) ** 4 + (joins ? 0 : w * spread * (swell + 0.065 * s))
            let height = y * (1 + spread * (swell + (i % 3 - 1) * 0.046))
            if (!whole) height *= fall(d - start, Math.min(5.8, Math.max(1, b - start)))
            if (b < edge) height *= fall(b - d)
            if (joins && end(next) < edge) height *= 1 - (1 - t) ** 2 * (1 - fall(end(next) - x))
            return [d * u + x * dx, height, d * v + x * dz]
          }
          return rib(point, dx * Math.cos(corner) + u * Math.sin(corner), dz * Math.cos(corner) + v * Math.sin(corner))
        })
        sweep(rows)
        if (b === edge) close(rows.at(-1)!)
      }
    }
    if (whole && r.joins <= 1) {
      const steps = r.joins ? 8 : 16
      sweep(Array.from({ length: steps + 1 }, (_, j) => {
        const x = Math.cos(j * PI / 8), z = Math.sin(j * PI / 8)
        return rib((w, y) => [w * x, y, w * z], x, z)
      }))
    }
  }

  // Pick flowers on the actual facets, so their roots follow the rise
  // and fall of the back. Leave the paving and the square edges alone.
  m.surface = tile.enamel
  if (doorstep || r.over === 'mouth') return
  const rnd = random(7883 + 347 * r.pick + 71 * r.joins)
  const places: V[] = []
  m.facets(([a, b, c], _, surface) => {
    if (surface !== tile.mound) return
    const p = rnd() * 0.66, q = (1 - p) * rnd()
    const at = a.map((x, i) => x + (b[i]! - x) * p + (c[i]! - x) * q) as V
    if (at[1] > (whole ? 0.48 : 1.45) && Math.max(Math.abs(at[0]), Math.abs(at[2])) < 10.8) places.push(at)
  })
  let light: V | undefined
  if (whole && r.pick !== 2) {
    const z = [-2.5, 6.3, 0, -6.6][r.pick]!
    const score = ([x, h, d]: V) => Math.abs(d - z) + Math.abs(x) * 0.4 - h * 6
    light = places.filter((p) => p[1] > 2.7).sort((p, q) => score(p) - score(q))[0]
    if (light) eye(m, light)
  }
  for (let i = 0; i < 8 && places.length; i++) {
    const at = places[Math.floor(rnd() * places.length)]!
    if (light && Math.hypot(light[0] - at[0], light[2] - at[2]) < 2.2) continue
    tuft(m, at, 0.57 + rnd() * 0.58, i % 3 ? undefined : [paper, '#ffce21', '#ff7045'][(i / 3 + r.pick) % 3])
  }
}

// The stone arch and the round frame of the pen door share the same
// chamfer, pale voussoirs and projecting keystone.
const stone = '#ffe4ae', chalk = '#fff6db', sand = '#d5ad7d', joint = '#967960'
function ring(m: Cut, y: number, inner: number, outer: number, half: boolean) {
  const count = half ? 13 : 22
  const arc = (half ? PI : 2 * PI) / count
  const p = (a: number, radius: number, z: number): V => [radius * Math.sin(a), y + radius * Math.cos(a), z]
  for (let j = 0; j < count; j++) {
    const i = j - (half ? 6 : 0), a = (i - 0.5) * arc, b = a + arc
    const z = i === 0 ? 0.97 : 0.58, r = outer + (i === 0 ? 0.27 : 0)
    const band = (col: string, d: number, h: number, e: number, k: number) =>
      m.quad(col, p(a, d, h), p(b, d, h), p(b, e, k), p(a, e, k))
    band(sand, outer - 0.28, -1.95, r, 0.27)
    band(chalk, r, 0.27, r - 0.29, z)
    band(i === 0 ? chalk : i % 3 ? stone : '#ffedc5', r - 0.29, z, inner + 0.24, z)
    band(sand, inner + 0.24, z, inner, 0.29)
    band(joint, inner, 0.29, inner, -0.44)
    if (i === 0) {
      for (const e of [a, b]) {
        m.quad(sand, p(e, inner, 0.29), p(e, inner + 0.24, z), p(e, r - 0.29, z), p(e, r, 0.27))
        m.tri(sand, p(e, r, 0.27), p(e, outer - 0.28, -1.95), p(e, outer, 0.27))
      }
    }
    m.quad(joint, p(b - 0.009, inner + 0.24, z + 0.02), p(b + 0.009, inner + 0.24, z + 0.02),
      p(b + 0.006, r - 0.29, z + 0.02), p(b - 0.006, r - 0.29, z + 0.02))
  }
}

function skin(m: Cut, ink: string, a: V[], b: V[]) {
  for (let i = 1; i < a.length; i++) m.quad(ink, a[i - 1]!, a[i]!, b[i]!, b[i - 1]!)
}

function vault(w: number, h: number, z: number): V[] {
  const points: V[] = [[-w, 0, z]]
  for (let j = 0; j <= 13; j++) {
    const a = PI * (j / 13 - 0.5)
    points.push([w * Math.sin(a), h + w * Math.cos(a), z])
  }
  points.push([w, 0, z])
  return points
}

// Slope of the earth behind the cut, from the masonry to the level lawn.
function hill(m: Cut, depth: number, side: number) {
  const top = vault(6.96, 6.25, -1.93)
  // On a side approach most of the spoil lies away from the gate.
  const bank = (z: number, rise: number, flare: number, shoulder: number): V[] => top.map(([x, y]) => {
    const foot = 1 - y / 14
    const out = side * x < 0 ? shoulder * foot : 0
    const width = x * (1 + flare * foot) + side * ((z + 1.93) * 0.42 - out)
    return [width, rise * y, z + out * 0.35]
  })
  m.surface = tile.mound
  // Keep the high part over the last arch, 5.88 m inside the opening.
  const rows = [top, bank(-3.06, 0.99, 0.085, 2.63), bank(-5.55, 0.82, 0.14, 5.08),
    bank(-depth * 0.7, 0.71, 0.09, 4.97), bank(-depth * 0.85, 0.26, 0.025, 2.49),
    bank(-depth, 0, -0.19, -1.7)]
  for (let i = 1; i < rows.length; i++) skin(m, turf, rows[i - 1]!, rows[i]!)
  m.surface = tile.enamel
  for (const [i, j] of [[1, 5], [1, 9], [2, 8], [2, 12], [3, 3], [3, 10], [3, 11], [3, 14], [4, 5], [4, 12]] as const)
    tuft(m, rows[i]![j]!, 1.04, j % 2 ? paper : undefined)
}

function portal(m: Cut) {
  ring(m, 6.25, 5.3, 7.25, true)
  // Successive arches fall into blue shadow, well clear of the cart.
  const ribs = [
    vault(5.3, 6.25, -0.44), vault(5.3, 6.25, -1.25), vault(4.8, 5.88, -1.61),
    vault(4.77, 5.65, -2.08), vault(4.58, 5.16, -3.34), vault(4.24, 4.85, -3.54), vault(4.21, 4.7, -4.23),
  ]
  for (const [i, col] of ['#497683', '#31586c', '#589299', '#143e55', '#275369', '#0d3248'].entries())
    skin(m, col, ribs[i]!, ribs[i + 1]!)
  const end = vault(3.81, 3.98, -5.88)
  skin(m, '#12364c', ribs.at(-1)!, end)
  for (let i = 2; i < end.length; i++) m.tri('#071f35', end[0]!, end[i - 1]!, end[i]!)
  m.surface = tile.evening
  m.box(cream, 0, 8.52, -4.67, 1.85, 0.27, 0.46)
  m.surface = tile.enamel
  for (const s of [-1, 1]) {
    m.box(sand, s * 6.32, 3.125, -0.85, 1.96, 6.25, 2.23, false)
    for (let j = 0; j < 3; j++) m.box(j === 1 ? '#ffedc5' : stone, 6.27 * s, 1.04 + j * 2.08, 0.38, 1.89, 2.01, 0.41)
    for (const y of [0.69, 6.04]) {
      m.box(y < 1 ? sand : stone, s * 6.29, y, -0.37, 2.49, y < 1 ? 1.38 : 0.52, 2.68)
      m.box(chalk, s * 6.29, y + (y < 1 ? 0.69 : 0.29), -0.37, 2.63, 0.21, 2.78)
    }
    m.box(dark, 5.14 * s, 4.08, -0.59, 0.64, 2.14, 0.9)
    m.surface = tile.evening
    m.box(lemon, 5.04 * s, 4.08, -0.48, 0.66, 1.63, 0.86)
    m.box(cream, 4.31 * s, 2.23, -2.85, 0.43, 1.12, 0.48)
    m.box(gold, 3.67 * s, 0.92, -5.08, 0.31, 0.67, 0.37)
    m.surface = tile.enamel
  }
}

// The yard tipper in miniature. The crate and its two straps face uphill.
function cart(m: Cut) {
  for (const s of [-1, 1]) {
    for (const z of [-1.62, 1.53]) m.at([1.43 * s, 0.59, z], 0, () => {
      m.post(dark, 0, 0, 0, 0.6, 0.46, 0.6, 9)
      m.disc(cream, 0, 0.25, 0, 0.34, 0.34, 9)
    }, 1, -s * PI / 2)
    m.box(cream, 1.3 * s, 2.26, -0.52, 0.18, 1.39, 0.18)
  }
  m.box(steel, 0, 0.84, 0, 2.63, 0.56, 5.22)
  m.box(orange, 0, 1.43, -1.59, 2.9, 0.86, 2.14)
  m.box(glass, 0, 2.34, -1.51, 2.65, 1.14, 1.95)
  m.box(gold, 0, 2.93, -1.57, 3.13, 0.26, 2.42)
  m.box(cream, 0, 3.11, -1.57, 2.94, 0.13, 2.18)
  m.box(ochre, 0, 1.2, 1.08, 3, 0.56, 3.2)
  m.box(gold, 0, 1.59, 1.08, 3.13, 0.33, 3.26)
  m.box('#c27b4c', 0, 2.12, 1.09, 2.27, 1.18, 1.87)
  m.box('#f5ae58', 0, 2.73, 1.09, 2.38, 0.17, 1.95)
  for (const s of [-1, 1]) {
    m.box(cream, s * 0.82, 2.25, 1.09, 0.2, 1.18, 2.03)
    m.panel(lemon, s * 1.03, 1.21, 2.7, 0.61, 0.24)
  }
  m.box(dark, 0, 0.79, 2.69, 3.14, 0.3, 0.26)
}

function downhill(m: Cut, length: number, side: number) {
  const grade = 0.29, level = (z: number) => (z - length) * grade
  const stops = [-5.88, -1.7, 0.68, length * 0.72, length]
  for (let j = 0; j < stops.length - 1; j++) {
    const a = stops[j]!, b = stops[j + 1]!
    const p = (x: number, z: number, up = 0): V => [x, level(z) + up, z]
    const floor = (col: string, x: number, w: number, up = 0) =>
      m.quad(col, p(x, a, up), p(x, b, up), p(w, b, up), p(w, a, up))
    floor(['#184b5a', '#467680', '#a29b84', '#d1b182'][j]!, -5.3, 5.3)
    for (const s of [-1, 1]) {
      const x = s * 5.3
      m.quad(j < 2 ? '#183952' : '#836e5f', [x, 0, a], [x, 0, b], p(x, b), p(x, a))
      floor(j < 2 ? '#326271' : sand, 4.23 * s, x, 0.13)
      m.quad(steel, p(4.23 * s, a), p(4.23 * s, b), p(4.23 * s, b, 0.13), p(4.23 * s, a, 0.13))
      m.surface = tile.evening
      floor(j ? cream : gold, 4.23 * s, 4.59 * s, 0.15)
      m.surface = tile.enamel
    }
  }
  m.panel('#071f35', 0, -2.41, -5.87, 10.6, 5)
  const z = length * 0.15 - 0.92, x = -side * 0.97
  m.at([x, level(z) + 0.02, z], 0, () => {
    m.disc('#433e37', 0, 0, 0, 2.08, 3.32, 10)
    cart(m)
  }, 1, 0, -Math.atan(grade))
}

// under() needs its opening in the square's coordinates, before m.at.
function opening(x: number, z: number, yaw: number) {
  return (u: number, v: number): Point =>
    [x + u * Math.cos(yaw) + v * Math.sin(yaw), z + v * Math.cos(yaw) - u * Math.sin(yaw)]
}

function entrance(m: Cut, d: Mouth) {
  const side = d.yard === 'front' ? 0 : d.yard === 'right' ? 1 : -1
  const dir = Math.sign(toEye(d.turn)[0]), yaw = dir * (side ? 0.11 : 0.32)
  const x = side * 4.05, z = side ? 5.68 : -0.7, length = side ? 4.1 : 8.1
  const point = opening(x, z, yaw)
  const left = point(-5.3, length), right = point(5.3, length)
  const pave = ([u, v]: Point): V => [u, 0.045, v]
  const apron = '#c09b76'
  if (side) {
    const gate: V = [12 * side, 0.045, 8], corner: V = [side * 8.77, 0.045, 10.58]
    m.quad(apron, gate, [12 * side, 0.045, -8], pave(point(side * 5.3, 0)), pave(point(side * 5.3, length)))
    m.tri(apron, gate, pave(point(side * 5.3, length)), corner)
    m.quad(apron, corner, pave(point(side * 5.3, length)), pave(point(-side * 5.3, length)), [-side * 2.63, 0.045, 10.58])
  } else m.quad(apron, pave(left), pave(right), [8, 0.045, 12], [-8, 0.045, 12])
  m.at([x, 0, z], yaw, () => {
    hill(m, side ? 14.6 : 9.2, side)
    portal(m)
    for (const s of [-1, 1]) {
      const p = (x: number, h: number, v: number): V => [s * x, h, v]
      const a = p(5.3, 1.55, 0.6), b = p(5.3, 0.14, length)
      const c = p(6.65, 1.55, 0.6), e = p(6.28, 0.14, length)
      m.quad(sand, a, b, p(5.3, 0, length), p(5.3, 0, 0.6))
      m.quad(stone, c, e, p(6.28, 0, length), p(6.65, 0, 0.6))
      m.quad(chalk, a, b, e, c)
      m.quad(sand, e, b, p(5.3, 0, length), p(6.28, 0, length))
    }
  })
  under(m, d.turn, [point(-5.3, -5.88), point(5.3, -5.88), right, left], (cut) =>
    cut.at([x, 0, z], yaw, () => downhill(cut, length, dir)))
}

// The door leans back into the earth. Its sill is five steps down.
function wheel(m: Cut) {
  m.lathe((_, i) => [ochre, lemon, gold, ochre, '#a95e26'][i]!, [
    [1.02, 2.47, 2.47], [1.36, 2.47, 2.47], [1.52, 2.32, 2.32],
    [1.52, 2.06, 2.06], [1.37, 1.93, 1.93], [1.02, 1.93, 1.93],
  ], 16, false)
  for (let i = 0; i < 3; i++) m.at([0, 1.25, 0], PI * i / 3, () => m.box(gold, 0, 0, 0, 4.28, 0.25, 0.29))
  m.post(ochre, 0, 0.97, 0, 0.64, 1.28, 0.64, 10)
  m.disc(lemon, 0, 1.62, 0, 0.57, 0.57, 10)
  m.disc(ink, 0, 1.66, 0, 0.31, 0.31, 6)
}

function hatch(m: Cut) {
  ring(m, 0, 4.56, 6.01, false)
  m.at([0, 0, 0], 0, () => {
    m.lathe((_, i) => [dark, blue, glass, dark, sea][i]!, [
      [-1.9, 4.65, 4.65], [0.06, 4.65, 4.65], [0.53, 4.29, 4.29],
      [0.53, 3.66, 3.66], [0.28, 3.41, 3.41], [0.3, 3.1, 3.1],
    ], 20, false)
    m.disc('#10435b', 0, 0.3, 0, 3.12, 3.12, 20)
    for (let i = 0; i < 12; i++) m.at([0, 0, 0], PI * i / 6, () =>
      m.disc(cream, 0, 0.57, 3.98, 0.16, 0.16, 6))
    wheel(m)
  }, 1, 0, PI / 2)
  for (const sign of [-1, 1]) {
    const y = sign * 1.88
    m.box(steel, -4.13, y, 0.72, 1.96, 0.76, 0.47)
    m.post(zinc, -4.24, y, 1, 0.33, 1.23, 0.33, 7)
    m.box(ink, 4.13, y, 0.69, 1.53, 0.71, 0.47)
    m.panel(zinc, 4.13, y, 0.95, 1.33, 0.39)
  }
  m.box(ink, 0, 5.1, 0.99, 2.86, 0.86, 0.58)
  m.surface = tile.evening
  m.box(lemon, 0, 5.1, 1.32, 2.33, 0.46, 0.19)
  m.surface = tile.enamel
}

function stairs(m: Cut) {
  const w = 3.53
  for (let i = 0; i <= 5; i++) {
    const y = (i - 5) * 0.37, a = i ? 2.3 + 0.97 * i : -1.65, b = 2.3 + 0.97 * (i + 1)
    const tread = (col: string, from: number, to: number) =>
      m.quad(col, [-w, y, from], [w, y, from], [w, y, to], [-w, y, to])
    tread(['#2c535f', '#48757a', '#779491', '#a2b3a6', '#c6cbb5', '#e0d8b6'][i]!, a, b - 0.22)
    tread(i < 2 ? zinc : chalk, b - 0.22, b)
    if (i < 5) m.panel(steel, 0, y + 0.185, b, w * 2, 0.37)
  }
  for (const s of [-1, 1]) {
    const x = s * w, e = s * 4.55
    m.quad(steel, [x, -1.86, -1.65], [x, -1.86, 8.12], [x, 0, 8.12], [x, 0, -1.65])
    m.quad(sand, [x, 0, 1.54], [x, 0, 8.12], [x, 0.17, 8.12], [x, 1.31, 1.54])
    m.quad(sand, [e, 0, 1.54], [e, 0, 8.12], [e, 0.17, 8.12], [e, 1.31, 1.54])
    m.quad(stone, [x, 1.31, 1.54], [x, 0.17, 8.12], [e, 0.17, 8.12], [e, 1.31, 1.54])
    m.beam(gold, [s * 4, 1.45, 1.48], [s * 4, 0.32, 8.14], 0.23)
  }
}

function doorway(m: Cut, d: Door) {
  const side = d.from === 'behind' ? 0 : d.from === 'right' ? 1 : -1
  const x = -2.45 * side, z = side ? 0 : 0.98, yaw = Math.sign(toEye(d.turn)[0]) * 0.27
  const point = opening(x, z, yaw)
  // Roll the turf up the sides of the housing, keeping clear of the rails.
  m.at([x, 0, z], yaw, () => {
    for (const s of [-1, 1]) {
      m.surface = tile.mound
      const spread = s === side ? 6.23 : 8.06
      const foot: V[] = [[4.23 * s, 0, 3.29], [(spread - 1.03) * s, 0, 2.48], [spread * s, 0, 0],
        [6.68 * s, 0, -2.66], [3.69 * s, 0, -4.33], [0, 0, -4.78]]
      const bank: V[] = [[4.22 * s, 0.63, 1.54], [5.18 * s, 0.9, 0.76], [5.91 * s, 2.07, -0.69],
        [5.27 * s, 2.78, -1.66], [3.6 * s, 3.58, -2.43], [0, 4.1, -2.81]]
      skin(m, turf, foot, bank)
      skin(m, turf, bank, bank.map(([x, y, z]) => [x * 0.81, y, z - 0.07]))
      m.surface = tile.enamel
      tuft(m, bank[1]!, 0.76, paper)
    }
  })
  under(m, d.turn, [point(-3.53, -1.65), point(3.53, -1.65), point(3.53, 8.12), point(-3.53, 8.12)], (cut) => {
    cut.at([x, 0, z], yaw, () => {
      cut.at([0, 3.58, 0], 0, () => hatch(cut), 1, 0, -0.28)
      stairs(cut)
    })
  })
}

export const mole: Staffway = {
  bare: radius,
  run(m, r) {
    // The line in the hand is the one he chose.
    if (r.lit !== 'still') return b.run(m, r)
    if (r.over !== 'water' && r.sky.some(Boolean)) back(m, r)
  },
  door(m, d) {
    if (d.lit !== 'still') return b.door(m, d)
    doorway(m, d)
  },
  mouth(m, d) {
    if (d.lit !== 'still') return b.mouth(m, d)
    entrance(m, d)
  },
}
