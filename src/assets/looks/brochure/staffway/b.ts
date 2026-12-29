/** The crown of the keepers' tunnel, seen through the turf. */
import { type Cut, type V, PI, blue, cream, glass, gold, ink, lemon, mint, orange, paper, sea, tile } from '../ink.ts'
import { flat } from '../terrain.ts'
import { ochre, steel, zinc } from '../works.ts'
import { BORE, SQUARE, type Door, type Lit, type Mouth, type Run, type Staffway } from './seam.ts'

const deep = '#09293c'
const half = SQUARE / 2

function lamp(m: Cut, draw: () => void) {
  const before = m.surface
  m.surface = tile.evening
  draw()
  m.surface = before
}

// Between two successive sections of a casting.
function skin(m: Cut, col: string, a: V[], b: V[], closed = true) {
  for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
    const j = (i + 1) % a.length
    m.quad(col, a[i]!, a[j]!, b[j]!, b[i]!)
  }
}

function cap(m: Cut, col: string, p: V[]) {
  for (let i = 2; i < p.length; i++) m.tri(col, p[0]!, p[i - 1]!, p[i]!)
}

function slab(x: number, y: number, z: number, cut: number): V[] {
  return [
    [-x + cut, y, z], [x - cut, y, z], [x, y, z - cut], [x, y, -z + cut],
    [x - cut, y, -z], [-x + cut, y, -z], [-x, y, -z + cut], [-x, y, z - cut],
  ]
}

type Roof = 'ribs' | 'cut' | 'seam'

// Half sections, from the flat crown outwards. Each ink belongs to the
// facet ending at that point. The last fold disappears into the lawn.
type Fold = readonly [x: number, y: number, ink: string]
const turf = '#75bc61'
const sections: Record<Roof, readonly Fold[]> = {
  ribs: [
    [1.66, 0.24, '#a8c4bd'], [2.35, 0.185, '#80a6a3'],
    [2.92, 0.09, '#517887'], [3.13, 0, ink],
  ],
  cut: [
    [1.66, 0.24, '#a8c4bd'], [2.21, 0.17, '#80a6a3'], [2.63, 0.06, '#385b69'],
    [3.22, 0.37, '#ab6841'], [3.43, 0, '#f4c37b'],
  ],
  seam: [
    [1.87, 0.24, turf], [2.12, 0.15, turf], [2.51, 0.2, '#397762'],
    [2.79, 0.18, '#badeae'], [2.98, 0, '#29655a'],
  ],
}

type Section = (x: number, y: number) => V
function across(profile: readonly Fold[], at: Section) {
  const row = profile.map(([x, y]) => at(-x, y)).reverse()
  for (const [x, y] of profile) row.push(at(x, y))
  return row
}

function shell(m: Cut, profile: readonly Fold[], a: V[], b: V[], shade?: string) {
  for (let i = 0; i + 1 < a.length; i++) {
    const col = shade ?? profile[Math.abs(i + 1 - profile.length)]![2]
    m.surface = col === turf ? tile.lawn : tile.enamel
    m.quad(col, a[i]!, a[i + 1]!, b[i + 1]!, b[i]!)
  }
  m.surface = tile.enamel
}

// A rolled joint every eight metres. Neighbours each supply half a fold.
function rib(m: Cut, roof: Roof, edge = false) {
  if (roof === 'seam') return
  const p = sections[roof].slice(0, 3)
  const line = (z: number, rise: number) => across(p, (x, y) =>
    [x, y + (Math.abs(x) === p[2]![0] ? 0.026 : rise), z])
  const ridge = line(0, 0.164)
  if (!edge) skin(m, '#e7e9cf', line(-0.43, 0.026), ridge, false)
  skin(m, edge ? '#d4dfcc' : '#4c6975', ridge, line(0.43, 0.026), false)
}

function joint(m: Cut, roof: Roof, d: number) {
  const p = sections[roof].slice(0, 3)
  const line = (z: number) => across(p, (x, y) => [x, y + 0.048, z - d])
  skin(m, '#6e8d8e', line(-0.072), line(0.072), false)
}

// A warm pane behind dark louvres, held by two brass dogs. Only the
// pane shines, keeping a single compact pool of light under each hatch.
function grating(m: Cut, roof: Roof, room = 4) {
  const long = roof === 'seam'
  const x = long ? 1.82 : 1.58, z = long ? Math.min(room - 0.32, 3.06) : 1.53
  const lip = slab(x - 0.13, 0.31, z - 0.12, 0.34)
  skin(m, long ? '#82aaa3' : '#65828a', slab(x, 0.215, z, 0.44), lip)
  cap(m, ink, lip)
  const pane = Math.min(z - 0.35, 1.33)
  lamp(m, () => flat(m, '#ffbf51', 0, 0.34, 0, 2.24, 2 * pane))
  const count = long ? 5 : 2, pitch = (z - 0.42) / (count + 0.25)
  for (let i = -count; i <= count; i++) {
    flat(m, i % 2 ? '#50727a' : '#325565', 0, 0.375, i * pitch, long ? 2.65 : 2.28, pitch * 0.5)
  }
  flat(m, zinc, 0, 0.414, 0, 0.13, z * 2 - 0.5)
  for (const s of [-1, 1]) flat(m, gold, (x - 0.32) * s, 0.36, 0, 0.16, 1.12)
}

// The tangent is straight at both grid edges. Turn the folds with the
// centre line so the inner radius has the same joints as the outer one.
function elbow(m: Cut, roof: Roof) {
  const profile = sections[roof], radius = 9, lead = half - radius
  const section = (t: number, gap: number) => across(profile, (x, y) =>
    [radius - (radius - x) * Math.cos(t) + gap * Math.sin(t), y, -radius + (radius - x) * Math.sin(t) + gap * Math.cos(t)])
  let last = section(0, -lead)
  for (let i = 0; i <= 8; i++) {
    const t = i * PI / 16
    const row = section(t, 0)
    shell(m, profile, last, row)
    last = row
    if (i % 2 === 0) {
      m.at([radius - radius * Math.cos(t), 0, -radius + radius * Math.sin(t)], t, () => {
        if (i % 4 === 0) grating(m, roof, 3)
        else rib(m, roof)
      })
    }
  }
  shell(m, profile, last, section(PI / 2, lead))
  m.at([0, 0, -half], 0, () => rib(m, roof, true))
  m.at([half, 0, 0], -PI / 2, () => rib(m, roof, true))
}

// Sealed lights under the river. Their blue shadows are broken by the current.
function ripples(m: Cut) {
  m.disc('#0e829e', 0, 0.045, 0, 2.22, 2.42, 10, 0.065)
  m.disc('#1197ae', 0, 0.075, 0, 1.65, 1.85, 10)
  for (const s of [-1, 1]) m.at([0, 0, 0], s * PI / 2, () => {
    const q: V = [0.52, 0.11, 2.12], r: V = [-0.52, 0.11, 2.12]
    const u: V = [0.52, 0.11, 1.74], v: V = [-0.52, 0.11, 1.74]
    m.tri(mint, [1.31, 0.11, 1.39], q, u)
    m.quad(mint, q, r, v, u)
    m.tri(mint, r, [-1.65, 0.11, 0.94], v)
    lamp(m, () => flat(m, '#5ad5d8', s * 0.45, 0.12, 0.84, 1.48, 0.41))
  })
}

function arms(m: Cut, joins: Run['joins'], draw: () => void) {
  for (let i = 0; i < 4; i++) if (joins & (1 << i)) m.at([0, 0, 0], -i * PI / 2, draw)
}

function routeInk(lit: Lit) {
  return lit === 'tooFar' ? '#ff682d' : '#16e7ff'
}

// When tracing a way, solid blue with a pearl at each joint, or broken amber with crosses.
function trace(m: Cut, joins: Run['joins'], lit: Lit) {
  const far = lit === 'tooFar'
  const col = routeInk(lit)
  arms(m, joins, () => {
    const strip = (z: number, end: number) => {
      flat(m, deep, 0, 0.49, -(z + end) / 2, 5.4, end - z)
      const stop = end === half ? end : end - 0.43
      flat(m, col, 0, 0.55, -(z + stop) / 2, 3.75, stop - z)
    }
    if (far) {
      strip(3, 6.2)
      strip(8.2, half)
    } else strip(2.7, half)
  })
  m.disc(deep, 0, 0.62, 0, 4.3, 4.3, 12)
  m.disc(col, 0, 0.68, 0, 3.48, 3.48, 12)
  if (far) {
    for (const i of [0, 1]) m.at([0, 0.75 + i * 0.04, 0], i * PI / 2, () => flat(m, paper, 0, 0, 0, 1.12, 5.4))
  } else m.disc(paper, 0, 0.76, 0, 2.23, 2.23, 12)
}

// Each arm owns a wedge of the junction. At an open middle the four
// mitres share their slopes, including the unbranched sides of a tee.
function shoulder(m: Cut, profile: readonly Fold[]) {
  const a = profile.map(([x, y]): V => [-x, y, -x])
  const b = profile.map(([x, y]): V => [x, y, -x])
  for (let i = 0; i < profile.length; i++) {
    const [, y, col] = profile[i]!
    m.surface = col === turf ? tile.lawn : tile.enamel
    if (i === 0) m.tri(col, [0, y, 0], a[0]!, b[0]!)
    else m.quad(col, a[i - 1]!, b[i - 1]!, b[i]!, a[i]!)
  }
  m.surface = tile.enamel
}

function span(m: Cut, roof: Roof, from: number, to: number, left: boolean, right: boolean) {
  const profile = sections[roof]
  const row = (d: number, down = false) => across(profile, (x, y) =>
    [x, down ? Math.min(y, 0.04) : y, -(d || ((x < 0 ? left : right) ? Math.abs(x) : 0))])
  // Let the last hand's breadth fall into shadow under paving or roots.
  const a = row(from ? from + 0.23 : 0), b = row(to === half ? half : to - 0.23)
  shell(m, profile, a, b)
  if (from) shell(m, profile, row(from, true), a, '#395661')
  else if (left || right) {
    const [x, y, col] = profile[0]!
    m.surface = col === turf ? tile.lawn : tile.enamel
    m.tri(col, [-x, y, left ? -x : 0], [0, y, 0], [x, y, right ? -x : 0])
    m.surface = tile.enamel
  }
  if (to < half) shell(m, profile, b, row(to, true), '#395661')
}

// Where a cart turns, the last sheet goes down flush under the apron.
function landing(m: Cut, roof: Roof) {
  const p = sections[roof]
  const flatEnd = (d: number) => across(p, (x, y) => [x, Math.min(y, 0.043), -d])
  const fold = flatEnd(9.98)
  shell(m, p, flatEnd(6), fold)
  shell(m, p, fold, across(p, (x, y) => [x, y, -half]))
}

function run(roof: Roof, m: Cut, { joins, over, sky, lit }: Run) {
  if (lit !== 'still') return trace(m, joins, lit)
  const open = sky.map((o, i) => joins & (1 << i) ? o : null)
  const middle = sky.some(Boolean) && sky.every((o, i) => !(joins & (1 << i)) || o?.[0] === 0)
  if (over === 'grass' && joins === 3 && middle && open[0]?.[1] === half && open[1]?.[1] === half) {
    return elbow(m, roof)
  }
  const water = over === 'water'
  const centre = middle && over !== 'mouth'
  if (centre) {
    if (water) ripples(m)
    else grating(m, roof, joins === 5 ? 4 : 1.9)
  }
  for (let i = 0; i < 4; i++) {
    const arm = open[i]
    m.at([0, 0, 0], -i * PI / 2, () => {
      if (!arm) {
        if (centre && !water) shoulder(m, sections[roof])
        return
      }
      const [from, to] = arm
      if (water) {
        if (to === half) m.at([0, 0, -Math.max(from + 2.6, 6.26)], 0, () => ripples(m))
        return
      }
      if (to === half) m.at([0, 0, -half], 0, () => rib(m, roof, true))
      if (over === 'mouth') {
        if (to === half) landing(m, roof)
        return
      }
      span(m, roof, from, to, middle || open[(i + 3) % 4]?.[0] === 0, middle || open[(i + 1) % 4]?.[0] === 0)
      // An isolated inner half has room for a single light in lieu of a rib.
      if (to < half && !middle) {
        m.at([0, 0, -3.35], 0, () => grating(m, roof, 1.8))
        return
      }
      if (!from) m.at([0, 0, -4], 0, () => rib(m, roof))
      if (roof !== 'seam' && joins === 5) {
        for (const d of [2, 6, 10]) if (d > from && d < to) joint(m, roof, d)
      }
      if (to === half) m.at([0, 0, -8], 0, () => grating(m, roof, 8 - from))
    })
  }
}

// Pick out the same cast lip as the still piece. In the broken state leave
// dark spaces at the shoulders so the two ends agree with the line between.
function highlight(m: Cut, lit: Lit, w: number, h: number, z: number) {
  const band = (outside: number, inside: number, depth: number, color: string) => {
    const a = arch(w + outside, h + outside - 0.67, z + depth, 0.67)
    const b = arch(w + inside, h + inside - 0.67, z + depth, 0.67)
    for (let i = 1; i < a.length; i++) {
      if (depth && lit === 'tooFar' && !(i % 2)) continue
      m.quad(color, a[i - 1]!, a[i]!, b[i]!, b[i - 1]!)
    }
  }
  band(0.6, -0.31, 0, deep)
  band(0.43, -0.17, 0.075, routeInk(lit))
}

// Section of the vault, from left foot up over the crown to right foot.
function arch(w: number, h: number, z: number, foot = 0): V[] {
  return [
    [-w, foot, z], [-w, foot + h * 0.63, z], [-0.89 * w, foot + h * 0.82, z],
    [-0.59 * w, foot + h * 0.96, z], [-0.23 * w, foot + h, z],
    [0.23 * w, foot + h, z], [0.59 * w, foot + h * 0.96, z],
    [0.89 * w, foot + h * 0.82, z], [w, foot + h * 0.63, z], [w, foot, z],
  ]
}

function wheel(m: Cut) {
  // A hollow cast rim, six spokes and a brass nut on a short spindle.
  m.at([0, 2.23, 2.05], 0, () => {
    m.lathe((_, j) => [ochre, lemon, gold, ochre, ochre][j]!, [
      [-0.13, 1.1, 1.1], [0.09, 1.1, 1.1], [0.18, 1.02, 1.02],
      [0.18, 0.86, 0.86], [-0.13, 0.86, 0.86], [-0.13, 1.1, 1.1],
    ], 16, false)
    for (let i = 0; i < 6; i++) m.at([0, 0, 0], i * PI / 3, () => m.box(gold, 0, 0, 0.59, 0.155, 0.165, 0.7))
    m.post(ochre, 0, -0.16, 0, 0.33, 0.79, 0.31, 8)
    m.disc(lemon, 0, 0.27, 0, 0.29, 0.29, 8)
    m.disc(ink, 0, 0.3, 0, 0.16, 0.16, 6)
  }, 1, 0, PI / 2)
}

function hatch(m: Cut) {
  const back = arch(2.49, 1.99, -2.84)
  const seam = arch(2.78, 4.32, -0.97)
  const band = arch(2.8, 4.51, -0.77)
  const crown = arch(2.78, 5.64, 0.47)
  const rim = arch(2.86, 5.79, 0.87)
  const face = arch(2.61, 5.54, 1.16)
  cap(m, sea, back)
  skin(m, sea, back, seam, false)
  skin(m, blue, seam, band, false)
  skin(m, sea, band, crown, false)
  skin(m, gold, crown, rim, false)
  skin(m, cream, rim, face, false)
  cap(m, paper, face)
  for (const s of [-1, 1]) {
    m.at([s * 2.83, 1.17, -0.12], s * PI / 2, () => {
      m.panel(ink, 0, 0, 0, 0.86, 0.92)
      for (const y of [-0.28, 0, 0.28]) m.panel(zinc, 0, y, 0.04, 0.68, 0.11)
    })
  }

  // Rounded ends, a dark rubber seal, a turned edge and a recessed blue leaf.
  const outline = (w: number, h: number, z: number): V[] => [
    [-0.48 * w, 2.65 - h, z], [0.48 * w, 2.65 - h, z], [0.86 * w, 2.65 - 0.87 * h, z],
    [w, 2.65 - 0.61 * h, z], [w, 2.65 + 0.61 * h, z], [0.86 * w, 2.65 + 0.87 * h, z],
    [0.48 * w, 2.65 + h, z], [-0.48 * w, 2.65 + h, z], [-0.86 * w, 2.65 + 0.87 * h, z],
    [-w, 2.65 + 0.61 * h, z], [-w, 2.65 - 0.61 * h, z], [-0.86 * w, 2.65 - 0.87 * h, z],
  ]
  const seal = outline(2.13, 2.44, 1.12)
  const flange = outline(1.85, 2.18, 1.49)
  const leaf = outline(1.62, 1.99, 1.55)
  skin(m, deep, seal, flange)
  skin(m, blue, flange, leaf)
  cap(m, ink, leaf)
  for (const s of [-1, 1]) {
    for (const [x, y] of [[2.32, 0.77], [2.34, 2.53], [2.08, 4.23]] as const) {
      m.at([s * x, y, 1.2], 0, () => m.disc(steel, 0, 0, 0, 0.106, 0.106, 6), 1, 0, PI / 2)
    }
  }
  for (const y of [1.45, 3.56]) {
    m.box(steel, -1.88, y, 1.47, 0.82, 0.41, 0.44)
    m.post(zinc, -1.94, y, 1.68, 0.19, 0.68, 0.19, 6)
    m.box(steel, 1.81, y, 1.51, 0.61, 0.41, 0.36)
    m.panel(zinc, 1.81, y, 1.73, 0.44, 0.26)
  }
  m.at([0, 3.86, 1.59], 0, () => {
    m.post(cream, 0, 0, 0, 0.56, 0.17, 0.5, 10)
    lamp(m, () => m.disc(glass, 0, 0.12, 0, 0.39, 0.39, 10))
    m.quad(mint, [-0.34, 0.15, -0.09], [-0.25, 0.15, 0.16], [0.19, 0.15, -0.27], [-0.06, 0.15, -0.33])
  }, 1, 0, PI / 2)
  wheel(m)
  m.box(sea, 0, 5.19, 1.29, 1.8, 0.38, 0.51)
  lamp(m, () => m.box(lemon, 0, 5.18, 1.57, 1.41, 0.22, 0.16))
}

// Turf laid over the vault, with the last few feet of concrete showing at the cut.
function bank(m: Cut) {
  const brow = arch(5.41, 7.04, -1.2)
  const hillside = (z: number, w: number, h: number, spread: number): V[] =>
    arch(w, h, z).map(([x, y]) => [x * (1 + (1 - y / h) * spread), y, z - 0.11 * Math.abs(x)])
  const sod = hillside(-1.52, 5.58, 7.34, 0.15)
  const slope = hillside(-4.48, 5.52, 6.27, 0.18)
  const toe = hillside(-8.31, 4.69, 0.44, 0.35)
  skin(m, zinc, brow, sod, false)
  m.surface = tile.lawn
  skin(m, '#76ba59', sod, slope, false)
  skin(m, '#67ac50', slope, toe, false)
  cap(m, '#6eb75a', toe)
  m.surface = tile.enamel
  // Short tufts growing right up to the lip help describe the slope of the turf.
  for (const s of [-1, 1]) {
    for (const [x, y, z, k] of [[6.29, 0.05, -2.92, 1.14], [6.25, 0.05, -4.01, 0.72],
      [3.83, 6.42, -2.48, 0.67], [2.46, 5.09, -5.01, 0.69], [5.48, 0.08, -8.35, 0.83]] as const) {
      m.at([x * s, y, z], s * x, () => {
        for (let i = 0; i < 6; i++) m.at([0, 0, 0], i * PI / 3, () => {
          const tip: V = [0, 0.59 + (i % 3) * 0.25, 0.98 - (i % 3) * 0.26]
          m.tri('#38994d', [-0.36, 0, 0], [0, 0.37, 0.26], tip)
          m.tri(i % 2 ? '#a8db45' : '#77c637', [0, 0.37, 0.26], [0.36, 0, 0], tip)
        })
      }, k)
    }
  }
}

// The apron rises a little at the sill. From there, both the floor and the
// successive rings of light fall away into the bore.
function ramp(m: Cut) {
  // z, half width, floor and height of the rubbing strip
  const stations = [
    [-5.46, BORE.wide / 2, 0.095, 0.35],
    [-3.28, 2.83, 0.14, 0.5],
    [-1.55, 3.34, 0.21, 0.87],
    [0.48, 3.84, 0.46, 1.14],
    [1.47, 4.12, 0.56, 0.48],
    [3.24, 4.51, 0.11, 0.09],
  ] as const
  const lines = (i: number, k: number, offset = 0, y = 0, rise = 0): V => {
    const [z, w, base, lip] = stations[i]!
    return [k * w + offset, base + y + rise * lip, z]
  }
  for (let i = 1; i < stations.length; i++) {
    const band = (col: string, u: number, v: number, y: number) =>
      m.quad(col, lines(i, u, 0, y), lines(i, v, 0, y), lines(i - 1, v, 0, y), lines(i - 1, u, 0, y))
    band(['#70a7a7', '#8db9b7', '#b1cec1', '#d7d5ad', '#f3dcaa'][i - 1]!, -1, 1, 0)
    for (const s of [-1, 1]) {
      band(['#57949e', '#699ea3', '#87b2ac', '#a8b69f', '#d1b68d'][i - 1]!, s * 0.26, s * 0.38, 0.03)
      const wall = (j: number) => {
        const inner = lines(j, s, 0, 0, 1), outer = lines(j, s, 0.48 * s, 0, 1)
        const foot: V = [outer[0], 0, outer[2]]
        return { inner, outer, foot }
      }
      const a = wall(i - 1), b = wall(i)
      m.quad(i < 4 ? '#569aa6' : '#7dacae', lines(i, s), b.inner, a.inner, lines(i - 1, s))
      m.quad(i < 4 ? ochre : gold, b.inner, b.outer, a.outer, a.inner)
      m.quad(zinc, b.outer, b.foot, a.foot, a.outer)
      if (i < 5) lamp(m, () => band(i < 3 ? cream : paper, 0.77 * s, 0.84 * s, 0.04))
      else m.quad(zinc, lines(i, s), b.inner, b.outer, b.foot)
    }
  }
  const end = stations[5][0]
  m.panel(zinc, 0, 0.055, end, 9.02, 0.11)
}

// One electric runabout just tipping over the crest, with a feed crate in the tray.
function cart(m: Cut) {
  for (const s of [-1, 1]) {
    for (const z of [-1.07, 1.05]) m.at([s * 1.03, 0.42, z], 0, () => {
      m.post(deep, 0, 0, 0, 0.42, 0.31, 0.42, 7)
      m.disc(zinc, 0, 0.19, 0, 0.24, 0.24, 7)
    }, 1, -s * PI / 2)
    m.box(gold, 0.94 * s, 1.5, -0.38, 0.12, 1.21, 0.16)
  }
  m.box(steel, 0, 0.56, 0, 1.83, 0.41, 3.31)
  m.box(orange, 0, 0.94, -0.91, 2.05, 0.47, 1.41)
  m.box(glass, 0, 1.58, -0.94, 1.9, 0.89, 1.18)
  m.box(cream, 0, 2.08, -0.89, 2.22, 0.18, 1.57)
  m.box(ochre, 0, 0.875, 0.76, 2.11, 0.43, 1.64)
  m.box(gold, 0, 1.14, 0.76, 2.18, 0.17, 1.74)
  m.box('#bf6735', 0.1, 1.58, 0.71, 1.39, 0.76, 1.14)
  m.quad('#edaa56', [-0.31, 1.25, 1.32], [-0.13, 1.25, 1.32], [0.51, 1.91, 1.32], [0.33, 1.91, 1.32])
  for (const s of [-1, 1]) {
    m.box(cream, 0.1 + s * 0.51, 1.59, 0.71, 0.14, 0.84, 1.21)
    lamp(m, () => m.panel(lemon, s * 0.72, 0.89, 1.65, 0.43, 0.18))
  }
  m.box(ink, 0, 0.51, 1.67, 2.22, 0.21, 0.23)
}

function portal(m: Cut) {
  bank(m)
  // Reverse the sweep on the inside. Each hoop is set a little below the last.
  const tunnel = [
    arch(5.41, 7.04, -1.2), arch(5.41, 7.04, -0.38),
    arch(5.59, 7.25, -0.21), arch(5.59, 7.25, 0.38),
    arch(5.27, 6.97, 0.68), arch(4.38, 6.06, 0.68),
    arch(4.05, 5.75, 0.43), arch(3.85, 5.56, -0.31),
    arch(3.54, 5.21, -1.29), arch(3.33, 4.91, -1.66),
    arch(2.99, 4.38, -2.87), arch(2.81, 4.05, -3.31),
    arch(BORE.wide / 2, BORE.high, -5.41),
  ]
  const colors = ['#69a8ae', ochre, gold, cream, paper, blue, '#68aab0', '#9acac2', paper, '#73acb1', cream, '#4c8899']
  for (const [i, col] of colors.entries()) skin(m, col, tunnel[i]!, tunnel[i + 1]!, false)
  cap(m, '#367385', tunnel.at(-1)!)

  for (const s of [-1, 1]) {
    // Recessed aisle lamps in the two cheeks, descending in pairs.
    for (const [x, y, z, w] of [[4.8, 2.63, 0.79, 1], [3.46, 2.15, -1.17, 0.72], [2.86, 1.55, -2.91, 0.49]] as const) {
      m.at([s * x, y, z], z < 0 ? -s * 1.13 : 0, () => {
        m.box('#477987', 0, 0, 0, 0.63, 1.68, 0.29)
        lamp(m, () => m.box(lemon, 0, 0, 0.17, 0.36, 1.32, 0.16))
      }, w)
    }
    m.box('#76a7a8', 4.95 * s, 0.67, 0.34, 1.53, 1.34, 1.24, false)
    m.box(gold, 4.95 * s, 1.36, 0.34, 1.58, 0.19, 1.32)
  }
  m.box('#427888', 0, 6.54, 0.76, 2.82, 0.69, 0.54)
  lamp(m, () => m.box(cream, 0, 6.53, 1.06, 2.31, 0.39, 0.24))
  for (const z of [-1.57, -3.24]) {
    const h = z < -2 ? 3.85 : 4.8
    lamp(m, () => m.box(cream, 0, h, z, h * 0.35, 0.19, 0.41))
  }
}

function apron(m: Cut, side: number) {
  // At a side gate the cart turns about on a paved loop beside the portal.
  if (side) {
    flat(m, '#ced5b4', 0, 0.098, 0, 12.02, 12.02)
    m.at([0, 0, 0], 0, () => {
      const y = 0.067
      m.quad('#c6a177', [4, y, 9.97], [10.2, y, 9.97], [half, y, 8], [half, y, -8])
      m.tri('#c6a177', [4, y, 9.97], [half, y, -8], [5.91, y, -3.24])
      m.quad('#c6a177', [-3.54, y, 9.97], [4, y, 9.97], [5.91, y, -3.24], [-3.54, y, 5.92])
    }, [side, 1, 1])
    return
  }
  // The lab can have a public walk across its apron and right up to the
  // building. Inlay the tracks below those stones all the way to the gate.
  // The gate occupies this edge, so no branch (and no grate) comes in here.
  for (const s of [-1, 1]) {
    const strip = (color: string, a: number, b: number, c: number, d: number) =>
      m.quad(color, [s * a, 0.02, -7], [s * b, 0.02, -7], [s * d, 0.02, half], [s * c, 0.02, half])
    strip('#bc9873', 0, 1.06, 0, 1.06)
    strip('#976441', 1.06, 1.74, 1.06, 1.74)
    strip('#bc9873', 1.74, 4.61, 1.74, 7.06)
    strip('#d9b989', 4.61, 4.85, 7.06, 7.3)
    strip('#bc9873', 4.85, 5.84, 7.3, 8)
  }
}

function mouth(m: Cut, { yard, lit }: Mouth, paving = apron) {
  const side = yard === 'front' ? 0 : yard === 'left' ? -1 : 1
  const x = 3.72 * side, z = side ? 6.66 : -6.44
  if (lit === 'still') paving(m, side)
  m.at([x, 0, z], 0, () => {
    if (lit !== 'still') return highlight(m, lit, 5.45, 7.12, 1.32)
    portal(m)
    ramp(m)
    m.at([-0.53, 0.34, -0.46], 0, () => cart(m), 0.92, 0, -0.143)
  }, side ? [0.81, 0.86, 1] : [0.96, 0.94, 0.62])
}

const ends: Pick<Staffway, 'door' | 'mouth'> = {
  door(m, { from, lit }) {
    if (lit !== 'still') {
      const yaw = from === 'behind' ? 0 : from === 'left' ? PI / 2 : -PI / 2
      m.at([0, 0, 0], yaw, () => {
        const end = (color: string, y: number, width: number) =>
          m.quad(color, [-width, y, -4.6], [width, y, -4.6], [width / 2, y, -1.75], [-width / 2, y, -1.75])
        end(deep, 0.52, 2.7)
        end(routeInk(lit), 0.59, 1.875)
      })
    }
    m.at([0, 0, 0], from === 'behind' ? 0 : from === 'left' ? -0.29 : 0.29, () => {
      const start = m.vertexCount
      if (lit === 'still') hatch(m)
      else highlight(m, lit, 2.88, 5.8, 1.32)
      m.reshape(([x, y, z]) => [x, y, z - 0.19 * y], start)
      if (lit !== 'still') return
      const step = slab(3.02, 0.21, 3.03, 0.68)
      skin(m, steel, slab(3.16, 0.02, 3.17, 0.75), step)
      cap(m, zinc, step)
      for (let j = 0; j < 4; j++) flat(m, steel, 0, 0.25, 1.77 + 0.31 * j, 3.26, 0.13)
    })
  },
  mouth,
}

function way(roof: Roof): Staffway {
  return { ...ends, run: (m, r) => run(roof, m, r) }
}

export const ways = { ribs: way('ribs'), cut: way('cut'), seam: way('seam') }

// A shallow vault in the doors' own blue green, so that it is neither a walk nor a road from afar.
// In every eight metres one skylight of five, in a dark frame, with a lit passage under it: longer ones ran together into a railway, and
// with a dim floor it was a conveyor belt (strangers' first words, 2026-12-29; lit, near by: "a tunnel with lit windows in its roof").
const crown = '#4fa3a4', haunch = '#31818b', slope = '#1c5f6f', ribInk = crown, frame = '#0f3a49'
const floor = '#ffcb58', wall = '#8a6036', mark = '#bb782a', glimmer = '#ffcf54'
const top = 0.4, glassX = 1.1, bay = 3.36, light = 2.5
type Course = (x: number, y: number, d: number) => V
const straight: Course = (x, y, d) => [x, y, -d]

// Follow the wheel marks through the turn with two chords per pane.
// The walls are dark only along the sides. Light reaches both ends.
function skylight(m: Cut, at: Course, a: number, b: number, kind: 'plain' | 'bend' | 'flush' = 'plain') {
  const flush = kind === 'flush', bend = kind === 'bend'
  const halfLength = (b - a) / 2, centre = (a + b) / 2
  const pane: Course = (x, y, z) => {
    const start = bend && z >= 0 ? centre : a
    const end = bend && z < 0 ? centre : b
    const p = at(x, y, start), q = at(x, y, end)
    const t = (centre + z - start) / (end - start)
    return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])]
  }
  const ribbon = (col: string, x: number, y: number, u: number, v: number, l: number) => {
    const draw = (p: number, q: number) =>
      m.quad(col, pane(x, y, p), pane(u, v, p), pane(u, v, q), pane(x, y, q))
    if (bend) {
      draw(-l, 0)
      draw(0, l)
    } else draw(-l, l)
  }
  for (const s of [-1, 1]) {
    const z = s * halfLength
    m.quad(wall, pane(-glassX, top, z), pane(glassX, top, z), pane(1.02, 0.03, z), pane(-1.02, 0.03, z))
    ribbon(wall, s * glassX, top, s * 1.02, 0.03, halfLength)
    if (!flush) {
      ribbon(frame, s * glassX, top + 0.03, s * (glassX + 0.24), top + 0.03, halfLength + 0.24)
      m.quad(frame, pane(-glassX, top + 0.03, z), pane(glassX, top + 0.03, z), pane(glassX, top + 0.03, z + s * 0.24), pane(-glassX, top + 0.03, z + s * 0.24))
    }
  }

  // A single pool of light, with a little reflected amber further
  // along the floor. Below the yard apron the wheel marks are inlaid.
  const glow = Math.min(1.76, halfLength * 0.64)
  const w = flush ? 0.38 : 1.02, lampX = flush ? w : 0.7
  lamp(m, () => ribbon(glimmer, -lampX, 0.03, lampX, 0.03, glow))
  for (const s of [-1, 1]) {
    const h = flush ? 0.03 : 0.055, z = s * halfLength
    m.quad(floor, pane(-w, 0.03, s * glow), pane(w, 0.03, s * glow), pane(w, 0.03, z), pane(-w, 0.03, z))
    if (!flush) ribbon(floor, s * lampX, 0.03, s * w, 0.03, glow)
    ribbon(mark, s * 0.38, h, s * 0.6, h, halfLength)
    if (flush) ribbon(floor, s * 0.6, 0.03, s * 1.02, 0.03, halfLength)
    else {
      const glint = z * 0.69
      m.tri(paper, pane(-1.01, 0.37, glint - 0.38), pane(-1.01, 0.37, glint), pane(-0.19, 0.37, glint + 0.74))
    }
    const bar = s * halfLength * 0.39
    m.quad('#ffe691', pane(-glassX, top, bar - 0.046), pane(glassX, top, bar - 0.046),
      pane(glassX, top, bar + 0.046), pane(-glassX, top, bar + 0.046))
  }
}

// At a tee, just the tops of a runabout and its crate are visible.
// Match the windscreen and canopy of the cart tipping over the sill.
function trolley(m: Cut) {
  for (const s of [-1, 1]) {
    for (const z of [-0.88, 0.97]) flat(m, deep, s * 0.66, 0.08, z, 0.25, 0.49)
  }
  m.box(orange, 0, 0.115, 0.08, 1.29, 0.064, 2.78, false)
  const glasshouse = (y: number, front: number, w: number): V[] =>
    [[-w, y, front], [w, y, front], [w, y, 0.03], [-w, y, 0.03]]
  skin(m, glass, glasshouse(0.147, 1.29, 0.62), glasshouse(0.229, 0.87, 0.57))
  m.box(paper, 0, 0.23, 0.42, 1.36, 0.04, 0.93, false)
  m.box(gold, 0, 0.16, -0.66, 1.37, 0.026, 1.26, false)
  m.box('#b8652a', -0.06, 0.19, -0.65, 1.01, 0.034, 0.88, false)
  for (const s of [-1, 1]) flat(m, cream, -0.06 + s * 0.32, 0.23, -0.65, 0.12, 0.89)
}

// Glimpsed in mid-stride under the first pane on a bend. As with the
// cart, compress the depth of the scene to fit between floor and glass.
function keeper(m: Cut, p: V, yaw: number) {
  m.at(p, yaw, () => {
    for (const s of [-1, 1]) {
      const foot: V = [s * 0.14, 0.12, s * 0.36]
      m.beam(sea, [s * 0.12, 0.87, 0], foot, 0.18)
      flat(m, ink, foot[0], 0.12, foot[2] + 0.06, 0.19, 0.32)
      const hand: V = [s * 0.35, 1.02, -s * 0.38]
      m.beam(gold, [s * 0.24, 1.37, 0], hand, 0.165)
      flat(m, '#bc6744', hand[0], hand[1], hand[2] - s * 0.08, 0.18, 0.2)
    }
    m.box(sea, 0, 1.09, 0, 0.48, 0.61, 0.32, false)
    m.box('#e84530', 0, 1.2, -0.22, 0.39, 0.42, 0.21, false)
    flat(m, '#ac5c36', 0, 1.48, 0.08, 0.31, 0.3)
    m.disc(cream, 0, 1.64, 0.08, 0.31, 0.31, 8)
    m.lathe('#eb962a', [[1.64, 0.18, 0.18, 0, 0.08], [1.78, 0.14, 0.14, 0, 0.08]], 6, false)
    m.disc(gold, 0, 1.78, 0.08, 0.14, 0.14, 6)
  }, [1.34, 0.15, 1.38])
}

// A shoulder continues past the ends of the windows. The grass
// rises above the lowest facet and runs back to the level of the lawn.
function shoulderRow(at: Section, s: number, x = bay, h = 0.46) {
  return [at(s * glassX, top), at(s * 1.81, 0.38), at(s * 2.59, 0.321), at(s * x, 0.21),
    at(s * (x + 0.33), h), at(s * 5.04, 0)]
}

function shoulderSkin(m: Cut, a: V[], b: V[]) {
  m.quad(crown, a[0]!, a[1]!, b[1]!, b[0]!)
  m.quad(haunch, a[1]!, a[2]!, b[2]!, b[1]!)
  m.quad(slope, a[2]!, a[3]!, b[3]!, b[2]!)
  m.surface = tile.slope
  m.quad(turf, a[3]!, a[4]!, b[4]!, b[3]!)
  m.surface = tile.lawn
  m.tri(turf, a[4]!, a[5]!, b[5]!)
  if (a[4]![1] > 0.46) m.surface = tile.summit
  m.tri(turf, a[4]!, b[5]!, b[4]!)
  m.surface = tile.enamel
}

// At a grid edge the last fraction of the casting meets the flat
// section at the foot of a door. The two tones run all the way to it.
function section(at: Course, d: number, s: number, k = 0) {
  const x = k ? [3.31, 3.04, 3.27, 3.13][k % 4]! : bay
  const h = k ? 0.5 - 0.027 * (k % 4) : 0.46
  return shoulderRow((x, y) => at(x, y, d), s, x, h)
}

function saddle(m: Cut, at: Course, a: number, b: number) {
  m.quad(ribInk, at(-glassX, top, a), at(glassX, top, a), at(glassX, top, b), at(-glassX, top, b))
}

// Carry both verges and the cart marks round the same curve. The
// first and last metres meet the neighbouring squares on the tangent.
function turn(m: Cut) {
  const radius = 7.9, lead = half - radius, arc = radius * PI / 2
  const length = 2 * lead + arc
  const around: Course = (x, y, d) => {
    if (d === 0 || d === length) return jointEdge(x, y, d === 0 ? -half : half)
    if (d <= lead) return [x, y, d - half]
    if (d >= lead + arc) return [radius + d - lead - arc, y, -x]
    const t = (d - lead) / radius
    return [radius - (radius - x) * Math.cos(t), y, (radius - x) * Math.sin(t) - radius]
  }
  const pitch = length / 3
  let prev = 0
  for (let i = 0; i < 3; i++) {
    const d = pitch * (i + 0.5), a = d - light, b = d + light
    saddle(m, around, prev, a)
    skylight(m, around, a, b, 'bend')
    if (i === 0) keeper(m, around(-0.05, 0.079, d), 0.09)
    for (const s of [-1, 1]) {
      const p = section(around, a, s), q = section(around, b, s)
      const mid = section(around, d, s, (s < 0 ? 1 : 3) + i)
      shoulderSkin(m, section(around, prev, s), p)
      shoulderSkin(m, p, mid)
      shoulderSkin(m, mid, q)
      if (i === 2) shoulderSkin(m, q, section(around, length, s))
    }
    prev = b
  }
  saddle(m, around, prev, length)
  fringe(m, around, -1, 6.36)
  fringe(m, around, 1, 13.62)
}

// At the centre of a fork, carry the cross section of each branch
// right up to the long sides of the central pane.
function landingLight(m: Cut, joins: Run['joins']) {
  const a = -light, b = light
  if (a > -bay) saddle(m, straight, -bay, a)
  skylight(m, straight, a, b)
  if (b < bay) saddle(m, straight, b, bay)
  if (joins === 7 || joins === 15) trolley(m)
  for (const s of [-1, 1]) {
    if (joins & (s === 1 ? 2 : 8)) {
      for (const t of [-1, 1]) {
        const p = shoulderRow((x, y) => [x, y, t * bay], s)
        const q = shoulderRow((z, y) => [s * bay, y, z], t)
        m.quad(crown, [s * glassX, top, t * glassX], q[0]!, q[1]!, p[0]!)
        m.tri(crown, p[0]!, q[1]!, p[1]!)
        m.quad(haunch, p[1]!, q[1]!, q[2]!, p[2]!)
        m.tri(slope, p[2]!, q[2]!, q[3]!)
      }
      flat(m, ribInk, s * (bay + glassX) / 2, top, 0, bay - glassX, glassX * 2)
    } else {
      const row = (t: number) => shoulderRow((x, y) => [x, y, t * Math.max(bay, Math.abs(x))], s)
      shoulderSkin(m, row(-1), row(1))
    }
  }
  for (const s of [-1, 1]) if (!(joins & (s < 0 ? 1 : 4))) {
    const rim = (t: number) => shoulderRow((x, y) => [x, y, s * bay], t).slice(0, 4)
    const crest = [...rim(-1).reverse(), ...rim(1)]
    const grass = crest.map(([x]): V => [x * (bay + 0.33) / bay, 0.46, s * (bay + 0.33)])
    m.surface = tile.slope
    skin(m, turf, crest, grass, false)
    m.surface = tile.lawn
    m.quad(turf, grass[0]!, grass[7]!, [5.04, 0, s * 5.04], [-5.04, 0, s * 5.04])
    m.surface = tile.enamel
  }
}

// The grass is deepest where the panels meet, with a few bright tips
// trailing down onto the slab.
function fringe(m: Cut, at: Course, s: number, d: number) {
  const p = (x: number, h: number, z: number) => at(s * x, h, d + z)
  const bank = [
    p(3.55, 0.31, -3.06), p(2.44, 0.325, -1.12), p(2.68, 0.3, -0.87),
    p(1.86, 0.37, 0.71), p(2.38, 0.32, 0.48), p(2.79, 0.259, 1.53), p(3.5, 0.33, 2.63),
  ]
  const peak = p(3.18, 0.49, 0.39)
  for (let i = 1; i < bank.length; i++) {
    m.surface = i === 3 || i === 6 ? tile.slope : tile.lawn
    m.tri(turf, peak, bank[i - 1]!, bank[i]!)
  }
  m.surface = tile.enamel
  for (let i = -2; i <= 2; i++) {
    const tip = p(1.8 + Math.abs(i) * 0.29, i % 2 ? 0.46 : 0.5, i * 0.54 + 0.28)
    m.tri(i % 2 ? '#28894b' : '#abcd3e', p(2.98, 0.45, 0.11), tip, p(2.81, 0.47, 0.52))
  }
}

// End on the same cross section as the short casting at the door.
function jointEdge(x: number, y: number, d: number): V {
  const u = Math.abs(x)
  if (u === bay || u === bay + 0.33) x -= Math.sign(x) * (bay - edge)
  if (u <= bay) y = roofY
  return d < 0 ? [x, y, d] : [d, y, -x]
}

// The sill of a side entrance covers the last of its flush glazing.
const apronEnd = 10.46

// Cut the long light back only where the roof dives under paving,
// planting or the apron at the turn of the yard.
function branch(m: Cut, open: Run['sky'], i: number, middle: boolean, mouth: boolean) {
  const [from, to] = open[i]!
  const start = mouth ? Math.max(4, from) : middle ? bay : from
  const bed: Course = (x, y, d) => {
    if (d === half) return jointEdge(x, y, -half)
    if (mouth) {
      if (d === start) d = Math.max(Math.abs(x), d)
      return [x, y ? (y < 0.1 ? 0.02 : 0.044) : 0, -d]
    }
    const next = open[(i + (x < 0 ? 3 : 1)) % 4]
    if (d === start && !from && (middle || next?.[0] === 0)) d = Math.max(d, Math.abs(x))
    if ((from && d === from) || (to < half && d === to)) y = Math.min(0.023, y)
    return [x, y, -d]
  }
  const mitre = !mouth && !middle && !from && (open[(i + 3) % 4]?.[0] === 0 || open[(i + 1) % 4]?.[0] === 0)
  const lit = to === half || (!mouth && !middle && !mitre)
  const a = mouth ? start + 0.06 : Math.max(start + 0.45, to < half ? 0 : 8 - light)
  const b = to === half ? (mouth ? apronEnd : 8 + light) : to - 0.45
  if (lit) {
    saddle(m, bed, start, a)
    skylight(m, bed, a, b, mouth ? 'flush' : 'plain')
    saddle(m, bed, b, to)
  } else saddle(m, bed, start, to)
  const stops = [start]
  if (lit && from && !mouth) stops.push(a)
  if (lit) stops.push(b)
  stops.push(to)
  for (const s of [-1, 1]) {
    let p = section(bed, start, s)
    for (let j = 1; j < stops.length; j++) {
      const q = section(bed, stops[j]!, s, j === stops.length - 1 ? 0 : j + (s < 0 ? 2 : 0))
      shoulderSkin(m, p, q)
      p = q
    }
  }
  if (mitre) m.tri(ribInk, bed(-glassX, top, 0), [0, top, 0], bed(glassX, top, 0))
}

function buried(m: Cut, { joins, over, sky, lit }: Run) {
  if (lit !== 'still') return trace(m, joins, lit)
  if (over === 'water') return
  const middle = over === 'grass' && sky.some(Boolean) && sky.every((o, i) => !(joins & (1 << i)) || o?.[0] === 0)
  const arm = (i: number) => joins & (1 << i) ? sky[i]! : null
  const open: Run['sky'] = [arm(0), arm(1), arm(2), arm(3)]
  if (middle && joins === 3 && open[0]?.[1] === half && open[1]?.[1] === half) return turn(m)
  if (middle) landingLight(m, joins)
  if (middle && (joins === 7 || joins === 15) && open[1]?.[1] === half) {
    fringe(m, (x, y, d) => [d, y, x], -1, 8.16)
  }
  if (middle && joins === 5) {
    if (open[2]?.[1] === half) fringe(m, straight, 1, -5.46)
    fringe(m, straight, -1, -2.15)
    if (open[0]?.[1] === half) fringe(m, straight, -1, 8.69)
  }
  for (const [i, span] of open.entries()) if (span) {
    m.at([0, 0, 0], -i * PI / 2, () => branch(m, open, i, middle, over === 'mouth'))
  }
}

// The door keeps its flat landing.
const concrete = '#aba997'
const roofY = 0.29, edge = 3.2
const frameX = 1.49

function verge(at: Section, s: number, x: number, h: number) {
  return [at(s * frameX, roofY), at(s * x, roofY), at(s * (x + 0.33), h), at(s * 5.04, 0)]
}

function margins(m: Cut, a: V[], b: V[], shade = concrete) {
  m.quad(shade, a[0]!, a[1]!, b[1]!, b[0]!)
  m.surface = tile.slope
  m.quad(turf, a[1]!, a[2]!, b[2]!, b[1]!)
  m.surface = tile.lawn
  m.tri(turf, a[2]!, a[3]!, b[3]!)
  if (a[2]![1] > 0.46) m.surface = tile.summit
  m.tri(turf, a[2]!, b[3]!, b[2]!)
  m.surface = tile.enamel
}

// Neighbours share a joint, a half width each.
function hairline(m: Cut, at: Course, d: number, width = 0.076) {
  const pt = (x: number, dz: number) => at(x, roofY + 0.024, d + dz)
  m.quad('#817e75', pt(-2.98, 0), pt(2.98, 0), pt(2.98, width), pt(-2.98, width))
}

// The last slab passes through the fence into the foot of the hatch.
// Pull a side entry back behind the hinges to leave the steps clear.
function neck(m: Cut, from: Door['from']) {
  const hand = from === 'behind' ? 0 : from === 'left' ? -1 : 1
  m.at([0, 0, 0], -hand * PI / 2, () => {
    hairline(m, straight, 4.6, -0.038)
    const sections: Section[] = [
      (x, y) => [x, y, -4.6],
      (x, y) => [x * 0.93 - hand * 0.21, y * (hand ? 0.52 : 0.82), hand ? -3.68 : -3.39],
      (x, y) => [x * (hand ? 0.4 : 0.69) - hand * 1.36, y * 0.35, -2.04],
    ]
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1]!, b = sections[i]!
      for (const s of [-1, 1]) margins(m, verge(a, s, edge, 0.46), verge(b, s, edge, 0.46))
      m.quad(concrete, a(-frameX, roofY), a(frameX, roofY), b(frameX, roofY), b(-frameX, roofY))
    }
  })
}

function clump(m: Cut, x: number, y: number, z: number, size: number) {
  m.at([x, y, z], x + z, () => {
    for (let i = 0; i < 7; i++) m.at([0, 0, 0], i * 2 * PI / 7, () => {
      const crown: V = [0, 0.71 + 0.32 * (i % 3), 1.09 - 0.16 * (i % 3)]
      m.tri('#208456', [-0.38, 0, 0], [0, 0.6, 0.54], crown)
      m.tri(i % 2 ? '#b3d95c' : '#89cc42', [0, 0.6, 0.54], [0.42, 0, 0], crown)
    })
  }, size)
}

// The edges of the two grassy banks die into the passing vault. All
// paving here is on the approach side of the portal.
function forecourt(m: Cut, side: number) {
  if (side) {
    m.at([0, 0, 0], 0, () => {
      const y = 0.067
      m.quad('#c6a177', [-0.35, y, 6.49], [-0.85, y, apronEnd], [9.51, y, apronEnd], [7.55, y, 6.49])
      // The thin exposed edge hides the glazing also at eye height.
      m.quad('#ac865f', [-0.85, y, apronEnd], [9.51, y, apronEnd],
        [9.51, 0, apronEnd + 0.09], [-0.85, 0, apronEnd + 0.09])
      m.quad('#c6a177', [7.55, y, 6.49], [9.51, y, apronEnd], [half, y, 8], [half, y, -8])
      m.tri('#c6a177', [7.55, y, 6.49], [half, y, -8], [8.78, y, -3.26])
      // Continue the turf behind the end wall, clear of the descending aisle.
      m.surface = tile.slope
      const toe: V[] = [[-5.54, 0, 3.78], [-5.03, 0, -3.88], [-3.24, 0, -5.54],
        [0.23, 0, -6.13], [4.01, 0, -5.13], [7.13, 0, -2.45], [8.14, 0, 0.91],
        [0.55, 0, 0.91], [-0.54, 0, 5.83], [-3.92, 0, 5.51]]
      const top: V[] = [[-2.73, 0.71, 1.41], [-1.59, 1.1, -1.06], [0.01, 1.44, -2.1],
        [1.78, 1.61, -1.76], [3.5, 1.92, -1.44], [5.04, 1.45, -0.53], [6.4, 1.31, 0.97],
        [0.34, 1.6, 0.97], [-0.58, 0.79, 3.42], [-1.96, 0.61, 3.04]]
      skin(m, turf, toe, top)
      m.surface = tile.summit
      cap(m, turf, top.slice(0, 8))
      m.quad(turf, top[0]!, top[7]!, top[8]!, top[9]!)
      m.surface = tile.enamel
      clump(m, -3.04, 0.58, 1.58, 1.18)
      clump(m, -3.42, 0.24, 3.98, 0.77)
      clump(m, 1.78, 1.47, -1.74, 1.31)
      clump(m, -2.51, 0.28, -4.77, 0.79)
      // Roll the turf up against the outside of the ramp, over the
      // flush light where an arm passes directly beneath the sill.
      const edge: V[] = [[-2.26, 0, 4.39], [-2.64, 0, 6.23], [-1.98, 0, 8.7], [-1.88, 0, 10.16]]
      const bank: V[] = [[0, 0.26, 4.54], [-0.54, 0.91, 6.36], [-0.72, 0.62, 8.37], [-0.97, 0.19, 10.16]]
      m.surface = tile.slope
      skin(m, turf, edge, bank, false)
      m.surface = tile.summit
      const foot: V[] = [[1.02, 0, 4.54], [0.42, 0, 6.36], [0.44, 0, 8.37], [0.19, 0, 10.16]]
      skin(m, turf, bank, foot, false)
      m.surface = tile.slope
      m.tri(turf, edge[3]!, bank[3]!, [-0.86, 0, 10.79])
      m.tri(turf, bank[3]!, foot[3]!, [-0.86, 0, 10.79])
      m.surface = tile.enamel
      clump(m, -1.05, 0.38, 8.01, 0.62)
    }, [side, 1, 1])
  } else {
    // Below the paving if a public walk crosses the laboratory approach.
    const y = 0.02
    for (const s of [-1, 1]) {
      const strip = (col: string, a: number, b: number) => {
        m.quad(col, [s * a, 0.066, -4.5], [s * b, 0.066, -4.5], [s * b, 0.066, -4], [s * a, 0.066, -4])
        m.quad(col, [s * a, y, -4], [s * b, y, -4], [s * b, y, half], [s * a, y, half])
      }
      strip('#bc9873', 0, 1.06)
      strip('#a37a51', 1.06, 1.74)
      strip('#bc9873', 1.74, 4)
      // The earth behind the arch spills down to the sides of the sill.
      m.at([0, 0, 0], 0, () => {
        const toe: V[] = [[4, 0, -4.03], [6.89, 0, -4.03], [7.1, 0, -5.8], [6.59, 0, -8.77], [5.16, 0, -10.43]]
        const crest: V[] = [[4.61, 0.28, -4.55], [5.65, 0.67, -4.88], [5.82, 1.08, -6.27], [5.62, 1.87, -8.07], [4.71, 1.46, -9.47]]
        m.surface = tile.slope
        skin(m, turf, toe, crest, false)
        m.surface = tile.summit
        skin(m, turf, crest, crest.map(([x, , z]) => [x - 0.98, 0, z - 0.24]), false)
        m.surface = tile.enamel
        clump(m, 5.55, 0.55, -4.97, 0.74)
        clump(m, 6.51, 0.06, -5.12, 0.59)
      }, [s, 1, 1])
    }
  }
}

export const b: Staffway = {
  run: buried,
  door(m, d) {
    if (d.lit === 'still') neck(m, d.from)
    ends.door(m, d)
  },
  mouth: (m, d) => mouth(m, d, forecourt),
}
