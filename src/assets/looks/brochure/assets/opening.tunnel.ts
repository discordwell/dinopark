import { walkLamp } from '../fixtures.ts'
import { SET } from '../../../../core/view/openingSet.ts'
import {
  define,
  Cut,
  type V,
  PI,
  blue,
  cream,
  paper,
  gold,
  green,
  ink,
  red,
  sea,
  tile,
  instance,
  arrow,
  badge,
  warning,
  stripe,
  light,
  lettering,
} from '../kit.ts'

const tar = '#12232b'
function poster(m: Cut, pip: boolean) {
  m.box(ink, 0, 0, 0, 0.89, 1.22, 0.025)
  if (!pip) {
    m.label(warning, 0, 0, 0.016, 0.82, 1.13, true)
    return
  }
  m.surface = tile.leaflet
  m.panel(paper, 0, 0, 0.016, 0.832, 1.156)
  m.panel(sea, 0, 0.151, 0.018, 0.78, 0.783)
  m.label(badge, 0, 0.169, 0.022, 0.725, 0.691, true)
  lettering(m, 'SAFETY', 0, -0.346, 0.019, 0.755, 0.136, ink, undefined, true)
  m.panel(red, 0, -0.481, 0.019, 0.684, 0.047)
  m.surface = tile.enamel
}

// Retaining bank over the service pipe. The transverse cut ends under
// the plating at the back of the dome, with no lid over either opening.
function berm(m: Cut) {
  const profile = [
    [-3.6, 0],
    [-3.36, 1.21],
    [-2.53, 2.69],
    [-1.73, 3.41],
    [-1.25, 3.56],
    [1.25, 3.56],
    [1.73, 3.41],
    [2.53, 2.69],
    [3.36, 1.21],
    [3.6, 0],
  ] as const
  for (let i = 1; i < profile.length; i++) {
    const [x, y] = profile[i - 1]!,
      [u, v] = profile[i]!
    m.quad(
      [green, '#579b47', '#7bb643', '#a0ca3d', sea, '#a0ca3d', '#7bb643', '#579b47', green][i - 1]!,
      [x, y, -12],
      [x, y, 11.81],
      [u, v, 11.81],
      [u, v, -12],
    )
  }
  m.box(sea, 0, 3.137, 0, 3.14, 0.286, 24)
  for (const s of [-1, 1]) {
    m.box(cream, s * 2.4, 1.794, 11.72, 2.4, 3.588, 0.54)
    m.box(sea, s * 2.53, 0.31, 11.807, 2.13, 0.62, 0.38)
    m.box(ink, s * 2.59, 1.74, 11.91, 1.38, 1.39, 0.18)
    for (let j = 0; j < 5; j++) m.panel(sea, s * 2.59, 1.3 + j * 0.221, 12.002, 1.17, 0.116)
    m.box(blue, s * 0.87, 3.538, 0, 0.19, 0.102, 24)
    m.box(gold, s * 1.16, 3.547, 0, 0.13, 0.085, 24)
  }
  m.box(red, 0, 3.37, 11.707, 7.2, 0.364, 0.581)
  m.box(ink, 0, 3.08, 11.71, 3.18, 0.24, 0.57)
  for (let j = 0; j < 4; j++) {
    const z = j * 6 - 9
    m.box(cream, 0, 3.548, z, 1.17, 0.092, 1.8)
    m.box(ink, 0, 3.577, z, 0.99, 0.042, 1.59)
    for (let i = -2; i <= 2; i++) m.box(blue, 0, 3.589, z + i * 0.28, 0.95, 0.021, 0.126)
    if (!m.night)
      for (const s of [-1, 1]) {
        m.beam(paper, [s * 3.53, 0.75, z], [s * 2.55, 2.7, z], 0.116)
        m.beam(paper, [s * 2.55, 2.7, z], [s * 1.68, 3.41, z], 0.116)
      }
  }
}

export default define('opening.tunnel', (press) => {
  const m = new Cut(press)
  berm(m)
  m.surface = tile.tunnelFloor
  m.box('#526870', 0, 0.04, 0, 3, 0.08, 24)
  m.surface = tile.enamel
  m.box(ink, 0, 3, 0, 2.5, 0.09, 24)
  for (const s of [-1, 1]) {
    m.box('#b4bdb1', s * 1.35, 1.5, 0, 0.3, 3, 24)
    // Return the light along the inner cheeks. The first three ribs
    // separate in perspective before the player crosses the threshold.
    m.surface = tile.leaflet
    m.at([s * 1.19, 1.61, -8.5], Math.PI / 2, () => m.panel(paper, 0, 0, 0, 7, 1.71))
    m.surface = tile.lit
    m.at([s * 0.683, 0.091, -8.5], 0, () => m.panel(paper, 0, 0, 0, 0.16, 7), 1, 0, -PI / 2)
    for (const z of [-11.77, -8.84, -5.84])
      m.panel(paper, s * 1.02, 1.57, z, 0.13, 1.91)
    m.surface = tile.enamel
    m.box(sea, s * 1.2, 0.466, 0, 0.046, 0.86, 24)
    m.box(tar, s * 1.18, 0.146, 0, 0.08, 0.21, 24)
    m.box(tar, s * 0.947, 2.686, 0, 0.37, 0.12, 24)
    m.box('#4e646b', s * 0.763, 2.791, 0, 0.035, 0.229, 24)
    for (let i = 0; i < 3; i++)
      m.at(
        [s * (0.936 + i * 0.071), 2.59, 0],
        0,
        () => m.post([ink, red, gold][i]!, 0, 0, 0, 0.039, 24, 0.039, 6),
        1,
        0,
        PI / 2,
      )
    m.at([s * 1.162, 0, 0], (-s * PI) / 2, () => {
      m.surface = tile.leaflet
      m.panel(gold, 0, 0.831, 0, 24, 0.173)
      m.panel(ink, 0, 0.96, 0, 24, 0.075)
      m.surface = tile.enamel
      for (let i = 0; i < 8; i++) {
        const z = i * 3 - 10.5
        m.panel(ink, s * z, 1.74, -0.025, 0.025, 1.57)
        m.at([s * z, 0.831, 0.012], 0, () => m.label(arrow, 0, 0, 0, 0.427, 0.176, true), 1, s < 0 ? PI : 0)
        if ((s === 1 && i % 4 === 0) || (s === -1 && i % 4 === 2))
          m.at([s * z, 1.73, 0.012], 0, () => poster(m, true), 1, m.night ? -0.086 : 0)
        if ((i === 1 && s === -1) || (i === 6 && s === 1))
          m.at([s * z, 1.7, 0.012], 0, () => poster(m, false))
        if (i % 4 === 3 && s === 1)
          m.at([s * z, 1.64, 0], 0, () => {
            m.box(sea, 0, 0, 0, 0.88, 0.89, 0.069)
            m.surface = tile.leaflet
            m.panel(paper, 0, 0.013, 0.038, 0.72, 0.74)
            lettering(m, 'STAFF', 0, 0.241, 0.041, 0.67, 0.128, ink, undefined, true)
            for (let k = 0; k < 5; k++)
              m.panel(ink, -0.017, 0.087 - 0.078 * k, 0.041, k % 2 ? 0.43 : 0.55, 0.022)
            m.surface = tile.enamel
          })
      }
    })
    for (let j = 0; j < 7; j++) {
      const z = 3 * j - 9
      m.box(ink, s * 1.15, 1.47, z, 0.156, 2.94, 0.21)
      m.box(sea, s * 1.064, 0.54, z, 0.048, 0.79, 0.22)
      m.box('#718281', s * 0.91, 2.542, z, 0.42, 0.051, 0.179)
      m.box('#718281', s * 0.719, 2.714, z, 0.044, 0.37, 0.179)
      if (!m.night) m.box(cream, s * 1.07, 1.778, z, 0.032, 1.43, 0.113)
    }
    m.at(
      [s * 0.683, 0.087, 0],
      0,
      () => {
        m.surface = tile.leaflet
        m.panel(gold, 0, 0, 0, 0.091, 24)
        m.surface = tile.enamel
        m.panel(ink, s * 0.198, 0, 0, 0.18, 24)
        for (let j = 0; j < 42; j++) m.panel('#638186', s * 0.198, (j + 0.5) * 24 / 42 - 12, 0.003, 0.173, 0.14)
      },
      1,
      0,
      -PI / 2,
    )
  }
  for (let i = 0; i < 7; i++) {
    const z = i * 3 - 9
    m.box(tar, 0, 2.875, z, 2.4, 0.172, 0.22)
    m.box(tar, 0, 0.082, z, 1.22, 0.008, 0.094)
    for (const s of [-1, 1])
      m.at([s * 0.166, 0.088, z - 0.46], 0, () => m.panel(cream, 0, 0, 0, 0.392, 0.106), 1, s * 0.47, -PI / 2)
  }
  // The scene's lamp positions are v=22,15,8,2. Recess the fittings
  // below the ducts. One tube is out, the other on emergency power.
  for (const z of [-10, -3, 4, 10]) {
    m.box(tar, 0, 2.773, z, 0.62, 0.154, 1.54)
    for (const s of [-1, 1]) {
      if (m.night && s < 0 && z === -3) continue
      light(m, [s * 0.128, 2.672, z], 0.134, 0.058, m.night && z === -3, 1.29)
    }
    for (const s of [-1, 1]) {
      m.box(ink, s * 1.11, 2.22, z, 0.19, 0.25, 0.32)
      light(m, [s * 1.021, 2.22, z], 0.05, 0.119, m.night, 0.29)
    }
  }
  if (m.night) {
    // One sagging run and a torn edge to the painted line.
    const cable: V[] = [
      [0.91, 2.57, -6],
      [0.82, 2.17, -5.2],
      [0.94, 2.04, -4.82],
      [0.93, 2.57, -3.3],
    ]
    for (let i = 1; i < cable.length; i++) m.beam(ink, cable[i - 1]!, cable[i]!, 0.042)
    m.tri(tar, [0.556, 0.095, -6.56], [0.808, 0.095, -6.19], [0.651, 0.095, -6.312])
  }
  m.label(stripe, 0, 3.352, 12.002, 2.36, 0.211)
  m.shadowShape((c) => c.box(ink, 0, 1.72, 0, 5.23, 3.44, 24))
  return instance(m.finish())
}, () => SET.tunnelLamps.map(({ u, v }) => [u, walkLamp[1], SET.tunnelMiddle - v, walkLamp[3]]))
