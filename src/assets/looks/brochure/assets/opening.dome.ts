import { Group, Mesh } from 'three'
import { WINDOW } from '../../../../core/data/openingNight.ts'
import { cellX, cellY } from '../../../../core/ids.ts'
import type { BreachLevel } from '../../../../contract/level.ts'
import type { AssetInstance } from '../../../../contract/assets.ts'
import { lookStock } from '../press.ts'
import { walkLamp } from '../fixtures.ts'
import { SET } from '../../../../core/view/openingSet.ts'
import {
  define,
  flat,
  Cut,
  PI,
  arc,
  instance,
  switchPose,
  type V,
  paper,
  cream,
  mint,
  blue,
  sea,
  glass,
  ink,
  gold,
  red,
  tile,
  rose,
  rim,
  light,
  lettering,
  title,
  badge,
  stripe,
} from '../kit.ts'

const black = '#071d27'
/** `window`: the great window over the desk stands open in it (R446), behind its shutters (opening.shutters). */
function shell(m: Cut, broken: boolean, window = false) {
  // The door and the tear are opposite, between meridians. The lower
  // courses are nearly vertical so the tunnel can butt against the seal.
  const profile = [
    [8, 0],
    [8, 0.39],
    [7.95, 0.58],
    [7.89, 1.87],
    [7.67, 2.05],
    [7.49, 2.81],
    [7.35, 3.15],
    [6.61, 4.53],
    [5.13, 6.14],
    [3.01, 7.41],
    [1.2, 7.91],
  ] as const
  const colors = [sea, gold, cream, sea, ink, red, glass, '#11a0b7', blue, mint]
  function point(i: number, j: number, offset = 0): V {
    const [r, y] = profile[j]!,
      [s, c] = arc(i, 32)
    return [s * (r + offset), y, c * (r + offset)]
  }
  for (let i = 0; i < 32; i++) {
    const cut = (broken || window) && i >= 14 && i < 18
    const mouth = i === 0 || i === 31
    for (let j = 0; j < 10; j++) {
      if ((mouth && j < 6) || (cut && (window ? j >= 3 && j < 7 : j >= 4 && j < 8))) continue
      m.quad(colors[j]!, point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1))
      if (j >= 6 && !m.night) {
        m.quad(
          glass,
          point(i - 0.034, j, 0.023),
          point(i + 0.034, j, 0.023),
          point(i + 0.034, j + 1, 0.023),
          point(i - 0.034, j + 1, 0.023),
        )
      }
      if (i % 4 === 2 || (j >= 6 && i % 4 === 0)) {
        m.surface = tile.leaflet
        m.quad(
          paper,
          point(i - 0.07, j, 0.07),
          point(i + 0.07, j, 0.07),
          point(i + 0.07, j + 1, 0.07),
          point(i - 0.07, j + 1, 0.07),
        )
        if (j >= 2) m.beam(m.night ? paper : cream, point(i, j, -0.12), point(i, j + 1, -0.12), 0.135)
        m.surface = tile.enamel
      }
    }
    if (!mouth && !cut) m.beam(sea, point(i, 5, -0.12), point(i + 1, 5, -0.12), 0.19)
    if (!m.night && i % 4 === 1) {
      m.tri(paper, point(i + 0.21, 7, 0.035), point(i + 0.58, 7, 0.035), point(i + 1.04, 8, 0.05))
    }
  }
  if (window) reveal(m, point)
  m.post(gold, 0, 7.88, 0, 1.52, 0.185, 1.32, 16)
  m.post(red, 0, 8.02, 0, 1.23, 0.13, 1.08, 16)
  for (const s of [-1, 1])
    m.at([0, s > 0 ? 8.095 : 7.78, 0], 0, () => rose(m, [0, 0, 0], 1.02), 1, 0, (-s * PI) / 2)
  m.surface = tile.threshold
  m.disc(sea, 0, 0.036, 0, 8, 8, 32)
  m.disc('#66989f', 0, 0.041, 0, 7.48, 7.48, 32)
  m.surface = tile.enamel
  m.at(
    [0, 0.049, 1.91],
    0,
    () => {
      rim(m, 2.62, 0.078, 0.004, gold, 32)
      rim(m, 2.46, 0.04, 0.004, paper, 32)
      rose(m, [0, 0, 0.01], 2.19)
    },
    1,
    0,
    -PI / 2,
  )
  m.shadowShape((c) =>
    c.lathe(
      ink,
      [
        [0, 8, 8],
        [3.2, 7.39, 7.39],
        [6.3, 5, 5],
        [8, 0.72, 0.72],
      ],
      16,
    ),
  )
}

/** The cheeks between the window's frame and the edge of the hole the shell has for it. */
function reveal(m: Cut, point: (i: number, j: number) => V) {
  const { half, sill, head } = WINDOW, z = SET.domeCentre - WINDOW.v, was = m.surface
  m.surface = tile.leaflet
  for (const s of [-1, 1]) {
    const at = (y: number): V => [s * (half + 0.36), y, z + 0.1], edge = (j: number): V => point(s < 0 ? 18 : 14, j), rows = [sill - 0.2, 2.05, 2.81, 3.15, head + 0.52]
    for (let k = 0; k < 4; k++) m.quad(k % 2 ? sea : ink, at(rows[k]!), edge(3 + k), edge(4 + k), at(rows[k + 1]!))
  }
  for (let k = 0; k < 4; k++) {
    const x = (i: number): number => -(half + 0.36) * (1 - i / 2)
    m.quad(ink, [x(k), head + 0.52, z + 0.1], [x(k + 1), head + 0.52, z + 0.1], point(17 - k, 7), point(18 - k, 7))
    m.quad(ink, [x(k), sill - 0.2, z + 0.1], [x(k + 1), sill - 0.2, z + 0.1], point(17 - k, 3), point(18 - k, 3))
  }
  m.surface = was
}

function exit(m: Cut) {
  for (const s of [-1, 1]) {
    m.box(sea, s * 1.51, 1.58, 7.44, 0.59, 3.16, 1.14)
    m.box(ink, s * 1.33, 1.52, 7.1, 0.28, 3.04, 0.67)
    m.box(paper, s * 1.57, 1.54, 6.87, 0.24, 3.08, 0.28)
    light(m, [s * 1.31, 1.52, 6.73], 0.21, 2.88)
    m.box(gold, s * 1.57, 0.36, 6.72, 0.35, 0.72, 0.14)
    // Splayed cheeks and floor runners draw the eye into the actual bore.
    // Keep a luminous edge even if the doorway is right at the screen edge.
    m.surface = tile.leaflet
    m.quad(paper, [s * 1.7, 0, 6.73], [s * 2.43, 0, 6.17],
      [s * 2.43, 2.93, 6.17], [s * 1.7, 2.93, 6.73])
    m.surface = tile.lit
    m.quad(paper, [s * 1.16, 0.059, 2.51], [s * 1.41, 0.059, 2.51],
      [s * 0.76, 0.059, 8.03], [s * 0.59, 0.059, 8.03])
    m.surface = tile.enamel
    for (let i = 0; i < 4; i++) {
      const z = 3.14 + 1.14 * i
      m.at([s * 0.31, 0.063, z], s * 0.49, () => {
        m.surface = tile.cap
        flat(m, paper, 0, 0, 0, 0.79, 0.21)
        m.surface = tile.enamel
      })
    }
  }
  m.box(ink, 0, 3.28, 7.08, 3.72, 0.7, 1.83)
  m.box(cream, 0, 3.67, 6.98, 3.76, 0.09, 1.23)
  m.at([0, 3.32, 6.136], PI, () => {
    m.surface = tile.enamelRed
    m.panel(red, 0, 0, 0, 3.52, 0.55)
    m.surface = tile.lit
    lettering(m, 'E', -0.55, 0, 0.014, 0.435, 0.417)
    for (const s of [-1, 1]) {
      m.at([-0.16, 0, 0.015], 0, () => m.panel(paper, 0, 0, 0, 0.48, 0.077), 1, s * 0.973)
      for (let i = -1; i < 2; i++) m.panel(paper, s * 1.23, i * 0.123, 0.013, 0.56, 0.047)
    }
    lettering(m, 'IT', 0.394, 0, 0.014, 0.78, 0.417)
    m.surface = tile.enamel
  })
  light(m, [0, 2.916, 6.42], 2.76, 0.19, false, 0.61)
  m.at([0, 2.21, 7.996], 0, () => m.label(title, 0, 1.107, 0.015, 3.41, 0.54))
}

// The renderer supplies bunker.console at Z -6.9. A chart repeater over
// its three low screens is in the breakaway part of the pressure shell.
type Pens = BreachLevel['animals']

// The repeater shows a crop around the alarm. Keep the nearest pens and
// their 2:1 projection. A single pen still gets a legible boundary.
function alarm(m: Cut, pens: Pens) {
  const focus = pens.find((p) => p.state === 'headline')
  const centre = (pen: Pens[number]) => {
    let x = 0,
      y = 0
    for (const c of pen.cells) {
      x += cellX(c)
      y += cellY(c)
    }
    return { x: x / pen.cells.length, y: y / pen.cells.length }
  }
  const origin = focus ? centre(focus) : { x: 0, y: 0 }
  const places = focus
    ? pens
        .filter((p) => p.cells.length)
        .map((p) => {
          const x = centre(p).x - origin.x,
            y = centre(p).y - origin.y
          return { x: x - y, y: -x - y, r: Math.sqrt(p.cells.length), broken: p.state !== 'held' }
        })
        .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))
        .slice(0, 14)
    : [
        [0, 0],
        [-4, 0],
        [3, 2],
        [-1, -4],
        [0, 4],
        [4, -3],
      ].map(([x, y], i) => ({ x: x!, y: y!, r: 1.8, broken: !i }))
  const unit = 0.86 / Math.max(4, ...places.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y)) + p.r))
  const diamond = (x: number, y: number, z: number, r: number, c: string) => {
    m.quad(c, [x - r, y, z], [x, y - r * 0.5, z], [x + r, y, z], [x, y + r * 0.5, z])
  }
  for (const [i, p] of places.entries()) {
    const x = p.x * unit - 0.08,
      y = p.y * unit * 0.5
    const r = Math.max(i === 0 ? 0.28 : 0.125, unit * p.r * 0.96)
    m.surface = p.broken ? tile.stop : tile.lit
    diamond(x, y, 0.151, r, glass)
    m.surface = tile.leaflet
    diamond(x, y, 0.159, r - (p.broken ? 0.077 : 0.038), black)
    m.surface = p.broken ? tile.stop : tile.lit
    diamond(x, y, 0.168, 0.061, mint)
  }
  // Tear the edge open under an outward arrow. A matching signal on
  // the right stays clear of even a very dense cluster of lots.
  m.surface = tile.leaflet
  m.panel(black, 0.111, -0.086, 0.176, 0.219, 0.136)
  m.surface = tile.stop
  m.at(
    [0.159, -0.107, 0.182],
    0,
    () => {
      m.panel(red, -0.054, 0, 0, 0.38, 0.072)
      m.tri(red, [0.08, 0.104, 0], [0.3, 0, 0], [0.08, -0.104, 0])
    },
    1,
    -0.48,
  )
  m.tri(red, [0.91, -0.022, 0.187], [1.21, 0.452, 0.187], [1.51, -0.022, 0.187])
  m.surface = tile.leaflet
  m.panel(black, 1.21, 0.207, 0.195, 0.059, 0.171)
  m.panel(black, 1.21, 0.056, 0.195, 0.065, 0.059)
  m.surface = tile.stop
  m.panel(red, 1.177, -0.212, 0.19, 0.839, 0.233)
  m.surface = tile.lit
  lettering(m, 'BREACH', 1.177, -0.212, 0.199, 0.776, 0.152)
  lightRow(m, 1.185, -0.432, 0.185, 7, true)
  // Three long furrows cut across the edge of the display and its
  // housing. Their bare rims repeat the three approaching talons.
  for (let i = 0; i < 3; i++) {
    const x = -1.45 + i * 0.134
    m.surface = tile.leaflet
    m.tri(black, [x, 0.96, 0.207], [x + 0.113, 0.96, 0.207], [x + 0.517, 0.114 + i * 0.052, 0.207])
    m.surface = tile.lit
    m.tri(cream, [x, 0.96, 0.213], [x + 0.031, 0.96, 0.213], [x + 0.517, 0.114 + i * 0.052, 0.213])
  }
}
function chart(m: Cut, pens: Pens = []) {
  m.at([0, 2.29, -7.03], 0, () => {
    m.box(ink, 0, 0, 0, 3.47, 1.33, 0.25)
    m.surface = tile.leaflet
    m.panel(sea, 0, 0, 0.131, 3.34, 1.225)
    m.panel(black, 0, 0, 0.138, 3.25, 1.14)
    m.panel(mint, 0, 0.52, 0.145, 3.25, 0.036)
    if (m.night) alarm(m, pens)
    else {
      // A plan in the same 2:1 diamonds as the park above.
      const map = (x: number, y: number, z: number): V => [(x - y) * 0.141 + 0.033, (x + y) * 0.074 - 0.081, z]
      function lot(x: number, y: number, w: number, d: number, c: string, z = 0.154) {
        m.quad(c, map(x, y, z), map(x + w, y, z), map(x + w, y + d, z), map(x, y + d, z))
      }
      m.surface = tile.lit
      for (const [x, y, w, h] of [
        [-5, -1, 3, 2],
        [1, -4, 2, 3],
        [1, 1, 3, 2],
        [-3, 2, 2, 2],
        [-1.5, -3, 1, 2],
      ] as const) {
        lot(x, y, w, h, '#28605f')
        lot(x + 0.16, y + 0.16, w - 0.32, h - 0.32, '#18353b', 0.157)
        lot(x + 0.42, y + 0.4, 0.56, 0.56, mint, 0.16)
      }
      for (const [x, y, w, h] of [
        [-5, 1.27, 5.17, 0.19],
        [-4, -0.5, 0.18, 2],
        [0, -4.49, 0.2, 8.71],
        [0, -0.36, 4.48, 0.21],
        [0, 3.26, 4.48, 0.19],
        [4.31, -0.36, 0.18, 3.74],
        [-2, -3.56, 2, 0.22],
      ] as const)
        lot(x, y, w, h, '#446c63', 0.17)
      lot(-0.5, -4.82, 1.11, 0.78, paper, 0.18)
      m.surface = tile.leaflet
      for (let i = 0; i < 5; i++) m.panel(mint, 1.29, -0.082 * i + 0.022, 0.161, 0.33 - i * 0.043, 0.036)
      lightRow(m, 1.305, 0.365, 0.173, 4, false)
    }
    m.label(badge, -1.29, 0.171, 0.16, 0.478, 0.455, true)
    m.label(title, -1.29, -0.177, 0.16, 0.56, 0.149, true)
    m.surface = tile.enamel
  })
}
function lightRow(m: Cut, x: number, y: number, z: number, n: number, alarm: boolean) {
  const prev = m.surface
  m.surface = alarm ? tile.stop : tile.lit
  for (let k = 0; k < n; k++) m.panel(k % 3 ? paper : gold, x + (k - (n - 1) / 2) * 0.104, y, z, 0.059, 0.047)
  m.surface = prev
}

function wings(m: Cut, broken: boolean) {
  for (const s of [-1, 1]) {
    m.at([s * 2.29, 0, -6.43], -s * 0.51, () => {
      m.box(sea, 0, 0.8, 0, 1.44, 1.5, 0.64)
      m.box(ink, 0, 1.4, 0.17, 1.28, 1.82, 0.47)
      m.surface = tile.leaflet
      m.panel(glass, 0, 1.61, 0.41, 1.17, 1.22)
      m.panel(ink, 0, 1.71, 0.42, 1.04, 0.73)
      for (let i = -2; i <= 2; i++) {
        m.panel(sea, i * 0.187, 1.7, 0.43, 0.105, 0.46)
        m.panel(mint, i * 0.187, 1.7 + 0.126 * Math.cos(i * 4), 0.44, 0.136, 0.077)
      }
      m.label(stripe, 0, 0.42, 0.41, 1.14, 0.16)
      lightRow(m, 0, 2.157, 0.428, 9, m.night || (broken && s < 0))
      m.box(cream, 0, 0.935, 0.47, 1.42, 0.168, 0.74)
      m.surface = tile.enamel
      for (let i = -2; i <= 2; i++) m.box(i === -2 ? red : ink, i * 0.237, 1.04, 0.616, 0.13, 0.067, 0.13)
      m.panel(ink, 0, 1.19, 0.42, 0.988, 0.151)
      lightRow(m, 0, 1.191, 0.44, 7, false)
      m.box(ink, 0, 2.37, 0.214, 0.59, 0.084, 0.31)
      light(m, [0, 2.48, 0.216], 0.421, 0.123, broken, 0.22)
    })
  }
}

// Two courses of shell folded down around the opening. Repeat the red
// band and edge bolts of the roof. A torn lead hangs from each conduit.
function roof(m: Cut, s: number) {
  const end: V = [s * 1.32, 2.57 + s * 0.14, -6.821]
  m.surface = tile.leaflet
  m.beam(cream, [s * 2.74, 3.56, -6.41], end, 0.135)
  m.beam(ink, [s * 2.87, 4.15, -6.14], [s * 1.99, 3.04, -6.47], 0.157)
  m.at(
    end,
    s * 0.27,
    () => {
      m.box(sea, s * 0.589, 0.367, 0, 1.247, 0.736, 0.075)
      m.box(ink, s * 0.598, 0.743, 0, 1.278, 0.038, 0.102)
      for (const i of [0, 1, 2]) {
        m.panel(cream, s * (0.076 + i * 0.45), 0.34, 0.046, 0.048, 0.683)
        m.panel(ink, s * (0.14 + i * 0.45), 0.14, 0.047, 0.052, 0.054)
        m.panel(ink, s * (0.14 + i * 0.45), 0.62, 0.047, 0.052, 0.054)
      }
      m.surface = tile.stop
      m.panel(red, s * 0.59, 0.458, 0.052, 1.24, 0.081)
      m.surface = tile.leaflet
      m.tri(cream, [0, 0, 0.04], [0, 0.374, 0.04], [-s * 0.24, 0.136, 0.23])
      m.tri(ink, [0, 0.374, 0.04], [0, 0.539, 0.04], [-s * 0.105, 0.306, 0.16])
    },
    1,
    s * 0.458,
  )
  const kink: V = [s * 1.09, end[1] - 0.118, -6.73]
  m.beam(ink, end, kink, 0.055)
  m.surface = tile.enamelRed
  m.beam(red, kink, [s * 1.145, 1.99, -6.689], 0.032)
  m.surface = tile.leaflet
  m.box(ink, s * 1.145, 2, -6.68, 0.087, 0.104, 0.085)
  m.surface = tile.enamel
  for (let i = 0; i < 4; i++)
    m.at(
      [s * (i * 0.42 + 0.15), 0.095, -5.81 + Math.sin(i * 2.38) * 0.43],
      i * 3.73,
      () => m.box(i % 2 ? glass : cream, 0, 0, 0, 0.37, 0.061, 0.23),
      1,
      0.27,
    )
}

function torn(m: Cut) {
  // The chart tears away above a solid waist of riveted metal. Its
  // upper lip crosses the entire view even against the edge of the desk.
  m.box(ink, 0, 1.79, -7.59, 4.34, 0.46, 0.21)
  m.surface = tile.leaflet
  m.box(sea, 0, 1.74, -7.46, 4.26, 0.32, 0.095)
  m.box('#b1a684', 0, 2, -7.49, 4.41, 0.076, 0.26)
  for (let i = -3; i <= 3; i++) {
    m.panel(ink, i * 0.61, 1.74, -7.4, 0.041, 0.32)
    m.panel(mint, i * 0.61 + 0.11, 1.81, -7.4, 0.054, 0.054)
    const x = i * 0.59
    m.tri(i % 2 ? '#babcb6' : sea, [x - 0.41, 2, -7.51], [x + 0.25, 2, -7.51],
      [x + 0.22, 2.09 + Math.abs(i) * 0.117, -7.31 + i * 0.09])
  }
  m.surface = tile.enamel
  // Bent ribs with the bright raw edge showing. Leave the middle empty
  // through the full height of the grip's return arc.
  for (const s of [-1, 1]) {
    if (m.night) { roof(m,s); continue }
    for (let i = 1; i < 6; i++) {
      const y = 1.12 + i * 0.708,
        x = s * (3.06 - i * 0.099)
      const a: V = [x, y, -7.24 + i * 0.27],
        b: V = [x - 0.14 * s, y + 0.83, -6.99 + i * 0.26]
      const tip: V = [
        x * (0.55 + 0.28 * Math.cos(4 * i + s)),
        y + 0.13 + Math.sin(3 * i + s) * 0.46,
        -6.51 + i * 0.25 + 0.38 * Math.sin(3 * i),
      ]
      const crease: V = [x * 0.8, y + 0.65, -6.31 + i * 0.3]
      m.surface = tile.leaflet
      m.tri(i % 2 ? sea : glass, a, b, crease)
      m.tri(i % 2 ? mint : ink, a, crease, tip)
      m.tri(paper, [tip[0] + s * 0.16, tip[1] + 0.09, tip[2]], crease, tip)
      m.surface = tile.enamel
    }
    // Twisted sill and teeth of the torn-away chart surround, visible
    // even from the level eye, beneath the remaining overhead ribs.
    m.surface = tile.leaflet
    const end: V = [s * 1.74, 2.82 + s * 0.29, -6.94]
    m.beam(cream, [s * 2.94, 3.18, -6.58], end, 0.128)
    m.tri(blue, end, [s * 2.18, 3.31, -6.62], [s * 1.42, 2.39 + s * 0.15, -6.77])
    m.tri(mint, end, [s * 1.21, 3.18, -6.47], [s * 1.35, 2.91, -6.66])
    m.tri(cream, [s * 1.56, 1.59, -6.71], [s * 0.51, 1.62, -6.71], [s * 1.27, 1.85, -6.43])
    m.beam(sea, end, [s * 1.28, 2.37 + s * 0.28, -6.58], 0.113)
    m.beam(ink, end, [s * 1.63, 1.85, -6.72], 0.051)
    m.surface = tile.enamel
    const kink: V = [s * 2.12, 2.98 + s * 0.28, -5.99]
    m.beam(cream, [s * 2.37, 4.52, -6.09], kink, 0.153)
    m.beam(ink, kink, [s * 1.24, 3.42 + s * 0.46, -5.58], 0.165)
    for (let j = 0; j < 2; j++) {
      const x = kink[0] - s * 0.21 * j,
        y = kink[1] - 0.39 * j
      m.beam(black, kink, [x, y - 0.68, -5.73], 0.058)
      m.beam(black, [x, y - 0.68, -5.73], [x - s * 0.23, y - 1.11, -5.81], 0.059)
    }
    for (let i = 0; i < 5; i++) {
      m.at(
        [s * (i * 0.42 + 0.15), 0.095, -5.81 + Math.sin(i * 2.38) * 0.43],
        i * 3.73,
        () => m.box(i % 2 ? glass : cream, 0, 0, 0, 0.37, 0.061, 0.23),
        1,
        0.27,
      )
    }
  }
  m.at(
    [-1.42, 1.56, -6.52],
    0.48,
    () => {
      m.box(ink, 0, 0, 0, 0.73, 0.79, 0.184)
      m.label(badge, 0, 0, 0.094, 0.57, 0.55, true)
    },
    1,
    0.43,
  )
}

/** Once per opening, before the first submission. The moving shell and
 * the torn alternate keep their material, fixtures and identity. */
export function breachChart(dome: AssetInstance, level: Pick<BreachLevel, 'animals'>) {
  const wall = dome.root.children[0]
  if (!(wall instanceof Mesh) || wall.material !== lookStock('breach').stock) return
  const m = new Cut(lookStock('breach')), window = dome.root.userData.window === true
  shell(m, false, window)
  exit(m)
  wings(m, false)
  if (window) aside(m, () => chart(m, level.animals))
  else chart(m, level.animals)
  wall.geometry.dispose()
  wall.geometry = m.finish(false).geometry
}

/** The chart hangs on the wall beside the window: where the first drawing had it the shutters are. */
const aside = (m: Cut, draw: () => void) => m.at([-1.62, 0.1, 0.62], PI * 0.3, draw)

/** `variant` 1: the room of the one night, its great window behind blast shutters (R446). */
export default define('opening.dome', (press, variant) => {
  if (variant === 1) {
    const m = new Cut(press), root = new Group()
    shell(m, false, true)
    exit(m)
    wings(m, false)
    aside(m, () => chart(m))
    root.add(m.finish())
    root.userData.window = true
    return instance(root, { idle: 1, breached: 1 })
  }
  return switchPose('idle', 'breached', (breached) => {
    const m = new Cut(press)
    shell(m, breached)
    exit(m)
    wings(m, breached)
    if (breached) torn(m)
    else chart(m)
    return m
  })
}, () => SET.domeLamps.map(({ u, v }) => [u, walkLamp[1], SET.domeCentre - v, walkLamp[3]]))
