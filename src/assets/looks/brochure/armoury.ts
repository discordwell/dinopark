import { type Cut, type V, ink, gold, cream, paper, PI, tile } from './ink.ts'
import { flat } from './terrain.ts'

// A steel-banded case, its clasp the same three inlays as station.ammo.
// The roof replaces the station's aerials. Keep the glass and the door.
function clasp(m: Cut, x: number, y: number, z: number) {
  m.panel(ink, x, y, z, 0.76, 0.69)
  for (const u of [-0.21, 0, 0.21]) {
    const a = x + u
    m.panel(gold, a, y - 0.065, z + 0.012, 0.126, 0.29)
    m.tri(
      paper,
      [a - 0.063, y + 0.081, z + 0.012],
      [a + 0.063, y + 0.081, z + 0.012],
      [a, y + 0.24, z + 0.012],
    )
  }
}

function seal(m: Cut) {
  m.disc(ink, 0, 4.8, 0, 1.8, 1.76, 12)
  // Large cream shackle, with an inset brass lock and a dark keyhole.
  m.disc(cream, 0, 4.82, -0.45, 0.82, 0.84, 12)
  m.disc(ink, 0, 4.84, -0.45, 0.48, 0.49, 10)
  for (const x of [-0.65, 0.65]) flat(m, cream, x, 4.86, -0.21, 0.34, 0.54)
  flat(m, paper, 0, 4.88, 0.46, 2.16, 1.39)
  m.disc(ink, 0, 4.9, 0.32, 0.29, 0.29, 8)
  flat(m, ink, 0, 4.9, 0.67, 0.22, 0.56)
}

export function armoury(m: Cut, backlit = false) {
  const before = m.surface
  const outline = [
    [3.38, -2.43],
    [4.21, -2.43],
    [4.76, -1.88],
    [4.76, 1.88],
    [4.21, 2.43],
    [3.38, 2.43],
  ] as const
  function point(x: number, i: number): V {
    const [y, z] = outline[i]!
    return [x, y, z]
  }
  // The dark straps run over both shoulders without crossing the seal.
  const cuts = [-3.37, -2.73, -2.23, 2.23, 2.73, 3.37]
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < 5; i++) {
      const a = cuts[i]!,
        b = cuts[i + 1]!
      m.quad(
        i % 2 ? ink : j === 1 || j === 3 ? cream : gold,
        point(a, j),
        point(b, j),
        point(b, j + 1),
        point(a, j + 1),
      )
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 3.37
    for (let i = 1; i < 5; i++) m.tri(gold, point(x, 0), point(x, i), point(x, i + 1))
    for (const y of [3.66, 3.91, 4.16])
      m.at([x + s * 0.025, y, 0], (s * PI) / 2, () => m.panel(ink, 0, 0, 0, 2.8, 0.12))
    m.at([0, 0, 0], s > 0 ? 0 : PI, () => {
      for (const u of [-2.48, 2.48]) {
        m.panel(cream, u, 3.79, 2.45, 0.36, 0.39)
        m.panel(ink, u, 3.79, 2.46, 0.18, 0.14)
      }
      // The lit shield covers the entire clasp on both elevations.
      if (backlit) return
      if (m.night) m.surface = tile.leaflet
      clasp(m, 0, 3.79, 2.46)
      m.surface = before
    })
  }
  seal(m)
}
