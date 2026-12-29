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

// The exposed slab lies in a fold of the lawn. Leave real holes in it:
// the cart floor is at grass level, the glazing a handspan above it.
const concrete = '#aba997'
const roofY = 0.29, edge = 3.2
const frameX = 1.49, frameZ = 2.5
type Course = (x: number, y: number, d: number) => V
const straight: Course = (x, y, d) => [x, y, -d]

function skylight(m: Cut, at: Course, d: number, flush = false) {
  // A pane is always flat, even between two radial sections of the bend.
  const pane: Course = (x, y, z) => {
    const a = at(x, y, d - frameZ), b = at(x, y, d + frameZ)
    const t = 0.5 + z / (2 * frameZ)
    return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]
  }
  const rim = (x: number, y: number, z: number) =>
    [pane(-x, y, -z), pane(x, y, -z), pane(x, y, z), pane(-x, y, z)]
  const lip = rim(1.25, 0.318, 2.38)
  const seal = rim(1.1, 0.29, 2.25)
  const floor = rim(1.02, 0.03, 2.25)
  skin(m, '#d5cfb7', rim(frameX, roofY, frameZ), lip)
  skin(m, '#416269', lip, seal)
  skin(m, deep, seal, floor)
  const strip = (col: string, x: number, z: number, w: number, l: number, y: number) =>
    m.quad(col, pane(x - w, y, z - l), pane(x + w, y, z - l), pane(x + w, y, z + l), pane(x - w, y, z + l))
  // At a mouth the paving can cross one of these. Inlay the marks in
  // the floor itself to keep all but the bars in a single low plane.
  if (flush) {
    lamp(m, () => strip('#ffbc48', 0, 0, 0.38, 2.25, 0.03))
    for (const s of [-1, 1]) {
      strip('#ae5830', s * 0.49, 0, 0.11, 2.25, 0.03)
      strip('#ffbc48', s * 0.81, 0, 0.21, 2.25, 0.03)
    }
  } else {
    // Twin wheel marks vanish into the shadow beneath each end. A
    // line of warm light along each wall shows even at grazing angles.
    lamp(m, () => strip('#ffcd53', 0, 0, 1.02, 1.58, 0.03))
    for (const s of [-1, 1]) {
      strip('#bc6831', 0, s * 1.915, 1.02, 0.335, 0.03)
      strip('#864323', s * 0.49, 0, 0.11, 2.25, 0.055)
      m.quad(lemon, pane(s * 1.025, 0.15, -1.42), pane(s * 1.025, 0.15, 1.42),
        pane(s * 1.025, 0.23, 1.42), pane(s * 1.025, 0.23, -1.42))
      const z = s * 1.51
      m.tri(paper, pane(-1.01, 0.276, z - 0.32), pane(-1.01, 0.276, z + 0.06), pane(0.23, 0.276, z + 0.48))
    }
  }
  for (const s of [-1, 1]) strip('#7c9384', 0, s * 0.76, 1.1, 0.048, 0.318)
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

// Each side starts at the opening, crosses the concrete and turns up
// into a soft lip of sod. Over the next metre and a half it runs to zero.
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

// Along a course, the edges of each window are also the sections
// through the concrete and turf. Continue the verge around the curve
// in half steps while keeping the glazing straight between sections.
function course(m: Cut, at: Course, start: number, end: number, lights: number[], kind: 'bend' | 'mouth' | 'arm') {
  const cuts: [to: number, part: 'slab' | 'light' | 'shadow'][] = []
  if (kind === 'arm' && start >= 4) cuts.push([start + 0.43, 'shadow'])
  for (const d of lights) cuts.push([d - frameZ, 'slab'], [d + frameZ, 'light'])
  if (kind === 'arm' && end < half) cuts.push([end - 0.43, 'slab'], [end, 'shadow'])
  else cuts.push([end, 'slab'])

  const row = (d: number, i: number, s: number) => {
    const k = (i + (s < 0 ? 2 : 0)) % 4
    const fixed = d === start || d === end
    const x = fixed || kind === 'bend' ? edge : [3.35, 2.93, 3.26, 3.14][k]!
    return verge((x, y) => at(x, y, d), s, x, fixed ? 0.46 : 0.5 - 0.027 * k)
  }
  let a = start, left = row(a, 0, -1), right = row(a, 0, 1)
  for (const [i, [b, part]] of cuts.entries()) {
    const d = (a + b) / 2
    const l = row(b, i + 1, -1), r = row(b, i + 1, 1)
    const shade = part === 'shadow' ? '#747970' : concrete
    if (part === 'light') skylight(m, at, d, kind === 'mouth')
    else m.quad(shade, left[0]!, right[0]!, r[0]!, l[0]!)
    for (const [p, q, s] of [[left, l, -1], [right, r, 1]] as const) {
      if (kind === 'bend' && b - a > 2) {
        const mid = row(d, i + 2, s)
        const u = p[0]!, v = q[0]!
        mid[0] = [(u[0] + v[0]) / 2, roofY, (u[2] + v[2]) / 2]
        margins(m, p, mid)
        margins(m, mid, q)
      } else margins(m, p, q, shade)
    }
    a = b
    left = l
    right = r
  }
}

// The grass is deepest where the panels meet, with a few bright tips
// trailing down onto the slab.
function fringe(m: Cut, at: Course, s: number, d: number) {
  const p = (x: number, h: number, z: number) => at(s * x, h, d + z)
  const bank = [
    p(3.55, 0.31, -3.06), p(2.61, roofY, -1.12), p(2.76, roofY, -0.87),
    p(1.85, roofY, 0.71), p(2.38, roofY, 0.48), p(2.69, roofY, 1.53), p(3.5, 0.33, 2.63),
  ]
  const top = p(3.33, 0.49, 0.39)
  for (let i = 1; i < bank.length; i++) {
    m.surface = i === 3 || i === 6 ? tile.slope : tile.lawn
    m.tri(turf, top, bank[i - 1]!, bank[i]!)
  }
  m.surface = tile.enamel
  for (let i = -2; i <= 2; i++) {
    const tip = p(1.8 + Math.abs(i) * 0.29, i % 2 ? 0.46 : 0.5, i * 0.54 + 0.28)
    m.tri(i % 2 ? '#28894b' : '#abcd3e', p(2.98, 0.45, 0.11), tip, p(2.81, 0.47, 0.52))
  }
}

// A ragged bridge of living turf. The roots go down to the casting
// on both sides, and the ends tuck into the raised edges of the lawn.
function overgrowth(m: Cut, at: Course, d: number) {
  const outline = [
    [-3.63, -1.55, 1.72], [-2.51, -1.4, 1.35], [-1.38, -0.23, 1.13],
    [-0.38, -0.39, 0.94], [1.38, 0.4, 1.03], [2.2, 1.06, 1.39], [3.64, 1.51, 1.86],
  ] as const
  const bank = (s: number, inset: number) => outline.map(([x, shift, w]) =>
    at(x, inset ? 0.391 : roofY, d + shift + s * (w - inset)))
  const a = bank(-1, 0.21), b = bank(1, 0.21)
  m.surface = tile.slope
  skin(m, turf, bank(-1, 0), a, false)
  skin(m, turf, b, bank(1, 0), false)
  m.surface = tile.lawn
  skin(m, turf, a, b, false)
  m.surface = tile.enamel
  // A pair of low buttercups and a fan of blades, just above the sod.
  const p = (x: number, y: number, z: number) => at(x - 0.83, y, d + z - 0.35)
  for (let i = -2; i <= 2; i++) {
    m.tri(i % 2 ? '#348d4c' : '#a7d73c', p(-0.23, 0.4, 0), p(i * 0.44, 0.5, i % 2 ? -0.61 : 0.56), p(0.21, 0.4, -0.17))
  }
  for (const s of [-1, 1]) {
    const x = 0.44 * s, z = 0.22 * s
    for (let i = 0; i < 5; i++) {
      const a = i * 0.4 * PI, b = a + 1.17
      m.tri(s < 0 ? lemon : paper, p(x, 0.46, z),
        p(x + 0.31 * Math.cos(a), 0.5, z + 0.31 * Math.sin(a)), p(x + 0.26 * Math.cos(b), 0.5, z + 0.26 * Math.sin(b)))
    }
  }
}

// Neighbours share a joint, a half width each.
function hairline(m: Cut, at: Course, d: number, width = 0.076) {
  const pt = (x: number, dz: number) => at(x, roofY + 0.024, d + dz)
  m.quad('#817e75', pt(-2.98, 0), pt(2.98, 0), pt(2.98, width), pt(-2.98, width))
}

// Tangents for the first and last three metres, a true arc between.
function turn(m: Cut) {
  const radius = 9, arc = radius * PI / 2
  const around: Course = (x, y, d) => {
    if (d <= 3) return [x, y, d - half]
    if (d >= 3 + arc) return [radius + d - 3 - arc, y, -x]
    const t = (d - 3) / radius
    return [radius - (radius - x) * Math.cos(t), y, (radius - x) * Math.sin(t) - radius]
  }
  const lights = [3, 3 + arc / 2, 3 + arc]
  course(m, around, 0, 6 + arc, lights, 'bend')
  fringe(m, around, -1, 3 + arc * 0.75)
  hairline(m, around, 0, 0.038)
  hairline(m, around, 3 + arc * 0.75)
  hairline(m, around, 6 + arc, -0.038)
  overgrowth(m, around, 3 + arc * 0.25)
}

// The square landing common to the branches, with the same light as
// the straight. An unbranched side simply grows over at the verge.
function landingLight(m: Cut, joins: Run['joins']) {
  skylight(m, straight, 0)
  if (joins === 7) trolley(m)
  for (const s of [-1, 1]) {
    flat(m, concrete, s * (edge + frameX) / 2, roofY, 0, edge - frameX, edge * 2)
    flat(m, concrete, 0, roofY, s * (edge + frameZ) / 2, frameX * 2, edge - frameZ)
  }
  for (let i = 0; i < 4; i++) if (!(joins & (1 << i))) m.at([0, 0, 0], -i * PI / 2, () => {
    const row = (s: number): V[] => [[s * edge, roofY, -edge], [s * 3.53, 0.46, -3.53], [s * 5.04, 0, -5.04]]
    const a = row(-1), b = row(1)
    m.surface = tile.slope
    m.quad(turf, a[0]!, a[1]!, b[1]!, b[0]!)
    m.surface = tile.lawn
    m.quad(turf, a[1]!, a[2]!, b[2]!, b[1]!)
    m.surface = tile.enamel
  })
}

// Bring the shoulders together on the diagonal at a junction. At a
// walk or bed, take the whole section down under the last few inches.
function branch(m: Cut, open: Run['sky'], i: number, joins: Run['joins'], middle: boolean) {
  const [from, to] = open[i]!
  const start = middle ? edge : from
  const patch = joins === 7 ? 2 : joins === 15 ? 1 : 0
  const grass = middle && to === half && i === patch
  const fork = joins === 7 || joins === 15
  const bed: Course = (x, y, d) => {
    const next = open[(i + (x < 0 ? 3 : 1)) % 4]
    if (d === start && !from && (middle || next?.[0] === 0)) d = Math.max(d, Math.abs(x))
    if ((from && d === from) || (to < half && d === to)) y = Math.min(0.023, y)
    return [x, y, -d]
  }
  const lampAt = to < half ? 3 : Math.max(grass && fork ? 8.55 : 8, from + 3)
  const mitre = !middle && !from && (open[(i + 3) % 4]?.[0] === 0 || open[(i + 1) % 4]?.[0] === 0)
  const lit = to === half || (!middle && !mitre)
  course(m, bed, start, to, lit ? [lampAt] : [], 'arm')
  if (mitre) {
    m.tri(concrete, bed(-frameX, roofY, 0), [0, roofY, 0], bed(frameX, roofY, 0))
  }
  if (grass && fork) {
    // Clear the other branch before crossing the roof.
    overgrowth(m, (x, y, d) => [x, y, -4.55 - d * 0.88 + 0.35 * x], 0)
  } else if (grass) overgrowth(m, straight, 4.02)
  else if (!from && middle) hairline(m, straight, 4)
}

// Some arms pass under the sill of the yard ramp. Keep the window and
// its shoulders flush with the apron until clear of the cart's turn.
function buriedFoot(m: Cut, from: number, to: number) {
  const start = Math.max(4, from)
  const under: Course = (x, y, d) => {
    const at = d === start ? Math.max(Math.abs(x), d) : d
    return [x, d < half && y ? (y < roofY ? 0.02 : 0.044) : y, -at]
  }
  const d = Math.max(7.6, from + 3)
  course(m, under, start, to, to < half ? [] : [d], 'mouth')
}

function buried(m: Cut, { joins, over, sky, lit }: Run) {
  if (lit !== 'still') return trace(m, joins, lit)
  if (over === 'water') return
  const middle = over === 'grass' && sky.some(Boolean) && sky.every((o, i) => !(joins & (1 << i)) || o?.[0] === 0)
  const arm = (i: number) => joins & (1 << i) ? sky[i]! : null
  const open: Run['sky'] = [arm(0), arm(1), arm(2), arm(3)]
  if (middle && joins === 3 && open[0]?.[1] === half && open[1]?.[1] === half) return turn(m)
  if (middle) landingLight(m, joins)
  if (middle && joins === 5) {
    if (open[2]?.[1] === half) fringe(m, straight, 1, -5.46)
    fringe(m, straight, -1, -2.15)
    if (open[0]?.[1] === half) fringe(m, straight, -1, 8.69)
  }
  for (const [i, span] of open.entries()) {
    if (!span) continue
    const [from, to] = span
    m.at([0, 0, 0], -i * PI / 2, () => {
      if (to === half) hairline(m, straight, half, -0.038)
      if (over === 'mouth') return buriedFoot(m, from, to)
      branch(m, open, i, joins, middle)
    })
  }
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
      m.quad('#c6a177', [-0.35, y, 6.49], [-0.35, y, 9.98], [9.51, y, 9.98], [7.55, y, 6.49])
      m.quad('#c6a177', [7.55, y, 6.49], [9.51, y, 9.98], [half, y, 8], [half, y, -8])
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
