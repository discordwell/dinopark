import { Cut, PI, arc, cream, gold, ink, mint, orange, paper, red, sea, tile, type V } from '../ink.ts'

export const rubber = '#192132', steel = '#71919b', black = '#0c1420'

// A flat stamp, facing +Z. Keep the centre free of vertices.
export function circle(m: Cut, color: string, x: number, y: number, z: number, r: number, n = 10) {
  const corner = (i: number): V => {
    const [s, c] = arc(i, n)
    return [x - r * s, y + r * c, z]
  }
  for (let i = 1; i < n - 1; i++) m.tri(color, corner(0), corner(i), corner(i + 1))
}

// The reserve's three-toed track, repeated on the horn.
export function track(m: Cut, paint: string) {
  m.quad(paint, [-.41, .15, 0], [-.16, -.54, 0], [.16, -.54, 0], [.41, .15, 0])
  for (const s of [-1, 1]) m.tri(paint, [s * .16, .15, 0], [s * .34, -.04, 0], [s * .68, .46, 0])
  m.tri(paint, [-.16, .15, 0], [.16, .15, 0], [0, .76, 0])
}

export function wheel(m: Cut) {
  // Chamfered rubber. The grips at ten and two are uninterrupted.
  const rim = (i: number, r: number, z: number): V => {
    const [s, c] = arc(i, 16)
    return [s * r, c * r, z]
  }
  m.surface = tile.leaflet
  for (let i = 0; i < 16; i++) {
    const strip = (paint: string, r: number, z: number, R: number, Z: number) =>
      m.quad(paint, rim(i, r, z), rim(i + 1, r, z), rim(i + 1, R, Z), rim(i, R, Z))
    const band = i === 0 || i === 15
    strip(band ? cream : steel, .217, .012, .207, -.018)
    strip(rubber, .207, -.018, .18, -.014)
    strip(ink, .18, -.014, .217, .012)
  }
  // A thin centre mark disappears behind neither hand when driving straight.
  m.quad(gold, [-.014, .179, -.016], [.014, .179, -.016], [.016, .205, -.02], [-.016, .205, -.02])
  for (const s of [-1, 1]) {
    m.quad(steel, [s * .034, .028, -.02], [s * .19, .045, 0], [s * .184, -.011, 0], [s * .037, -.036, -.02])
    m.quad(ink, [s * .064, .011, -.02], [s * .158, .024, -.007], [s * .155, .008, -.007], [s * .064, -.012, -.02])
  }
  m.quad(steel, [-.042, -.03, -.023], [-.024, -.19, 0], [.024, -.19, 0], [.042, -.03, -.023])
  m.at([0, 0, 0], 0, () => m.post(rubber, 0, .014, 0, .081, .062, .067, 8), 1, 0, -PI / 2)
  circle(m, gold, 0, 0, -.046, .052, 8)
  circle(m, ink, 0, 0, -.048, .044, 8)
  m.at([0, 0, -.05], 0, () => track(m, paper), .051)
  m.surface = tile.enamel
}

function gauge(m: Cut, angle: number, large: boolean, live: boolean) {
  circle(m, steel, 0, 0, 0, 1, 12)
  circle(m, black, 0, 0, .025, .89, 12)
  if (live) m.surface = tile.lens
  const n = large ? 10 : 6
  for (let j = 0; j <= n; j++) {
    m.at([0, 0, .045], 0, () => m.panel(j === n ? orange : mint, 0, .677, 0, .084, j % 2 ? .128 : .239), 1, (j / n - .5) * 4.43)
  }
  m.at([0, 0, .065], 0, () => m.tri(orange, [-.085, -.14, 0], [.085, -.14, 0], [0, .75, 0]), 1, angle)
  if (large) m.panel(cream, 0, -.44, .055, .43, .092)
  m.surface = tile.enamel
  circle(m, steel, 0, 0, .08, .114, 6)
}

export function dash(m: Cut, live: boolean) {
  // Sloping fascia faces the driver. Two small gauges outside the hands.
  m.box(ink, 0, 1.051, .717, 1.735, .327, .231)
  m.box(rubber, 0, 1.215, .711, 1.757, .085, .208)
  m.at([0, 1.214, .545], PI, () => {
    m.box(black, -.44, 0, 0, .749, .273, .076)
    m.box(steel, -.44, .136, .025, .764, .024, .127)
    m.panel(sea, -.44, .129, .092, .73, .014)
    m.at([-.44, 0, .043], 0, () => gauge(m, .8, true, live), .119)
    for (const s of [-1, 1]) {
      m.at([-.44 + s * .24, -.013, .043], 0, () => gauge(m, -.59 * s, false, live), .086)
      m.surface = live ? tile.lens : tile.enamel
      m.panel(s > 0 ? '#ed813e' : '#66b49c', -.44 + s * .239, .091, .043, .053, .015)
      m.surface = tile.enamel
    }
  }, 1, 0, -.27)
  m.beam(rubber, [.44, 1.2, .36], [.44, 1.029, .651], .093)
  // Passenger grab rail, radio and the little row of rocker switches.
  m.box(black, .005, 1.125, .552, .267, .217, .124)
  m.panel(steel, 0, 1.167, .487, .234, .066)
  m.panel(black, 0, 1.167, .484, .207, .044)
  m.surface = live ? tile.lens : tile.enamel
  m.panel('#90cbb3', 0, 1.167, .48, .176, .01)
  m.panel(orange, .039, 1.168, .478, .009, .033)
  m.surface = tile.enamel
  for (let i = -2; i <= 2; i++) m.panel(i === 0 ? red : steel, i * .044, 1.085, .48, .03, .043)
  m.box(rubber, -.46, 1.115, .523, .508, .06, .163)
  m.panel(steel, -.46, 1.124, .438, .42, .014)
  for (let i = 0; i < 3; i++) m.panel(black, -.444, 1.18 + i * .029, .598, .34, .015)
}
