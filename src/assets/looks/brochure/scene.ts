import { Cut, PI, arc, gold, ink, instance, paper, red, sea, tile, type Press } from './ink.ts'
import { lettering } from './lettering.ts'
import { round } from './signs.ts'
import { planPrint } from './sign-spacing.ts'

export const sceneTags = ['hunters', 'gentle', 'giants', 'small', 'jurassic', 'cretaceous'] as const
export type SceneTag = (typeof sceneTags)[number]
export function sceneBanner(tag: SceneTag, count: 1 | 2 | 3) {
  return sceneTags.indexOf(tag) * 3 + count - 1
}

// Letterpress blocks in a 2 m roundel. Fangs and browse, the same
// three-toed print beside a measuring rod, a coiled shell and a flower.
export function device(m: Cut, tag: SceneTag, background = gold) {
  if (tag === 'hunters') {
    m.panel(ink, 0, 0.86, 0, 2.42, 0.42)
    for (const s of [-1, 1]) {
      m.quad(ink, [s * 1.21, 0.85, 0], [s * 0.95, -0.68, 0], [s * 0.58, -0.57, 0], [s * 0.45, 0.85, 0])
      m.tri(ink, [s * 0.58, -0.56, 0], [s * 0.5, -1.29, 0], [s * 0.97, -0.65, 0])
      m.tri(ink, [s * 0.44, 0.67, 0], [0, 0.67, 0], [s * 0.18, 0.13, 0])
    }
  } else if (tag === 'gentle') {
    m.at(
      [0, 0, 0],
      0,
      () => {
        for (const s of [-1, 1]) {
          m.quad(ink, [0, -1, 0], [s * 0.83, -0.43, 0], [s * 0.87, 0.49, 0], [0, 1.53, 0])
          m.panel(ink, 0, -1, 0, 0.22, 1.1)
        }
        m.tri(background, [-0.14, -0.99, 0.02], [0.14, -0.99, 0.02], [0, 1, 0.02])
      },
      1,
      -0.69,
    )
  } else if (tag === 'giants' || tag === 'small') {
    m.panel(ink, 1.09, 0, 0, 0.21, 2.19)
    for (const y of [-0.98, 0, 0.98]) m.panel(ink, 0.89, y, 0, 0.54, 0.21)
    m.at(
      [-0.38, -0.44, 0],
      0,
      () => {
        round(m, ink, 0, 0, 0, 0.54, 0.66)
        for (const s of [-1, 0, 1]) m.tri(ink, [-0.38, 0, 0], [0.38, 0, 0], [s * 1.14, s ? 1.24 : 1.98, 0])
      },
      tag === 'giants' ? 1 : 0.52,
    )
  } else if (tag === 'jurassic') {
    round(m, ink, 0, 0, 0, 1.27)
    for (let i = 0; i < 23; i++) {
      const point = (j: number, w: number): [number, number, number] => {
        const [s, c] = arc(j, 16),
          r = 0.19 + j * 0.043 + w
        return [s * r, c * r, 0.04]
      }
      m.quad(background, point(i, 0), point(i + 1, 0), point(i + 1, 0.24), point(i, 0.24))
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const [x, y] = arc(i, 6)
      round(m, ink, x * 0.87, y * 0.87, 0, 0.54)
    }
    round(m, background, 0, 0, 0.04, 0.45)
  }
}

export function bunting(press: Press, variant: number) {
  const count = (Math.abs(variant) % 3) + 1
  const tag = sceneTags[Math.floor(Math.abs(variant) / 3) % sceneTags.length]!
  const done = count === 3
  const m = new Cut(press)
  const trim = done ? gold : paper
  m.surface = m.night ? tile.leaflet : tile.lit
  // The night cloth clears the relay lens and the 6.63 m canopy.
  const lift = m.night ? 2 : 0
  for (const s of [-1, 1]) {
    const x = s * 6.34
    m.box(ink, x, 6.67 + lift / 2, 0, 0.26, 13.34 + lift, 0.29)
    m.box(sea, x, 0.43, 0, 0.59, 0.86, 0.55)
    m.box(trim, x, 7.53, 0, 0.32, 0.24, 0.36)
    m.post(gold, x, 13.58 + lift, 0, 0.39, 0.48, 0.13, 6)
  }
  const supports = m.vertexCount
  function face() {
    // Fishtails, turned hems, folds on either end of a taut crossbar.
    for (const s of [-1, 1]) {
      if (done) {
        for (const d of [-1, 1])
          m.tri(red, [s * 5.1, 1.56 * d, -0.04], [s * 8.87, 1.43 * d, -0.04], [s * 7.68, -0.22, 0.21])
        m.tri(red, [s * 5.1, -1.56, -0.04], [s * 5.1, 1.56, -0.04], [s * 7.68, -0.22, 0.21])
        m.tri('#992f39', [s * 5.1, -1.56, -0.04], [s * 6, -2.32, 0.22], [s * 6.33, -1.47, 0.06])
      }
      m.panel(gold, s * 6.06, 1.41, 0.04, 0.84, 0.39)
      m.panel(gold, s * 6.06, -1, 0.04, 0.84, 0.39)
    }
    m.panel(ink, 0, 0, 0.19, 11.98, 4.59)
    m.panel(trim, 0, 0.1, 0.22, 11.75, 4.2)
    m.panel(done ? red : sea, 0, 0.12, 0.25, 11.51, 3.77)
    for (const s of [-1, 1]) m.panel(trim, 5.39 * s, 0, 0.27, 0.12, 3.9)
    round(m, ink, -3.24, 0.14, 0.28, 2.36)
    round(m, gold, -3.24, 0.14, 0.31, 2.11)
    m.at([-3.24, 0.14, 0.35], 0, () => device(m, tag))
    if (m.night) m.surface = tile.cap
    if (done) {
      const text = tag.toUpperCase()
      lettering(m, text, 2.08, 0.93, 0.35, Math.min(6.03, 1.19 * text.length), 1.19)
      lettering(m, '3/3', 2.08, -0.74, 0.35, 3.69, 1.27)
    } else lettering(m, count + '/3', 2.02, 0.09, 0.35, 5.2, 2.56)
    if (m.night) m.surface = tile.leaflet
    for (let i = 0; i < 3; i++) {
      if (i === 1 && m.night) continue
      const x = (i - 1) * 3.12
      m.tri(ink, [x - 1.49, -2, 0.19], [x + 1.49, -2, 0.19], [x, -3.96, 0.19])
      m.tri(i < count ? gold : sea, [x - 1.18, -2.19, 0.22], [x + 1.18, -2.19, 0.22], [x, -3.65, 0.22])
    }
  }
  m.at([0, 10.93 + lift, 0], 0, face)
  if (m.night) m.at([0, 10.93 + lift, 0], PI, face)
  const mesh = m.finish(false)
  if (!m.night) planPrint(mesh, done ? 8.88 : 6.75, supports, true)
  return instance(mesh)
}
